# InOutPin open pin data

GPIO pin data for 19 boards (ESP32 family, ESP8266, Arduino, Raspberry Pi Pico and Pi), with the sources each board relies on, plus an [MCP](https://modelcontextprotocol.io) server so an AI assistant can look pins up instead of guessing them.

Maintained by KBM for [InOutPin](https://inoutpin.com), a free GPIO pin planner.

## What is in here

| Path | Content | License |
|---|---|---|
| `data/boards.json` | All boards, all pins, sources | CC BY 4.0 |
| `data/boards/<slug>.json` | One file per board | CC BY 4.0 |
| `data/pins.csv` | One row per pin, all boards | CC BY 4.0 |
| `mcp/` | MCP server (Node 20+) | MIT |
| `bench/` | Sketches for bench measurements (not yet run) | MIT |

Per pin: capabilities (input, output, pull-up, PWM, interrupt, ADC/DAC/touch channel), `reserved` reason (flash, PSRAM...), `strapping`, `boot_pull_after_reset`, `boot_activity_reported`, and notes. Per board: MCU, logic voltage, default I2C/SPI/UART/I2S pins, onboard LED, sources.

## How reliable is it? Read this

- Each board lists its sources. `source_quality` says what they are:
  - `vendor-sourced`: at least one document from the chip or board maker is listed (datasheet, user guide, vendor wiki).
  - `core-docs-only`: only the Arduino core documentation, which does not describe the module itself.
  - `secondary-only`: tutorials or third-party pages only.
  - `vendor-sourced` does **not** mean every field was checked line by line. It means a vendor document is the basis.
- `boot_pull_after_reset` comes from the ESP32 datasheet (IO_MUX table, v5.3). It is filled in for the classic ESP32 boards: `esp32-devkit-v1`, `esp32-devkitc-v4`, `esp32-wrover-devkit` and `esp32-cam` (same chip, free pins only). `null` means **not recorded**, not "no pull": the other chips (ESP32-S3, C3, C6, ESP8266, RP2040) are not filled in.
- `boot_activity_reported` is **community-reported** (a signal at boot) and is **not documented by Espressif**. Treat it as a precaution, not a fact.
- Nothing here was measured on a bench yet. The sketches in `bench/` are meant for that.
- Pin data varies between clones. Always check the datasheet of your exact module.

Found a mistake? Open an issue or a pull request with a link to the vendor document that shows the right value.

## MCP server

Tools: `list_boards`, `get_board`, `get_pin`, `find_safe_pins`, `check_pin_usage`. Every answer includes the sources and a disclaimer.

```bash
cd mcp && npm install
```

Claude Code:

```bash
claude mcp add inoutpin-pins -- node /absolute/path/to/mcp/index.mjs
```

Other clients (JSON config):

```json
{ "mcpServers": { "inoutpin-pins": { "command": "node", "args": ["/absolute/path/to/mcp/index.mjs"] } } }
```

Then ask, for example: "Which ESP32 DevKit V1 pins can drive a relay without glitching at boot, with Wi-Fi on?"

Tests: `cd mcp && npm test`.

## Use and credit

Data: CC BY 4.0. Credit "InOutPin (https://inoutpin.com)" and link to this repository. Code: MIT.
This is not an official Espressif, Raspberry Pi, Arduino or Seeed product.
