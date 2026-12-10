import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

test("the MCP server lists its tools and answers over stdio", async () => {
  const transport = new StdioClientTransport({ command: "node", args: [fileURLToPath(new URL("../index.mjs", import.meta.url))] });
  const client = new Client({ name: "test", version: "0.0.0" });
  await client.connect(transport);
  try {
    const tools = (await client.listTools()).tools.map((t) => t.name).sort();
    assert.deepEqual(tools, ["check_pin_usage", "find_safe_pins", "get_board", "get_pin", "list_boards"]);
    const res = await client.callTool({ name: "check_pin_usage", arguments: { board: "esp32-devkit-v1", assignments: [{ gpio: 12, use: "relay" }] } });
    const body = JSON.parse(res.content[0].text);
    assert.equal(body.verdict, "warnings");
    assert.ok(body.issues.some((i) => i.rule === "strapping"));
    const bad = await client.callTool({ name: "get_board", arguments: { board: "nope" } });
    assert.equal(bad.isError, true);
  } finally { await client.close(); }
});
