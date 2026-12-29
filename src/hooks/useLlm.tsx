import { useAtom, useAtomValue, useSetAtom } from "jotai";
import {
  chatModeAtom,
  contextTokensAtom,
  llmAtom,
  mcpToolsAtom,
  preferencesAtom,
} from "../state/atoms";
import {
  DirectChatTransport,
  pruneMessages,
  readUIMessageStream,
  stepCountIs,
  tool,
  ToolLoopAgent,
  toUIMessageStream,
  type ToolSet,
  type UIMessage,
} from "ai";
import { SubAgentPrompt, SystemPrompts } from "../utils/prompts";
import {
  DEFAULT_AGENT_STEP_COUNT,
  DEFAULT_COMPACT_WINDOW,
} from "../utils/constants";
import { getModeSpecificTools } from "../utils/tools/tools";
import { useChat, type UseChatHelpers } from "@ai-sdk/react";
import { useDb } from "./useDb";
import { z } from "zod/v4";
import { useMemo } from "react";
import { estimatedContextWindow } from "../utils/models";
import { useToast } from "./useToast";

export type UseLLM = UseChatHelpers<UIMessage<any, never>>;

export const useLlm = (): UseLLM => {
  const [llm, setLlm] = useAtom(llmAtom);
  const chatMode = useAtomValue(chatModeAtom);
  const { appendToChat } = useDb();
  let tools = getModeSpecificTools(chatMode);
  const { selectedModel, effort, autoCompactThreshold } =
    useAtomValue(preferencesAtom);
  const subModel = selectedModel;
  const mcpTools = useAtomValue(mcpToolsAtom);
  const compactAt = autoCompactThreshold || DEFAULT_COMPACT_WINDOW;
  const { toast } = useToast();
  const setContextTokens = useSetAtom(contextTokensAtom);

  const subAgent = new ToolLoopAgent({
    model: llm(subModel?.id),
    reasoning: effort || "provider-default",
    tools: tools as ToolSet, // this shit is needed, but fuck it
    stopWhen: [stepCountIs(DEFAULT_AGENT_STEP_COUNT)], // TODO: Should have no limit mode, so that there aren't pauses
  });

  const subAgentTool = tool({
    title: "SubAgent",
    inputSchema: z.object({
      phase: z
        .enum(["memories", "codebase", "build"])
        .describe("The current phase of execution"),
      task: z.string().describe("The task to complete within the phase"),
      priorContext: z
        .string()
        .optional()
        .describe("Results from previous phases (if any)"),
    }),
    execute: async function* ({ task, phase, priorContext }, { abortSignal }) {
      const result = await subAgent.stream({
        prompt: SubAgentPrompt(task, phase, priorContext),
        abortSignal, // Cancels subagent if main request is aborted
      });

      for await (const message of readUIMessageStream({
        stream: toUIMessageStream({ stream: result.stream }),
      })) {
        yield message;
      }
    },
    toModelOutput: ({ output: message }) => {
      const lastPart = message?.parts.findLast((val) => val.type === "text");
      return {
        type: "text",
        value:
          lastPart?.text ??
          "Completed but didn't return text (call out to user)",
      };
    },
  });
  const systemPrompt = SystemPrompts[chatMode];
  if (chatMode === "build") tools = { subAgentTool, ...tools } as ToolSet;
  tools = { ...tools, ...mcpTools } as ToolSet; // adding mcp tools by default

  // no model selected yet -> keep the app usable, error only when a message is sent
  const transport = useMemo(
    () =>
      llm
        ? new DirectChatTransport({
            agent: new ToolLoopAgent({
              model: llm(selectedModel?.id),
              reasoning: effort || "provider-default",
              instructions: systemPrompt,
              tools: tools as ToolSet, // this shit is needed, but fuck it
              stopWhen: [stepCountIs(DEFAULT_AGENT_STEP_COUNT)], // TODO: Should have no limit mode, so that there aren't pauses
              prepareStep: ({ messages }) => {
                const contextWindow = estimatedContextWindow(
                  JSON.stringify(messages),
                );
                setContextTokens(contextWindow); // keep the info bar in sync
                if (contextWindow >= compactAt) {
                  toast.info(
                    `Compacting chat! (Currently at ${contextWindow} tokens)`,
                  );
                  return {
                    messages: pruneMessages({
                      messages,
                      reasoning: "all",
                      toolCalls: "before-last-message",
                      emptyMessages: "remove",
                    }),
                  };
                }
              },
            }),
          })
        : {
            sendMessages: async () => {
              throw new Error("No model selected (use /model)");
            },
            reconnectToStream: async () => null,
          },
    [llm, chatMode, selectedModel, mcpTools, compactAt],
  );
  const res = useChat({
    transport,
    onFinish: ({ message }) => {
      appendToChat(message);
    },
  });

  return { ...res };
};