import { useDialog, type DialogActions } from "@opentui-ui/dialog/react";
import { useState } from "react";
import { useToast } from "../../../hooks/useToast";
import { DialogHeader, DialogRoot } from "../../../ui/Dialog";
import { SecondaryText } from "../../../ui/SecondaryText";
import { Separator } from "../../../ui/Separator";
import { updatePreferences } from "../../../utils/preferences";
import { useSetAtom } from "jotai";
import { preferencesAtom } from "../../../state/atoms";

const SlashAutoCompactDialog = () => {
  const [text, setText] = useState("");
  const dialog = useDialog();
  const { toast } = useToast();
  const setPreferences = useSetAtom(preferencesAtom);

  const handleSubmit = async () => {
    try {
      if (!text.trim()) {
        toast.error("Token threshold cannot be empty");
        return;
      }
      const threshold = Number(text.trim());
      if (!Number.isInteger(threshold) || threshold <= 0) {
        toast.error("Token threshold must be a positive integer");
        return;
      }

      setPreferences(pre => {
        return { ...pre, autoCompactThreshold: threshold }
      })
      updatePreferences("autoCompactThreshold", threshold)
      toast.success("Auto-compact threshold set successfully!");
      dialog.closeAll();
    } catch (error) {
      toast.error(`Something went wrong ${error}`);
      console.log("Something went wrong", error);
    }
  };

  return (
    <DialogRoot>
      <DialogHeader>Auto Compact</DialogHeader>
      <Separator />
      <input
        placeholder="Enter token threshold"
        onSubmit={handleSubmit}
        onInput={setText}
        value={text}
        focused
      />
      <box flexDirection="row" columnGap={1}>
        <text>enter</text>
        <SecondaryText>submit</SecondaryText>
      </box>
    </DialogRoot>
  );
};

export const SlashAutoCompact = (dialog: DialogActions) => {
  dialog.show({ content: () => <SlashAutoCompactDialog /> });
};