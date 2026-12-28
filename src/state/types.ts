import type {
  FilePart,
  ReasoningUIPart,
  TextPart,
  ToolCallPart,
  ToolResultPart,
} from "ai";

type Model = {
  id: string;
  name: string;
  family: string;
  attachment: boolean;
  reasoning: boolean;
  tool_call: boolean;
  temperature: boolean;
  knowledge: string;
  release_date: string;
  last_updated: string;
  modalities: {
    input: "text" | "image"[];
    output: "text" | "image"[];
  };
  open_weights: boolean;
  limit: {
    context: number;
    output: number;
  };
  status: string;
  cost: {
    input: number;
    output: number;
  };
  // this I have added optional because, I need to flatten the map as I don't want to write a new a custom select component
  // the current one is just a little jagged, since we don't have access to <option> tag
  providerInfo?: {
    id?: string;
    npm?: string;
    name: string;
    api?: string;
    local_model?: boolean;
  };
};

type ProviderDetails = {
  id?: string;
  env?: string[];
  npm?: string;
  doc?: string;
  api?: string;
  models: { [key: string]: Model };
};

type ModelsList = {
  [key: string]: ProviderDetails;
};

type ConnectedProvidersList = {
  [key: string]: ConnectedProvider;
};

type ApiConnectedProvider = {
  type: "api";
  key: string;
};

type LocalConnectedProvider = {
  type: "local";
  provider: string;
  baseUrl: string;
  key: string;
};

type ConnectedProvider = ApiConnectedProvider | LocalConnectedProvider;
type AiMessage =
  TextPart | FilePart | ReasoningUIPart | ToolCallPart | ToolResultPart;
type MessageStream = Array<AiMessage>;

type Toast = {
  message: string;
  type: "success" | "error" | "info";
} | null;

type Effort =
  | "provider-default"
  | "none"
  | "minimal"
  | "low"
  | "medium"
  | "high"
  | "xhigh"
  | "max";

type Preferences = {
  selectedModel?: Model,
  effort?: Effort,
  autoCompactThreshold?: number,
  theme?: string,
  version?: {
    lastCheckVersion?: string
    lastCheckedTime?: number
  }
}

type StdioMcpServer = {
  type: "stdio";
  name: string;
  command: string;
  args: string[];
};

type RemoteMcpServer = {
  type: "remote";
  name: string;
  url: string;
  headers?: Record<string, string>;
};

type McpServerConfig = StdioMcpServer | RemoteMcpServer;

type McpServersList = {
  [key: string]: McpServerConfig;
};

type GitHubRelease = {
  url: string;
  assets_url: string;
  upload_url: string;
  html_url: string;
  id: number;
  node_id: string;
  tag_name: string;
  target_commitish: string;
  name: string;
  draft: boolean;
  immutable: boolean;
  prerelease: boolean;
  tarball_url: string;
  zipball_url: string;
  body: string;
  mentions_count: number;
}

export {
  type Model,
  type ProviderDetails,
  type ModelsList,
  type ConnectedProvidersList,
  type ConnectedProvider,
  type ApiConnectedProvider,
  type LocalConnectedProvider,
  type AiMessage,
  type MessageStream,
  type Toast,
  type Preferences,
  type StdioMcpServer,
  type RemoteMcpServer,
  type McpServerConfig,
  type McpServersList,
  type GitHubRelease
};
