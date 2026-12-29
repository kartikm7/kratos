import { useDialog, type DialogActions } from "@opentui-ui/dialog/react";
import { Combobox } from "../../../ui/Combobox";
import { DialogHeader, DialogRoot } from "../../../ui/Dialog";
import type { SelectOption } from "@opentui/core";
import { useToast } from "../../../hooks/useToast";
import { useDb } from "../../../hooks/useDb";
import { useAtomValue, useSetAtom } from "jotai";
import { chatIdAtom, contextTokensAtom, themeAtom } from "../../../state/atoms";
import { useChatContext } from "../../../hooks/useChatContext";
import { estimatedContextWindow } from "../../../utils/models";

// list based on connectedProviders
const SlashResumeDialog = () => {
  const { toast } = useToast();
  const dialog = useDialog();
  const { getAllChatsInCwd, getChat, filterChat } = useDb();
  const { setMessages } = useChatContext();
  const setChatId = useSetAtom(chatIdAtom);
  const setContextTokens = useSetAtom(contextTokensAtom);
  const theme = useAtomValue(themeAtom);

  const allChats = getAllChatsInCwd();
  if (!allChats) return;

  const options = allChats.map((val) => {
    return {
      name: `${val.title} (${new Date(val.updatedAt || "").toLocaleDateString()})`,
      value: val,
      description: "",
    };
  });

  const handleSubmit = async (comboxboxValue: SelectOption | undefined) => {
    try {
      if (!comboxboxValue) {
        toast.error("Chat is missing dawg");
        return; // early return
      }
      const chatId = comboxboxValue.value.id;
      setChatId(chatId);
      let chat = chatId ? filterChat(getChat(Number(chatId))) : [];
      if (chat.length > 0) {
        setMessages(chat);
        // recompute the context count for the resumed chat, same heuristic as useLlm
        setContextTokens(estimatedContextWindow(JSON.stringify(chat)));
      }
      toast.success(`Resumed chat: ${comboxboxValue.name}`);
      dialog.closeAll();
    } catch (error) {
      toast.error(`Something went wrong ${error}`);
      console.log("Something went wrong", error);
    }
  };

  return (
    <DialogRoot>
      <DialogHeader>Resume a chat</DialogHeader>
      {options.length > 0 ? (
        <Combobox
          onSubmit={handleSubmit}
          showDescription
          placeholder="Chat title"
          options={options}
        />
      ) : (
        <text fg={theme.dark.palette.accent}>
          No previous chats found in the current working directory
        </text>
      )}
    </DialogRoot>
  );
};

export const SlashResume = (dialog: DialogActions) => {
  dialog.show({ content: () => <SlashResumeDialog /> });
};