#!/usr/bin/env node
/**
 * Render an exact frame slice [start, end) of an index.html film into a muted H.264 MP4 chunk.
 * Designed for parallel GitHub Actions matrix rendering with SwiftShader (--angle swiftshader).
 *
 * Usage:
 *   node scripts/render-chunk.mjs <filmDir> --start 0 --end 100 --fps 24 --size 720x1280
 *     --out out/chunk_00.mp4 [--workers 2] [--crf 22] [--preset fast] [--angle swiftshader]
 */

import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { loadPlaywright, openFilmPage, parseSize, startServer } from "./_page.mjs";

function parseArgs(argv) {
  const flags = {};
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const next = argv[i + 1];
      const isBool = !next || next.startsWith("--");
      flags[k] = isBool ? true : next;
      if (!isBool) i++;
    } else {
      pos.push(a);
    }
  }
  return { flags, pos };
}

async function main() {
  const { flags, pos } = parseArgs(process.argv.slice(2));
  if (!pos.length || flags.start === undefined || flags.end === undefined) {
    console.error("Usage: node scripts/render-chunk.mjs <filmDir> --start N --end M --out chunk.mp4");
    process.exit(2);
  }

  const filmDir = path.resolve(pos[0]);
  const startFrame = Number(flags.start);
  const endFrame = Number(flags.end);
  const fps = Number(flags.fps || 24);
  const reqWorkers = Number(flags.workers || 2);
  const crf = String(flags.crf ?? 22);
  const preset = String(flags.preset || "fast");
  const angle = flags.angle || "swiftshader";
  const { width, height } = parseSize(flags.size || "720x1280");
  const outPath = path.resolve(flags.out || path.join(filmDir, "out/chunk.mp4"));

  const totalSlice = Math.max(0, endFrame - startFrame);
  if (totalSlice === 0) throw new Error(`Empty frame slice [${startFrame}, ${endFrame})`);

  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const playwright = loadPlaywright(filmDir);
  const srv = await startServer(filmDir);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cinecode-chunk-"));

  try {
    const workers = Math.min(reqWorkers, totalSlice);
    const perWorker = Math.ceil(totalSlice / workers);
    const segFiles = [];
    let abortErr = null;
    const t0 = Date.now();

    console.log(`Chunk [${startFrame}, ${endFrame}) = ${totalSlice} frames (${width}x${height} @ ${fps}fps, workers=${workers}, angle=${angle})`);

    await Promise.all(
      Array.from({ length: workers }, async (_, w) => {
        const s = startFrame + w * perWorker;
        const e = Math.min(endFrame, s + perWorker);
        if (s >= e) return;

        const segName = `seg_${w}.mp4`;
        segFiles[w] = segName;

        const ctx = await openFilmPage(playwright, srv.url, {
          width,
          height,
          angle,
          quiet: w > 0,
        });

        const ff = spawn(
          "ffmpeg",
          [
            "-y",
            "-loglevel",
            "error",
            "-f",
            "image2pipe",
            "-framerate",
            String(fps),
            "-c:v",
            "mjpeg",
            "-i",
            "-",
            "-c:v",
            "libx264",
            "-preset",
            preset,
            "-crf",
            crf,
            "-pix_fmt",
            "yuv420p",
            "-movflags",
            "+faststart",
            segName,
          ],
          { cwd: tmpDir, stdio: ["pipe", "inherit", "inherit"] }
        );

        let ffErr = null;
        const closed = new Promise((resolve) => {
          ff.on("error", (err) => {
            ffErr = err;
            resolve(-1);
          });
          ff.on("close", (code) => resolve(code));
        });
        ff.stdin.on("error", () => {
          ffErr ??= new Error(`ffmpeg stdin closed early in worker ${w}`);
        });

        try {
          for (let f = s; f < e && !ffErr && !abortErr; f++) {
            await ctx.page.evaluate(async (sec) => {
              await window.render(sec);
            }, f / fps);
            if (ctx.getFatal()) {
              abortErr ??= ctx.getFatal();
              break;
            }
            const buf = await ctx.page.screenshot({ type: "jpeg", quality: 95 });
            if (ffErr || abortErr) break;
            if (!ff.stdin.write(buf)) {
              await Promise.race([new Promise((r) => ff.stdin.once("drain", r)), closed]);
            }
            if ((f - s) % 30 === 0 || f === e - 1) {
              const lost = await ctx.glLost();
              if (lost) {
                abortErr ??= new Error(`WebGL context lost (${lost}) at frame ${f}`);
                break;
              }
              console.log(`[w${w}] frame ${f}/${endFrame - 1} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
            }
          }
        } finally {
          ff.stdin.end();
          const code = await closed;
          await ctx.close();
          if (!abortErr && (ffErr || code !== 0)) {
            abortErr = ffErr || new Error(`ffmpeg exited ${code} in worker ${w}`);
          }
        }
      })
    );

    if (abortErr) throw abortErr;

    const validSegs = segFiles.filter(Boolean);
    if (validSegs.length === 1) {
      fs.copyFileSync(path.join(tmpDir, validSegs[0]), outPath);
    } else {
      fs.writeFileSync(path.join(tmpDir, "segs.txt"), validSegs.map((s) => `file '${s}'`).join("\n") + "\n");
      execFileSync(
        "ffmpeg",
        ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", "segs.txt", "-c", "copy", "-movflags", "+faststart", outPath],
        { cwd: tmpDir, stdio: "inherit" }
      );
    }

    console.log(`Chunk complete -> ${outPath} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  } finally {
    await srv.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
