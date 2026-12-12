import type { BoxProps } from "@opentui/react";
import { useAtomValue } from "jotai";
import { chatModeAtom, preferencesAtom, themeAtom, updateStatusAtom } from "../../state/atoms";
import { AccentText } from "../../ui/AccentText";
import { capitalise } from "../../utils/string";

interface DynamicInfoBarProps extends BoxProps {
  loading: boolean;
}

export const DynamicInfoBar = ({
  loading = false,
  ...props
}: DynamicInfoBarProps) => {
  const { selectedModel, effort } = useAtomValue(preferencesAtom);
  const theme = useAtomValue(themeAtom);
  const chatMode = useAtomValue(chatModeAtom);
  const updateStatus = useAtomValue(updateStatusAtom);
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
        { }
        <text fg="grey">f1 help</text>
        <AccentText opacity={selectedModel ? 1 : 0.5}>
          {selectedModel?.id ? ` · ${selectedModel?.id} ${!!effort ? `· ${effortIndicator[effort]} ${effort}` : ""}` : " · No model selected (Run /connect, then /model)"}
        </AccentText>
      </box>
    </box>
  );
};