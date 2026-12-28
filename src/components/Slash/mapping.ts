export const SlashOptions = [
  { name: "/connect", description: "connect to your api provider" },
  { name: "/connect-mcp", description: "add an MCP server (stdio or remote)" },
  { name: "/model", description: "choose a model across providers" },
  {
    name: "/refresh-models",
    description: "fetch the latest models for all providers",
  },
  {
    name: "/resume-chat",
    description: "resume one of your older chats",
  },
  {
    name: "/clear",
    description: "clears your on-going chat, and starts a new session",
  },
  { name: "/rename", description: "rename the on-going chat" },
  { name: "/effort", description: "change thinking effort of a model" },
  {
    name: "/auto-compact",
    description: "set the token threshold for automatic compaction",
  },
  { name: "/theme", description: "switch the current theme" },
  { name: "/update", description: "check and update kratos" },
  { name: "/help", description: "show the help dialog" },
];
