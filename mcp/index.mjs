#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { listBoards, boardInfo, getPin, checkPinUsage, findSafePins, NotFound, dataset } from "./lib.mjs";

const server = new McpServer({ name: "inoutpin-pins", version: "0.1.0" });
const ok = (data) => ({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
const run = (fn) => async (args) => {
  try { return ok(fn(args)); }
  catch (e) { if (e instanceof NotFound) return { isError: true, content: [{ type: "text", text: e.message }] }; throw e; }
};
const board = z.string().describe("Board slug, e.g. esp32-devkit-v1. Call list_boards to see them all.");
const use = z.enum(["output", "input", "input_pullup", "pwm", "adc", "relay"]).describe("What the pin will be used for. 'relay' = an output that must stay off while the chip boots.");

server.registerTool("list_boards", {
  description: `List the boards in the open pin dataset (v${dataset.dataset_version}). Each has a source_quality: vendor-sourced, core-docs-only or secondary-only.`,
  inputSchema: { family: z.enum(["esp32", "esp8266", "arduino", "rp2040", "raspberrypi"]).optional() },
}, run(({ family }) => listBoards(family)));

server.registerTool("get_board", {
  description: "Board facts: MCU, logic voltage, default I2C/SPI/UART/I2S pins, onboard LED, sources.",
  inputSchema: { board },
}, run(({ board }) => boardInfo(board)));

server.registerTool("get_pin", {
  description: "Everything the dataset says about one GPIO: capabilities, ADC channel, strapping, pull state after reset, notes, sources.",
  inputSchema: { board, gpio: z.number().int() },
}, run(({ board, gpio }) => getPin(board, gpio)));

server.registerTool("find_safe_pins", {
  description: "Pins that can do the job and have no known issue in the dataset (not reserved, not strapping, no pull-down after reset for outputs, no ADC2 when Wi-Fi is on). Also lists excluded pins with the reason.",
  inputSchema: { board, use, wifi: z.boolean().optional().describe("Project uses Wi-Fi (excludes ADC2 pins for analog reads).") },
}, run(({ board, use, wifi }) => findSafePins(board, use, wifi ?? false)));

server.registerTool("check_pin_usage", {
  description: "Check a pin plan against the dataset: reserved pins, input-only pins used as outputs, missing pull-ups, ADC2 with Wi-Fi, strapping pins, pull-down after reset on relays, duplicates.",
  inputSchema: { board, assignments: z.array(z.object({ gpio: z.number().int(), use })).min(1), wifi: z.boolean().optional() },
}, run(({ board, assignments, wifi }) => checkPinUsage(board, assignments, wifi ?? false)));

await server.connect(new StdioServerTransport());
