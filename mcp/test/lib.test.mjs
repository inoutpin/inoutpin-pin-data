import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPinUsage, findSafePins, getPin, getBoard, listBoards, NotFound } from "../lib.mjs";

const D = "esp32-devkit-v1";
const rules = (r) => r.issues.map((i) => `${i.gpio}:${i.rule}`);

test("lists all boards with a source quality label", () => {
  const boards = listBoards();
  assert.ok(boards.length >= 19);
  assert.ok(boards.every((b) => ["vendor-sourced", "core-docs-only", "secondary-only", "no-source"].includes(b.source_quality)));
  assert.deepEqual(listBoards("rp2040").map((b) => b.slug), ["raspberry-pi-pico"]);
});

test("flash pins are errors", () => {
  assert.ok(rules(checkPinUsage(D, [{ gpio: 6, use: "output" }])).includes("6:reserved"));
});

test("input-only pins cannot be outputs or use the pull-up", () => {
  const r = checkPinUsage(D, [{ gpio: 34, use: "output" }, { gpio: 35, use: "input_pullup" }]);
  assert.ok(rules(r).includes("34:input-only"));
  assert.ok(rules(r).includes("35:no-pullup"));
  assert.equal(r.verdict, "problems");
});

test("ADC2 with Wi-Fi is flagged, ADC1 is not", () => {
  assert.ok(rules(checkPinUsage(D, [{ gpio: 25, use: "adc" }], true)).includes("25:adc2-wifi"));
  assert.ok(!rules(checkPinUsage(D, [{ gpio: 25, use: "adc" }], false)).includes("25:adc2-wifi"));
  assert.equal(checkPinUsage(D, [{ gpio: 34, use: "adc" }], true).verdict, "no-known-issues");
});

test("a relay on a pin with a pull-down after reset or a strapping pin is a warning", () => {
  const r = checkPinUsage(D, [{ gpio: 12, use: "relay" }, { gpio: 4, use: "relay" }]);
  assert.ok(rules(r).includes("12:strapping"));
  assert.ok(rules(r).includes("12:boot-pull-down"));
  assert.ok(rules(r).includes("4:boot-pull-down"));
});

test("duplicates and unknown pins are errors", () => {
  const r = checkPinUsage(D, [{ gpio: 21, use: "output" }, { gpio: 21, use: "input" }, { gpio: 99, use: "input" }]);
  assert.ok(rules(r).includes("21:duplicate"));
  assert.ok(rules(r).includes("99:unknown-pin"));
});

test("find_safe_pins for a relay avoids flash, strapping and pull-down pins", () => {
  const safe = findSafePins(D, "relay").safe.map((p) => p.gpio);
  for (const bad of [0, 1, 2, 3, 4, 5, 6, 12, 13, 14, 15, 34]) assert.ok(!safe.includes(bad), `GPIO${bad} must not be listed`);
  for (const good of [16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33]) assert.ok(safe.includes(good), `GPIO${good} should be listed`);
});

test("find_safe_pins for adc with Wi-Fi returns only ADC1 pins", () => {
  const safe = findSafePins(D, "adc", true).safe.map((p) => p.gpio).sort((a, b) => a - b);
  assert.deepEqual(safe, [32, 33, 34, 35, 36, 39]);
});

test("every answer carries sources and the disclaimer", () => {
  const r = getPin(D, 12);
  assert.ok(r.sources.length > 0 && r.source_quality && r.disclaimer);
});

test("unknown board or pin throws NotFound", () => {
  assert.throws(() => getBoard("nope"), NotFound);
  assert.throws(() => getPin(D, 9999), NotFound);
});
