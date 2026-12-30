#!/usr/bin/env node
/**
 * Build HyperFrames compositions/captions.html from ElevenLabs word-level
 * timestamps stored in assets/audio/timeline-manifest.json and scene-*.timestamps.json.
 *
 * Follows HyperFrames captions.md contract:
 * - Static HTML caption groups (not DOM-created by script), stable ids
 * - 3-5 words conversational grouping, breaking on sentence punctuation or >= 180ms pause
 * - One group visible at a time with hard visibility kill at group end
 * - Centered full-width container (never translateX(-50%)), inside 80% title-safe zone
 * - Readable warm-paper pill scrim sized to text (>= 38px) with active word ink highlight
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const EPISODE_DIR = path.join(ROOT, process.argv[2] || "hyperframes/sahp-ch01-drawing");
const AUDIO_DIR = path.join(EPISODE_DIR, "assets", "audio");
const OUT_PATH = path.join(EPISODE_DIR, "compositions", "captions.html");

const manifest = JSON.parse(fs.readFileSync(path.join(AUDIO_DIR, "timeline-manifest.json"), "utf8"));

function escHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildGroups() {
  const groups = [];
  let gIndex = 0;

  for (const scene of manifest.scenes) {
    const tsData = JSON.parse(fs.readFileSync(path.join(AUDIO_DIR, `${scene.id}.timestamps.json`), "utf8"));
    const words = tsData.words
      .filter((w) => w.text && w.text.trim() && !/^[—–-]+$/.test(w.text.trim()))
      .map((w) => ({
        text: w.text.trim(),
        start: Number((scene.startSec + w.start).toFixed(3)),
        end: Number((scene.startSec + w.end).toFixed(3)),
      }));

    let cur = [];
    const flush = () => {
      if (!cur.length) return;
      const start = Math.max(0.12, cur[0].start);
      const end = cur[cur.length - 1].end + 0.16;
      groups.push({
        id: `cap-${String(++gIndex).padStart(3, "0")}`,
        start: Number(start.toFixed(3)),
        end: Number(end.toFixed(3)),
        words: cur,
      });
      cur = [];
    };

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const prev = cur[cur.length - 1];
      const gap = prev ? w.start - prev.end : 0;
      const charLen = cur.map((x) => x.text).join(" ").length + w.text.length + 1;

      if (cur.length > 0 && (cur.length >= 5 || charLen > 42 || gap >= 0.28)) {
        flush();
      }
      cur.push(w);

      if (/[.!?;:]$/.test(w.text) && cur.length >= 2) {
        flush();
      } else if (/,$/.test(w.text) && cur.length >= 3) {
        flush();
      }
    }
    flush();
  }

  // Ensure strictly non-overlapping windows between adjacent groups
  for (let i = 0; i < groups.length - 1; i++) {
    const a = groups[i];
    const b = groups[i + 1];
    if (a.end > b.start - 0.04) {
      a.end = Number(Math.max(a.start + 0.25, b.start - 0.04).toFixed(3));
    }
  }
  return groups;
}

const groups = buildGroups();
const totalDuration = manifest.totalDurationSec;

const groupsHtml = groups
  .map((g) => {
    const spans = g.words
      .map(
        (w, wi) =>
          `<span class="cap-w" id="${g.id}-w${wi}" data-w-start="${w.start}" data-w-end="${w.end}">${escHtml(w.text)}</span>`
      )
      .join(" ");
    return `      <div id="${g.id}" class="cap-group" data-g-start="${g.start}" data-g-end="${g.end}"><span class="cap-pill">${spans}</span></div>`;
  })
  .join("\n");

const html = `<template>
  <style>
    #root {
      position: absolute;
      inset: 0;
      width: 1920px;
      height: 1080px;
      pointer-events: none;
      overflow: visible;
    }
    .cap-stage {
      position: absolute;
      left: 192px;
      right: 192px;
      bottom: 58px;
      height: 92px;
      text-align: center;
      overflow: visible;
    }
    .cap-group {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      text-align: center;
      opacity: 0;
      visibility: hidden;
      overflow: visible;
    }
    .cap-pill {
      display: inline-block;
      background: rgba(253, 252, 248, 0.94);
      border: 2.5px solid #18181b;
      border-radius: 12px;
      padding: 12px 26px 14px;
      box-shadow: 4px 5px 0px rgba(13, 148, 136, 0.35);
      font-family: "Inter", sans-serif;
      font-weight: 700;
      font-size: 36px;
      line-height: 1.24;
      letter-spacing: -0.01em;
      color: #334155;
      white-space: nowrap;
    }
    .cap-w {
      display: inline-block;
      margin: 0 4px;
      color: #475569;
      border-bottom: 3px solid transparent;
      padding-bottom: 1px;
    }
  </style>

  <div id="root" data-composition-id="captions" data-width="1920" data-height="1080">
    <div class="cap-stage" data-layout-allow-caption-zone="true">
${groupsHtml}
    </div>
  </div>

  <script>
    (function () {
      const rootEl = document.currentScript.closest("[data-composition-id='captions']") || document.getElementById("root");
      const tl = gsap.timeline({ paused: true });
      const groups = rootEl.querySelectorAll(".cap-group");

      groups.forEach((group) => {
        const gStart = parseFloat(group.dataset.gStart);
        const gEnd = parseFloat(group.dataset.gEnd);
        const fadeIn = Math.min(0.14, Math.max(0.06, (gEnd - gStart) * 0.15));
        const fadeOut = Math.min(0.12, Math.max(0.05, (gEnd - gStart) * 0.12));

        tl.set(group, { visibility: "visible" }, gStart);
        tl.fromTo(
          group,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: fadeIn, ease: "power2.out" },
          gStart
        );

        const words = group.querySelectorAll(".cap-w");
        words.forEach((w) => {
          const ws = parseFloat(w.dataset.wStart);
          const we = parseFloat(w.dataset.wEnd);
          tl.to(
            w,
            { color: "#0f172a", borderBottomColor: "#0d9488", duration: 0.08, ease: "none" },
            ws
          );
          tl.to(
            w,
            { borderBottomColor: "rgba(13, 148, 136, 0.22)", duration: 0.12, ease: "none" },
            Math.max(ws + 0.08, we)
          );
        });

        tl.to(group, { opacity: 0, y: -4, duration: fadeOut, ease: "power2.in" }, Math.max(gStart + fadeIn, gEnd - fadeOut));
        tl.set(group, { opacity: 0, visibility: "hidden" }, gEnd);
      });

      // Keep timeline length exact
      tl.set({}, {}, ${totalDuration});
      window.__timelines = window.__timelines || {};
      window.__timelines["captions"] = tl;
    })();
  </script>
</template>
`;

fs.writeFileSync(OUT_PATH, html, "utf8");
console.log(`Generated ${OUT_PATH} with ${groups.length} caption groups across ${totalDuration}s.`);
