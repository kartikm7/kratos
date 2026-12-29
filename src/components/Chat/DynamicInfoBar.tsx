import type { BoxProps } from "@opentui/react";
import { useAtomValue } from "jotai";
import { chatModeAtom, contextTokensAtom, preferencesAtom, themeAtom, updateStatusAtom } from "../../state/atoms";
import { AccentText } from "../../ui/AccentText";
import { DEFAULT_COMPACT_WINDOW, USAGE_WARN_THRESHOLD } from "../../utils/constants";
import { capitalise } from "../../utils/string";

interface DynamicInfoBarProps extends BoxProps {
  loading: boolean;
}

export const DynamicInfoBar = ({
  loading = false,
  ...props
}: DynamicInfoBarProps) => {
  const { selectedModel, effort, autoCompactThreshold } = useAtomValue(preferencesAtom);
  const theme = useAtomValue(themeAtom);
  const chatMode = useAtomValue(chatModeAtom);
  const updateStatus = useAtomValue(updateStatusAtom);
  const contextTokens = useAtomValue(contextTokensAtom);
  const modeColor = (() => {
    switch (chatMode) {
      case "build":
        return theme.dark.palette.accent;
      case "discuss":
        return theme.dark.palette.info;
      case "court":
        return theme.dark.palette.error;
      default:
        break;
    }
  })();

  const effortIndicator = {
    "provider-default": "◌",
    none: "○",
    minimal: "◔",
    low: "◔",
    medium: "◑",
    high: "◕",
    xhigh: "✧",
    max: "✦",
  };

  // percent of the context window used, falls back to the compact window if the model has no limit metadata
  const contextWindow = selectedModel?.limit?.context || autoCompactThreshold || DEFAULT_COMPACT_WINDOW;
  const usagePercent =
    contextTokens !== undefined
      ? Math.round((contextTokens / contextWindow) * 100)
      : null;
  const usageIndicator =
    usagePercent !== null
      ? `${usagePercent}% (${
          contextTokens >= 1000
            ? `${(contextTokens / 1000).toFixed(1)}k`
            : Math.round(contextTokens)
        } tokens)`
      : null;
  const usageColor =
    usagePercent !== null && usagePercent >= USAGE_WARN_THRESHOLD
      ? theme.dark.palette.error
      : theme.dark.palette.accent;

  return (
    <box
      paddingX={1}
      flexDirection="row"
      justifyContent="space-between"
      width="100%"
      {...props}
    >
      <box alignItems="center" flexDirection="row">
        <text bg={modeColor} content={" " + capitalise(chatMode) + " "} />
        {updateStatus === "updating" && (
          <text marginLeft={1} fg="grey">
            Updating... this may take a few minutes
          </text>
        )}
        {updateStatus !== "updating" && loading && (
          <text marginLeft={1} fg="grey">
            Streaming... (esc to cancel)
          </text>
        )}
        {updateStatus !== "updating" && !loading && updateStatus === "available" && (
          <text marginLeft={1} fg="grey">
            New version available! run /update
          </text>
        )}
      </box>
      <box alignItems="center" flexDirection="row">
        <text fg="grey">f1 help</text>
        <AccentText opacity={selectedModel ? 1 : 0.5}>
          {selectedModel?.id ? ` · ${selectedModel?.id}` : " · No model selected (Run /connect, then /model)"}
        </AccentText>
        {usageIndicator !== null && (
          <text fg={usageColor}> · {usageIndicator}</text>
        )}
        {!!effort && (
          <AccentText opacity={selectedModel ? 1 : 0.5}>
            {` · ${effortIndicator[effort]} ${effort}`}
          </AccentText>
        )}
      </box>
    </box>
  );
};
