import * as THREE from "three";
import { CSS_COLORS, LOCK_DIM } from "./palette.js";
import { clamp } from "./math.js";
import { NARR_OFFSET } from "./timeline.js";

/**
 * Groups transcript.json words into punchy 3-4 word Shorts caption chunks.
 */
function buildCaptionChunks(words) {
  const chunks = [];
  let buf = [];
  let chars = 0;

  const flush = () => {
    if (!buf.length) return;
    const normWords = buf.map((w) => {
      // Prevent Whisper inter-scene silence absorption from popping captions early
      const effStart = w.end - w.start > 0.75 ? w.end - 0.52 : w.start;
      return {
        word: String(w.word || "").trim(),
        start: effStart + NARR_OFFSET,
        end: w.end + NARR_OFFSET,
      };
    });
    chunks.push({
      start: normWords[0].start,
      end: normWords[normWords.length - 1].end + 0.14,
      words: normWords,
    });
    buf = [];
    chars = 0;
  };

  for (const w of words || []) {
    const txt = String(w.word || "").trim();
    if (!txt) continue;
    const prev = buf[buf.length - 1];
    const gap = prev ? w.start - prev.end : 0;
    const endSent = prev ? /[.!?…]$/.test(prev.word) : false;
    const endComma = prev ? /[,;:]$/.test(prev.word) : false;
    if (buf.length && (gap >= 0.42 || endSent || (endComma && buf.length >= 2) || buf.length >= 4 || chars + txt.length + 1 > 24)) {
      flush();
    }
    buf.push(w);
    chars += (buf.length > 1 ? 1 : 0) + txt.length;
  }
  flush();
  return chunks;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function createOverlay(canvas, width, height, transcriptData) {
  const ctx = canvas.getContext("2d");
  const chunks = buildCaptionChunks(transcriptData?.words || []);
  const projVec = new THREE.Vector3();

  function project(x, y, z, camera) {
    projVec.set(x, y, z).project(camera);
    return {
      x: (projVec.x * 0.5 + 0.5) * width,
      y: (-projVec.y * 0.5 + 0.5) * height,
    };
  }

  function drawCallout(anchorX, anchorY, prefBoxX, prefBoxY, title, subtitle, accentColor, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = clamp(alpha);

    // Compute pill dimensions first so box NEVER clips off 720x1280 portrait edges!
    ctx.font = "800 20px 'Montserrat', sans-serif";
    const tw = ctx.measureText(title).width;
    ctx.font = "700 14px 'JetBrains Mono', monospace";
    const sw = subtitle ? ctx.measureText(subtitle).width : 0;
    const padX = 16;
    const bw = Math.max(tw, sw) + padX * 2;
    const bh = subtitle ? 58 : 40;

    const rawBx = prefBoxX >= anchorX ? prefBoxX : prefBoxX - bw;
    const bx = clamp(rawBx, 26, width - bw - 26);
    const by = clamp(prefBoxY - bh / 2, 140, height - 350);
    const boxEdgeX = anchorX < bx + bw * 0.5 ? bx : bx + bw;
    const boxCenterY = by + bh / 2;

    // Leader line + dot
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(anchorX, anchorY);
    const midX = (anchorX + boxEdgeX) * 0.5;
    ctx.lineTo(midX, boxCenterY);
    ctx.lineTo(boxEdgeX, boxCenterY);
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(anchorX, anchorY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0A0D14";
    ctx.lineWidth = 2;
    ctx.stroke();

    drawRoundedRect(ctx, bx, by, bw, bh, 10);
    ctx.fillStyle = CSS_COLORS.pillBg;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = accentColor;
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.font = "800 20px 'Montserrat', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(title, bx + padX, subtitle ? by + 21 : by + bh / 2);

    if (subtitle) {
      ctx.fillStyle = "#E0EAFA";
      ctx.font = "700 14px 'JetBrains Mono', monospace";
      ctx.fillText(subtitle, bx + padX, by + 42);
    }
    ctx.restore();
  }

  function renderOverlay(t, state, camera) {
    ctx.clearRect(0, 0, width, height);
    const { hud } = state;

    // 1. Subtle Top Title Tag (Shot 1 Hook)
    if (hud.titleAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = clamp(hud.titleAlpha);
      const pillW = 430;
      const pillH = 48;
      const px = (width - pillW) / 2;
      const py = 74;
      drawRoundedRect(ctx, px, py, pillW, pillH, 24);
      ctx.fillStyle = CSS_COLORS.pillBg;
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 214, 0, 0.45)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = "800 19px 'Montserrat', sans-serif";
      ctx.fillStyle = CSS_COLORS.yellowPop;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("MEKANISME GEMBOK  •  CUTAWAY 3D", width / 2, py + pillH / 2 + 1);
      ctx.restore();
    }

    // 2. Shot 2 Callouts: PIN BAWAH (Cyan) & PIN ATAS (Coral)
    if (hud.calloutKeyPinAlpha > 0.01) {
      const p = project(LOCK_DIM.pinX[1], state.pins[1].keyY + 0.14, 0.08, camera);
      drawCallout(p.x, p.y, 68, p.y + 135, "PIN BAWAH", "KEY PIN (BIRU)", CSS_COLORS.cyan, hud.calloutKeyPinAlpha);
    }
    if (hud.calloutDriverPinAlpha > 0.01) {
      const p = project(LOCK_DIM.pinX[3], state.pins[3].driverY + 0.14, 0.08, camera);
      drawCallout(p.x, p.y, width - 68, p.y - 165, "PIN ATAS", "DRIVER PIN (MERAH)", CSS_COLORS.coral, hud.calloutDriverPinAlpha);
    }

    // 3. Shot 3: Dashed GARIS BATAS (SHEAR LINE) Technical Callout
    if (hud.shearLabelAlpha > 0.01) {
      const leftPt = project(-0.78, LOCK_DIM.shearY, 0.08, camera);
      const rightPt = project(0.68, LOCK_DIM.shearY, 0.08, camera);
      ctx.save();
      ctx.globalAlpha = clamp(hud.shearLabelAlpha);
      ctx.strokeStyle = CSS_COLORS.emerald;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.moveTo(leftPt.x - 16, leftPt.y);
      ctx.lineTo(rightPt.x + 16, rightPt.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Pill badge right above left/right edge
      const label = "GARIS BATAS (SHEAR LINE)";
      ctx.font = "800 17px 'Montserrat', sans-serif";
      const lw = ctx.measureText(label).width + 28;
      const lx = (width - lw) / 2;
      const ly = leftPt.y - 235;
      drawRoundedRect(ctx, lx, ly, lw, 38, 10);
      ctx.fillStyle = CSS_COLORS.pillBg;
      ctx.fill();
      ctx.strokeStyle = CSS_COLORS.emerald;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = CSS_COLORS.emerald;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, width / 2, ly + 19);
      ctx.restore();
    }

    // 4. Shot 4: Microscopic Tolerance Caliper (0.05 mm) & Torque Arc & Pin #3 Bind Badge
    if (hud.caliperAlpha > 0.01) {
      const p = project(LOCK_DIM.pinX[2], LOCK_DIM.shearY + 0.16, 0.08, camera);
      ctx.save();
      ctx.globalAlpha = clamp(hud.caliperAlpha);
      // Caliper bracket ticks around Pin #3 bore
      ctx.strokeStyle = CSS_COLORS.amber;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p.x - 28, p.y - 50);
      ctx.lineTo(p.x - 28, p.y - 115);
      ctx.moveTo(p.x + 28, p.y - 50);
      ctx.lineTo(p.x + 28, p.y - 115);
      ctx.moveTo(p.x - 28, p.y - 95);
      ctx.lineTo(p.x + 28, p.y - 95);
      ctx.stroke();
      ctx.restore();
      drawCallout(p.x, p.y - 95, width - 56, p.y - 195, "CACAT TOLERANSI", "SELISIH ± 0.05 mm", CSS_COLORS.amber, hud.caliperAlpha);
    }

    if (hud.torqueAlpha > 0.01) {
      const wp = project(-0.82, LOCK_DIM.plugY - 0.42, 0.08, camera);
      ctx.save();
      ctx.globalAlpha = clamp(hud.torqueAlpha);
      // Curved clockwise torque vector arrow
      ctx.strokeStyle = CSS_COLORS.amber;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, 44, Math.PI * 0.85, Math.PI * 1.65);
      ctx.stroke();
      // Arrowhead
      const ax = wp.x + Math.cos(Math.PI * 1.65) * 44;
      const ay = wp.y + Math.sin(Math.PI * 1.65) * 44;
      ctx.fillStyle = CSS_COLORS.amber;
      ctx.beginPath();
      ctx.moveTo(ax + 10, ay + 6);
      ctx.lineTo(ax - 8, ay - 8);
      ctx.lineTo(ax - 12, ay + 10);
      ctx.closePath();
      ctx.fill();

      ctx.font = "800 16px 'JetBrains Mono', monospace";
      ctx.fillStyle = CSS_COLORS.amber;
      ctx.textAlign = "left";
      ctx.fillText("TORSI RINGAN", wp.x - 42, wp.y + 64);
      ctx.restore();
    }

    if (hud.bindBadgeAlpha > 0.01) {
      const p = project(LOCK_DIM.pinX[2], LOCK_DIM.shearY + 0.04, 0.08, camera);
      drawCallout(p.x, p.y, width - 54, p.y - 185, "PIN #3 TERJEPIT!", "BINDING PIN", CSS_COLORS.amber, hud.bindBadgeAlpha);
    }

    // 5. Shot 5 & 6: Sleek Top 5-Pin Lockpicking Status HUD
    if (hud.progressAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = clamp(hud.progressAlpha);
      const barW = 420;
      const barH = 74;
      const bx = (width - barW) / 2;
      const by = 78;
      drawRoundedRect(ctx, bx, by, barW, barH, 16);
      ctx.fillStyle = CSS_COLORS.pillBg;
      ctx.fill();
      ctx.strokeStyle = CSS_COLORS.pillBorder;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = "700 13px 'JetBrains Mono', monospace";
      ctx.fillStyle = "#9FB2CE";
      ctx.textAlign = "center";
      ctx.fillText(`STATUS PIN TERKUNCI  (${hud.setCount}/5)`, width / 2, by + 20);

      for (let i = 0; i < 5; i++) {
        const cx = bx + 62 + i * 74;
        const cy = by + 48;
        const st = hud.setFlags[i];
        const col = st === "set" ? CSS_COLORS.emerald : st === "bind" ? CSS_COLORS.amber : CSS_COLORS.coral;

        ctx.beginPath();
        ctx.arc(cx, cy, 14, 0, Math.PI * 2);
        ctx.fillStyle = st === "set" ? col : "rgba(255,255,255,0.06)";
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = col;
        ctx.stroke();

        ctx.font = "800 14px 'JetBrains Mono', monospace";
        ctx.fillStyle = st === "set" ? "#08120C" : col;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(st === "set" ? "✓" : String(i + 1), cx, cy + 1);
      }
      ctx.restore();
    }

    // 6. Shot 6 Climax Badge: TERBUKA! (UNLOCKED)
    if (hud.unlockedAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = clamp(hud.unlockedAlpha);
      const bw = 270;
      const bh = 54;
      const bx = (width - bw) / 2;
      const by = 82;
      drawRoundedRect(ctx, bx, by, bw, bh, 27);
      ctx.fillStyle = "rgba(12, 32, 22, 0.90)";
      ctx.fill();
      ctx.strokeStyle = CSS_COLORS.emerald;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.font = "800 24px 'Montserrat', sans-serif";
      ctx.fillStyle = CSS_COLORS.emerald;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✓  TERBUKA!", width / 2, by + bh / 2 + 1);
      ctx.restore();
    }

    // 7. Kinetic Zack D. Films Subtitles (Lower Safe Zone y = 81%-86%, clear of padlock)
    const activeChunk = chunks.find((c) => t >= c.start && t <= c.end);
    if (activeChunk) {
      ctx.save();
      const baseSize = 40;
      const centerY = Math.round(height * 0.835);
      const maxLineW = width - 84;

      // Wrap words into 1 or 2 crisp lines with generous inter-word spacing
      ctx.font = `900 ${baseSize}px 'Montserrat', sans-serif`;
      const lines = [];
      let curLine = [];
      let curW = 0;
      const wordGap = Math.max(ctx.measureText(" ").width * 1.75, 20);

      for (const w of activeChunk.words) {
        const ww = ctx.measureText(w.word.toUpperCase()).width;
        if (curLine.length && curW + wordGap + ww > maxLineW) {
          lines.push(curLine);
          curLine = [w];
          curW = ww;
        } else {
          curLine.push(w);
          curW += (curLine.length > 1 ? wordGap : 0) + ww;
        }
      }
      if (curLine.length) lines.push(curLine);

      const lineH = 54;
      const startY = centerY - ((lines.length - 1) * lineH) / 2;

      lines.forEach((line, li) => {
        const ly = startY + li * lineH;
        const texts = line.map((w) => w.word.toUpperCase());
        ctx.font = `900 ${baseSize}px 'Montserrat', sans-serif`;
        const widths = texts.map((txt) => ctx.measureText(txt).width);
        const totalW = widths.reduce((a, b) => a + b, 0) + wordGap * (texts.length - 1);
        let cursorX = (width - totalW) / 2;

        line.forEach((w, wi) => {
          const txt = texts[wi];
          const isActive = t >= w.start - 0.03 && t <= w.end + 0.06;
          const cx = cursorX + widths[wi] / 2;

          ctx.save();
          ctx.translate(cx, ly);
          if (isActive) {
            ctx.scale(1.08, 1.08);
          }
          ctx.font = `900 ${baseSize}px 'Montserrat', sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.lineJoin = "round";
          ctx.lineWidth = 10;
          ctx.strokeStyle = CSS_COLORS.strokeDark;
          ctx.shadowColor = "rgba(0, 0, 0, 0.72)";
          ctx.shadowBlur = 12;
          ctx.shadowOffsetY = 4;
          ctx.strokeText(txt, 0, 0);

          ctx.shadowBlur = 0;
          ctx.shadowOffsetY = 0;
          ctx.fillStyle = isActive ? CSS_COLORS.yellowPop : CSS_COLORS.white;
          ctx.fillText(txt, 0, 0);
          ctx.restore();

          cursorX += widths[wi] + wordGap;
        });
      });
      ctx.restore();
    }
  }

  return { renderOverlay };
}
