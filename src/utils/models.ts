import axios from "axios";
import path from "path";
import fs from "fs";
import { AppDirectory, makeAppDir } from "./os";
import type {
  ApiConnectedProvider,
  ConnectedProvidersList,
  LocalConnectedProvider,
  Model,
} from "../state/types";
import { GET_LOCAL_MODEL_ENDPOINT, LOCAL_PROVIDER } from "./constants";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { Providers } from "./constants";
import urlJoin from "url-join";

const location = path.join(AppDirectory, "models.json");

async function getModels() {
  const response = await axios.get("https://models.dev/api.json");
  return JSON.stringify(response.data);
}

function cacheModels(data: string) {
  console.log("Caching model information at ", location);
  fs.writeFileSync(location, data);
}

function modelsCached(): boolean {
  return fs.existsSync(location);
}

function cachedModels() {
  if (modelsCached())
    return fs.readFileSync(location, { encoding: "utf8", flag: "r" });
}

async function fetchAndCacheModels(forceRefresh = false) {
  if (modelsCached() && !forceRefresh) return cachedModels();
  console.log("Fetching models and Caching");
  const models = await getModels();
  cacheModels(models);
  return models;
}

async function getLocalModels(connectedProviders: ConnectedProvidersList = {}) {
  const auth = connectedProviders[LOCAL_PROVIDER] as LocalConnectedProvider; // only one endpoint at this point (users using multiple got to be lesser)
  if (!auth) throw new Error("No Local Provider Found");
  const url = urlJoin(auth.baseUrl, GET_LOCAL_MODEL_ENDPOINT);
  const headers = auth.key?.trim()
    ? { Authorization: `Bearer ${auth.key.trim()}` }
    : undefined;
  const response = await axios.get(url, { headers });

  // there is a bunch of any magic going on here, but who the fuck wants to write a whole new disposable type for just 1 key
  const models = response.data.data as any;
  const formattedModels = models.map((val: any) => {
    return {
      id: val.id,
      name: val.id,
      providerInfo: { local_model: true },
    };
  });
  return formattedModels as Model[];
}

function formatLocalModelsAsOptions(localModels: Model[]) {
  const options = localModels.map((val) => {
    return {
      name: val.name,
      value: val,
      description:
        "models served by custom provider likely llama.cpp/ollama/lm-studio",
    };
  });
  return options;
}

async function createModel(
  selectedModel: Model | undefined,
  connectedProviders: ConnectedProvidersList,
) {
  // basic input validation
  if (!selectedModel) {
    console.error("No model found");
    return createOpenAICompatible({
      name: "nothing-selected",
      baseURL: "fuck this shit",
    });
  }
  if (!connectedProviders) {
    console.error("Connected providers is empty");
    return;
  }

  // incase its a local model
  if (selectedModel.providerInfo?.local_model) {
    const auth = connectedProviders[LOCAL_PROVIDER] as LocalConnectedProvider; // only one endpoint at this point (users using multiple got to be lesser)
    if (!auth?.baseUrl) {
      console.error("Local provider base url missing (use /connect)");
      return;
    }
    return createOpenAICompatible({
      name: selectedModel.name,
      baseURL: auth.baseUrl,
      includeUsage: true,
      apiKey: auth.key,
    });
  }

  // api based model
  if (!selectedModel.providerInfo?.npm) return;
  const pkg = await (Providers as any)[selectedModel.providerInfo.npm](); // this is janky but works
  const pkgName = selectedModel.providerInfo?.npm;
  const baseURL = selectedModel.providerInfo?.api || ""; // this only populates in case of openai-compatible

  if (!pkg) {
    console.error("Could not import model package");
    return;
  }
  const providerName = selectedModel.providerInfo?.name || "";
  if (!providerName) {
    console.error("Provider name is missing");
    return;
  }

  const auth = connectedProviders[providerName] as ApiConnectedProvider;

  // OpenAI Compatible
  if (pkgName && pkgName.includes("openai-compatible")) {
    return createOpenAICompatible({
      name: selectedModel.name,
      baseURL: baseURL,
      apiKey: auth?.key,
      includeUsage: true,
    });
  }

  // Proprietary Model Packages Logic
  const mostlyFunctionName = `create${providerName[0]?.toUpperCase() + providerName.slice(1)}`;
  let createModel = pkg[mostlyFunctionName];
  if (!createModel) {
    // dynamically finding
    const dynamicModuleName = Object.keys(pkg).find((val) =>
      val.includes(mostlyFunctionName),
    );
    createModel = pkg[dynamicModuleName || ""];
  }

  // if still nothing works, let's use the generic openai-compatible api
  if (!createModel) {
    return createOpenAICompatible({
      name: selectedModel.name,
      baseURL: selectedModel.providerInfo.api || "",
      apiKey: auth?.key || "",
      includeUsage: true,
    });
  }

  const model = createModel({ apiKey: auth?.key });
  return model;
}

function estimatedContextWindow(messages: string) {
  return messages.length / 4;
}

export {
  getModels,
  cacheModels,
  modelsCached,
  cachedModels,
  fetchAndCacheModels,
  getLocalModels,
  formatLocalModelsAsOptions,
  createModel,
  estimatedContextWindow,
};
