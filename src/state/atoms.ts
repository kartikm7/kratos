import { atom } from "jotai";
import {
  type ConnectedProvidersList,
  type MessageStream,
  type Model,
  type ModelsList,
  type Preferences,
  type Toast,
} from "./types";
import type { Theme } from "../themes/types";
import { getTheme } from "../themes";
import type { ChatModes } from "../utils/constants";
import { createModel } from "../utils/models";
import { readPreferences } from "../utils/preferences";
import { readAuth } from "../utils/auth";
import { createMCPClient } from '@ai-sdk/mcp';
import type { ToolSet } from "ai";

const connectedProviders = readAuth();
const preferences = readPreferences();

// creating model
const model = createModel(preferences.selectedModel as Model | undefined, connectedProviders || {});
export const llmAtom = atom<any>(model); // need to figure a generic type for this
// TODO: Most likely string is not the right type, when I start adding tools this will most likely cause a problem
export const preferencesAtom = atom<Preferences>(preferences);
export const modelsListAtom = atom<ModelsList | null>(null);
export const connectedProvidersAtom = atom<ConnectedProvidersList>();
export const themeAtom = atom<Theme>(getTheme(preferences.theme));
export const collapseAtom = atom<boolean>(true);
export const chatModeAtom = atom<ChatModes>("build"); // court mode will be fun as fuck

export const toastAtom = atom<Toast>(null);
export type UpdateStatus = "idle" | "available" | "updating";
export const updateStatusAtom = atom<UpdateStatus>("idle");

// current chat id
export const chatIdAtom = atom<number | undefined>();
export const mcpToolsAtom = atom<ToolSet>({});
// estimated context usage in tokens (updated on every step in useLlm)
export const contextTokensAtom = atom<number | undefined>();