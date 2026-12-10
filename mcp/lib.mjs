import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const dataPath = process.env.INOUTPIN_DATA ?? join(here, "..", "data", "boards.json");

export const dataset = JSON.parse(readFileSync(dataPath, "utf8"));
const bySlug = new Map(dataset.boards.map((b) => [b.slug, b]));

export const DISCLAIMER =
  "Derived from the open InOutPin pin dataset. Check source_quality and the listed sources; verify against the datasheet of your exact module before wiring anything that matters.";

export class NotFound extends Error {}

export function getBoard(slug) {
  const b = bySlug.get(slug);
  if (!b) throw new NotFound(`Unknown board "${slug}". Known boards: ${[...bySlug.keys()].join(", ")}`);
  return b;
}

const sourcesOf = (b) => ({ source_quality: b.source_quality, sources: b.sources });

export function listBoards(family) {
  return dataset.boards
    .filter((b) => !family || b.family === family)
    .map((b) => ({ slug: b.slug, name: b.name, family: b.family, mcu: b.mcu, logic_voltage: b.logic_voltage, pin_count: b.pins.length, source_quality: b.source_quality }));
}

export function boardInfo(slug) {
  const { pins, ...rest } = getBoard(slug);
  return { ...rest, pin_count: pins.length, disclaimer: DISCLAIMER };
}

export function getPin(slug, gpio) {
  const b = getBoard(slug);
  const pin = b.pins.find((p) => p.gpio === gpio);
  if (!pin) throw new NotFound(`Board ${slug} has no GPIO ${gpio} in the dataset.`);
  return { board: slug, pin, ...sourcesOf(b), disclaimer: DISCLAIMER };
}

const isAdc2 = (p) => typeof p.adc === "string" && /^ADC2/i.test(p.adc);
const hasAvoidNote = (p) => p.notes.some((n) => n.level === "avoid");
const OUTPUT_USES = new Set(["output", "pwm", "relay"]);

/** Issues for using one pin in one way. Severity "error" = will not work or can damage; "warning" = depends on your hardware. */
function pinIssues(board, pin, use, wifi) {
  const out = [];
  const add = (severity, rule, message) => out.push({ gpio: pin.gpio, label: pin.label, use, severity, rule, message });
  if (pin.reserved) add("error", "reserved", `Not usable: ${pin.reserved}.`);
  if (OUTPUT_USES.has(use) && !pin.output) add("error", "input-only", "This pin cannot drive an output.");
  if (use === "input_pullup" && !pin.pullup) add("error", "no-pullup", "This pin has no internal pull-up.");
  if (use === "adc" && !pin.adc) add("error", "no-adc", "This pin has no analog input.");
  if (use === "adc" && wifi && isAdc2(pin)) add("warning", "adc2-wifi", `${pin.adc} shares hardware with Wi-Fi; on the classic ESP32 reads fail while Wi-Fi is active. Use an ADC1 pin.`);
  if (pin.strapping) add("warning", "strapping", "Strapping pin: its level at reset selects boot options. Keep external parts from driving it during reset.");
  if (OUTPUT_USES.has(use) && pin.boot_pull_after_reset === "down") add("warning", "boot-pull-down", "Internal pull-down after reset: an active-LOW relay or driver module can read it as ON.");
  if (use === "relay" && pin.boot_activity_reported) add("warning", "boot-activity", "Community reports of activity at boot on this pin (not documented by the chip vendor).");
  for (const n of pin.notes) if (n.level === "avoid") add("warning", "note-avoid", n.text);
  return out;
}

export function checkPinUsage(slug, assignments, wifi = false) {
  const b = getBoard(slug);
  const issues = [];
  const seen = new Map();
  for (const a of assignments) {
    const pin = b.pins.find((p) => p.gpio === a.gpio);
    if (!pin) { issues.push({ gpio: a.gpio, use: a.use, severity: "error", rule: "unknown-pin", message: `GPIO ${a.gpio} is not on ${slug}.` }); continue; }
    if (seen.has(a.gpio)) issues.push({ gpio: a.gpio, label: pin.label, use: a.use, severity: "error", rule: "duplicate", message: `GPIO ${a.gpio} is assigned twice (${seen.get(a.gpio)} and ${a.use}).` });
    seen.set(a.gpio, a.use);
    issues.push(...pinIssues(b, pin, a.use, wifi));
  }
  const errors = issues.filter((i) => i.severity === "error").length;
  const warnings = issues.length - errors;
  return { board: slug, wifi, verdict: errors ? "problems" : warnings ? "warnings" : "no-known-issues", errors, warnings, issues, ...sourcesOf(b), disclaimer: DISCLAIMER };
}

const CAN = {
  output: (p) => p.output, relay: (p) => p.output, pwm: (p) => p.pwm && p.output,
  input: (p) => p.input, input_pullup: (p) => p.input && p.pullup, adc: (p) => !!p.adc,
};

/** Pins with no known issue for this use. Empty "excluded" reasons are not listed: only what the dataset knows. */
export function findSafePins(slug, use, wifi = false) {
  if (!CAN[use]) throw new NotFound(`Unknown use "${use}". Use one of: ${Object.keys(CAN).join(", ")}`);
  const b = getBoard(slug);
  const safe = [];
  const excluded = [];
  for (const p of b.pins) {
    if (!CAN[use](p)) continue;
    const issues = pinIssues(b, p, use, wifi);
    if (issues.length || hasAvoidNote(p)) excluded.push({ gpio: p.gpio, label: p.label, reasons: issues.map((i) => i.rule) });
    else safe.push({ gpio: p.gpio, label: p.label, code: p.code });
  }
  return { board: slug, use, wifi, safe, excluded, ...sourcesOf(b), disclaimer: DISCLAIMER };
}
