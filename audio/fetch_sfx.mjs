#!/usr/bin/env node
/**
 * Fetches genuine CC0 real-world metallic/lock recordings via scripts/sfx.mjs.
 * Gracefully skips any cue if Openverse/Wikimedia is temporarily rate-limited
 * so audio/mix.py can always blend available CC0 clips with dsp.py physical modeling.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { execFileSync } from "node:child_process";

const SFX_SCRIPT = path.resolve("scripts/sfx.mjs");
fs.mkdirSync("assets/sfx", { recursive: true });

const CUES = [
  { query: "metal click", out: "assets/sfx/metal_click.wav", maxDur: 4, trim: "0:0.6" },
  { query: "metal scrape", out: "assets/sfx/metal_scrape.wav", maxDur: 6, trim: "0:1.2" },
  { query: "padlock", out: "assets/sfx/padlock.wav", maxDur: 6, trim: "0:1.5" },
  { query: "spring metal", out: "assets/sfx/spring_metal.wav", maxDur: 5, trim: "0:1.0" },
  { query: "room tone", out: "assets/sfx/room_tone.wav", maxDur: 30, trim: "0:12" },
];

for (const c of CUES) {
  if (fs.existsSync(c.out) && fs.statSync(c.out).size > 4096) {
    console.log(`[sfx] cached ${c.out}`);
    continue;
  }
  try {
    console.log(`[sfx] fetching "${c.query}" -> ${c.out}`);
    execFileSync(
      "node",
      [SFX_SCRIPT, "get", c.query, "--out", c.out, "--max-dur", String(c.maxDur), "--trim", c.trim],
      { stdio: "inherit", timeout: 25000 }
    );
  } catch (err) {
    console.warn(`[sfx] optional CC0 fetch skipped for "${c.query}": ${err.message}`);
  }
}
