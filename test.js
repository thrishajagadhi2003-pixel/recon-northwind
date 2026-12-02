import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const transport = new StdioClientTransport({
  command: "node",
  args: ["server.js"],
});

const client = new Client({ name: "test-client", version: "1.0.0" });
await client.connect(transport);

const result = await client.callTool({
  name: "check_with_recon",
  arguments: { question: process.argv[2] || "How do I release on a Friday?" },
});

console.log(result.content[0].text);
await client.close();