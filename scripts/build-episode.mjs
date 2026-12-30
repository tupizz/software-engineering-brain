#!/usr/bin/env node
/**
 * Generic HyperFrames Hand-Drawn Layered Episode Compiler.
 *
 * Reads <episodeDir>/EPISODE.json + assets/audio/timeline-manifest.json
 * and generates:
 *   - hyperframes.json
 *   - index.html
 *   - compositions/scene-01.html .. scene-0N.html
 *   - runs scripts/build-captions.mjs -> compositions/captions.html
 *
 * Every generated scene honors the HyperFrames contract:
 *   - #faf9f4 warm-white drafting paper, Kalam + Patrick Hand + JetBrains Mono
 *   - >= 28px readable text floor, 80% title-safe boxes, clear of bottom caption bar
 *   - Full multi-layer RGBA progressive reveals, wipe arrows, ghosting & living motion
 *   - Snappy 0.22s/0.24s seam transitions (no blank white flash, no empty frame at t=0)
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const EPISODE_DIR = path.isAbsolute(process.argv[2] || "")
  ? process.argv[2]
  : path.join(ROOT, process.argv[2]);

const episode = JSON.parse(fs.readFileSync(path.join(EPISODE_DIR, "EPISODE.json"), "utf8"));
const manifest = JSON.parse(
  fs.readFileSync(path.join(EPISODE_DIR, "assets", "audio", "timeline-manifest.json"), "utf8")
);

const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function renderSceneHtml(sceneCfg, slot, isFirst, isLast) {
  const id = sceneCfg.id;
  const p = id.replace(/[^a-z0-9]/gi, "");
  const dur = slot.slotDurationSec;
  const kickerColor = sceneCfg.kickerColor || "#0d9488";

  if (sceneCfg.layout === "recap-cards") {
    const cards = sceneCfg.cards || [];
    const n = cards.length;
    const cardW = n === 5 ? 290 : 356;
    const imgSize = n === 5 ? 170 : 186;
    const shadows = [
      "rgba(37, 99, 235, 0.36)",
      "rgba(13, 148, 136, 0.38)",
      "rgba(250, 204, 21, 0.58)",
      "rgba(234, 88, 12, 0.38)",
      "rgba(13, 148, 136, 0.42)",
    ];
    const headColors = ["#2563eb", "#0f766e", "#b45309", "#ea580c", "#0d9488"];
    const cardHtml = cards
      .map(
        (c, i) => `        <div id="${p}-d${i + 1}" class="drv" style="box-shadow:6px 6px 0px ${shadows[i % shadows.length]}" data-beat="d${i + 1}">
          <img class="drv-img" src="${esc(c.icon)}" alt="${esc(c.title)}" />
          <div class="drv-n">0${i + 1}</div>
          <div class="drv-h" style="color:${headColors[i % headColors.length]}">${esc(c.title)}</div>
        </div>`
      )
      .join("\n");

    const cardTweens = cards
      .map(
        (c, i) =>
          `      tl.fromTo(q("#${p}-d${i + 1}"), { opacity: ${i === 0 ? 0.35 : 0.14}, y: 20, scale: 0.93 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "back.out(1.5)" }, ${i === 0 ? Math.min(c.at, 0.55) : c.at});`
      )
      .join("\n");

    const idsArr = cards.map((_, i) => `q("#${p}-d${i + 1}")`).join(", ");
    const waveAt = Number(((cards[cards.length - 1]?.at || 10) + 1.4).toFixed(2));

    return `<template>
  <style>
    @font-face { font-family: "Patrick Hand"; src: url("assets/fonts/PatrickHand-Regular.ttf") format("truetype"); font-weight: 400; font-style: normal; }
    @font-face { font-family: "Kalam"; src: url("assets/fonts/Kalam-Bold.ttf") format("truetype"); font-weight: 700; font-style: normal; }
    #root { position: absolute; inset: 0; background: #faf9f4; overflow: hidden; font-family: "Patrick Hand", "Inter", sans-serif; color: #18181b; }
    .st { position: absolute; inset: 0; opacity: 0; }
    .hdr { position: absolute; left: 192px; right: 192px; top: 38px; text-align: center; z-index: 6; }
    .kicker { font-family: "JetBrains Mono", monospace; font-size: 28px; font-weight: 700; letter-spacing: 0.08em; color: ${kickerColor}; text-transform: uppercase; margin-bottom: 10px; }
    .title { font-family: "Kalam", sans-serif; font-size: 52px; font-weight: 700; line-height: 1.12; color: #18181b; }
    .ruler { position: absolute; left: 192px; right: 192px; top: 214px; display: flex; justify-content: space-between; gap: 18px; z-index: 5; }
    .drv { width: ${cardW}px; background: #faf9f4; border: 3px solid #18181b; border-radius: 12px; padding: 14px 12px 16px; text-align: center; opacity: 0; }
    .drv-img { width: ${imgSize}px; height: ${imgSize}px; object-fit: contain; display: block; margin: 0 auto 10px; }
    .drv-n { font-family: "JetBrains Mono", monospace; font-size: 28px; font-weight: 700; color: #64748b; }
    .drv-h { font-family: "Kalam", sans-serif; font-size: 30px; font-weight: 700; line-height: 1.12; margin-top: 2px; }
    .quote-wrap { position: absolute; left: 192px; right: 192px; top: 618px; text-align: center; z-index: 7; }
    .quote-pill { display: inline-block; padding: 10px 26px; background: #fef9c3; border: 3px solid #18181b; border-radius: 10px; box-shadow: 6px 6px 0px rgba(37, 99, 235, 0.3); font-family: "Kalam", sans-serif; font-size: 33px; font-weight: 700; color: #18181b; opacity: 0; }
    .next-wrap { position: absolute; left: 192px; right: 192px; top: 758px; text-align: center; z-index: 8; }
    .next-box { display: inline-block; background: #faf9f4; border: 3.5px solid #18181b; border-radius: 12px; padding: 12px 32px; box-shadow: 8px 8px 0px rgba(13, 148, 136, 0.45); opacity: 0; }
    .nt { font-family: "JetBrains Mono", monospace; font-size: 28px; font-weight: 700; color: #2563eb; }
    .nh { font-family: "Kalam", sans-serif; font-size: 35px; font-weight: 700; color: #18181b; margin-left: 12px; }
  </style>
  <div id="root" data-composition-id="${id}" data-width="1920" data-height="1080">
    <div id="${p}-st" class="st">
      <div class="hdr" data-beat="recap-title">
        <div class="kicker">${esc(sceneCfg.kicker)}</div>
        <h2 class="title">${esc(sceneCfg.title)}</h2>
      </div>
      <div class="ruler">
${cardHtml}
      </div>
      <div class="quote-wrap">
        <div id="${p}-q" class="quote-pill" data-beat="recap-quote">${esc(sceneCfg.quote)}</div>
      </div>
      <div class="next-wrap">
        <div id="${p}-next" class="next-box" data-beat="outro-next">
          <span class="nt">${esc(sceneCfg.nextTag)}</span>
          <span class="nh">${esc(sceneCfg.nextTitle)}</span>
        </div>
      </div>
    </div>
  </div>
  <script>
    (function () {
      const s = document.currentScript.closest("[data-composition-id='${id}']") || document.getElementById("root");
      const q = (sel) => s.querySelector(sel);
      const tl = gsap.timeline({ paused: true });
      tl.fromTo(q("#${p}-st"), { opacity: 0.25, y: 10 }, { opacity: 1, y: 0, duration: 0.24, ease: "power2.out" }, 0);
${cardTweens}
      tl.to([${idsArr}], { y: -8, duration: 0.65, stagger: 0.14, yoyo: true, repeat: 1, ease: "sine.inOut" }, ${waveAt});
      tl.fromTo(q("#${p}-q"), { opacity: 0, scale: 0.94, y: 14 }, { opacity: 1, scale: 1, y: 0, duration: 0.48, ease: "back.out(1.4)" }, ${sceneCfg.quoteAt});
      tl.fromTo(q("#${p}-next"), { opacity: 0, y: 18, scale: 0.95 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.4)" }, ${sceneCfg.nextAt});
      tl.set({}, {}, ${dur});
      window.__timelines = window.__timelines || {};
      window.__timelines["${id}"] = tl;
    })();
  </script>
</template>
`;
  }

  // General layered drawing scene: layers[] + pills[] + cards[] + camera[]
  const artRect = sceneCfg.artRect || { left: 205, top: 68, width: 1510, height: 850 };
  const layersHtml = (sceneCfg.layers || [])
    .map(
      (l, i) =>
        `        <img id="${p}-l${i}" class="lyr" style="z-index:${l.z || 2};transform-origin:${l.origin || "50% 50%"}" src="${esc(l.src)}" alt="${esc(l.alt || l.name)}" />`
    )
    .join("\n");

  const pillsHtml = (sceneCfg.topPills || [])
    .map(
      (tp, i) =>
        `        <span id="${p}-tp${i}" class="tpill" style="color:${tp.color || "#2563eb"};border-color:${tp.color || "#2563eb"}">${esc(tp.text)}</span>`
    )
    .join("\n");

  const cardsHtml = (sceneCfg.cards || [])
    .map((c, i) => {
      const pos = [
        c.left !== undefined ? `left:${c.left}px` : "",
        c.right !== undefined ? `right:${c.right}px` : "",
        c.top !== undefined ? `top:${c.top}px` : "",
        c.width !== undefined ? `width:${c.width}px` : "",
        c.bg ? `background:${c.bg}` : "",
        c.border ? `border-color:${c.border}` : "",
        `box-shadow:6px 6px 0px ${c.shadow || "rgba(13,148,136,0.38)"}`,
      ]
        .filter(Boolean)
        .join(";");
      return `      <div id="${p}-c${i}" class="card" style="${pos}" data-beat="c${i}">
        <div class="ch" style="color:${c.headColor || "#18181b"}">${esc(c.head)}</div>
        ${c.sub ? `<div class="cp">${esc(c.sub)}</div>` : ""}
      </div>`;
    })
    .join("\n");

  // Build initial state + GSAP timeline commands
  const initLines = [];
  const animLines = [];

  if (isFirst) {
    initLines.push(`      tl.set(q("#${p}-st"), { opacity: 1, y: 0 }, 0);`);
    animLines.push(
      `      tl.to(q("#${p}-u"), { strokeDashoffset: 0, autoRound: false, duration: 0.85, ease: "power2.out" }, 0.2);`
    );
  } else {
    initLines.push(
      `      tl.fromTo(q("#${p}-st"), { opacity: 0.25, y: 10 }, { opacity: 1, y: 0, duration: 0.24, ease: "power2.out" }, 0);`
    );
  }

  const cam0 = sceneCfg.cameraInit || { scale: 1.07, x: 130, y: 0 };
  initLines.push(`      tl.set(q("#${p}-cam"), ${JSON.stringify(cam0)}, 0);`);

  (sceneCfg.layers || []).forEach((l, i) => {
    const sel = `q("#${p}-l${i}")`;
    if (l.mode === "wipe-right") {
      initLines.push(`      tl.set(${sel}, { opacity: 0, clipPath: "inset(0% 100% 0% 0%)" }, 0);`);
      animLines.push(`      tl.set(${sel}, { opacity: 1 }, ${l.at});`);
      animLines.push(
        `      tl.to(${sel}, { clipPath: "inset(0% 0% 0% 0%)", duration: ${l.dur || 0.75}, ease: "power2.out" }, ${Number((l.at + 0.05).toFixed(2))});`
      );
    } else if (l.mode === "wipe-down") {
      initLines.push(`      tl.set(${sel}, { opacity: 0, clipPath: "inset(0% 0% 100% 0%)" }, 0);`);
      animLines.push(`      tl.set(${sel}, { opacity: 1 }, ${l.at});`);
      animLines.push(
        `      tl.to(${sel}, { clipPath: "inset(0% 0% 0% 0%)", duration: ${l.dur || 0.7}, ease: "power2.out" }, ${Number((l.at + 0.05).toFixed(2))});`
      );
    } else if (l.visibleAtZero) {
      initLines.push(
        `      tl.fromTo(${sel}, { opacity: ${l.startOpacity ?? 0.9}, scale: 0.95, y: 10 }, { opacity: 1, scale: 1, y: 0, duration: 0.9, ease: "power2.out" }, 0);`
      );
    } else {
      initLines.push(`      tl.set(${sel}, { opacity: 0, scale: 0.85, y: 20 }, 0);`);
      animLines.push(
        `      tl.to(${sel}, { opacity: 1, scale: ${l.popScale || 1.02}, y: 0, duration: ${l.dur || 0.5}, ease: "back.out(1.5)" }, ${l.at});`
      );
    }
    if (l.wiggleAt !== undefined) {
      animLines.push(
        `      tl.to(${sel}, { rotation: ${l.wiggleDeg || -1.2}, duration: 0.6, yoyo: true, repeat: ${l.wiggleRepeat || 3}, ease: "sine.inOut" }, ${l.wiggleAt});`
      );
    }
    if (l.floatAt !== undefined) {
      animLines.push(
        `      tl.to(${sel}, { y: -8, duration: 1.4, yoyo: true, repeat: ${l.floatRepeat || 2}, ease: "sine.inOut" }, ${l.floatAt});`
      );
    }
    if (l.dimAt !== undefined) {
      animLines.push(
        `      tl.to(${sel}, { opacity: ${l.dimTo ?? 0.3}, scale: 0.97, rotation: 0, duration: 0.55, ease: "power2.out" }, ${l.dimAt});`
      );
    }
    if (l.restoreAt !== undefined) {
      animLines.push(
        `      tl.to(${sel}, { opacity: ${l.restoreTo ?? 0.72}, scale: 1, duration: 0.6, ease: "power2.out" }, ${l.restoreAt});`
      );
    }
  });

  (sceneCfg.cameraMoves || []).forEach((cm) => {
    animLines.push(
      `      tl.to(q("#${p}-cam"), { scale: ${cm.scale}, x: ${cm.x}, y: ${cm.y}, duration: ${cm.dur || 1.2}, ease: "power2.inOut" }, ${cm.at});`
    );
  });

  (sceneCfg.topPills || []).forEach((tp, i) => {
    animLines.push(
      `      tl.fromTo(q("#${p}-tp${i}"), { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.36, ease: "back.out(1.3)" }, ${tp.at});`
    );
    if (tp.hideAt !== undefined) {
      animLines.push(`      tl.to(q("#${p}-tp${i}"), { opacity: 0, duration: 0.3 }, ${tp.hideAt});`);
    }
  });

  (sceneCfg.cards || []).forEach((c, i) => {
    animLines.push(
      `      tl.fromTo(q("#${p}-c${i}"), { opacity: 0, y: 16, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: "back.out(1.35)" }, ${c.at});`
    );
    if (c.dimAt !== undefined) {
      animLines.push(`      tl.to(q("#${p}-c${i}"), { opacity: ${c.dimTo ?? 0.35}, duration: 0.4 }, ${c.dimAt});`);
    }
    if (c.hideAt !== undefined) {
      animLines.push(`      tl.to(q("#${p}-c${i}"), { opacity: 0, y: 8, duration: 0.28 }, ${c.hideAt});`);
    }
  });

  if (!isLast) {
    animLines.push(
      `      tl.to(q("#${p}-st"), { opacity: 0.18, y: -10, duration: 0.22, ease: "power2.in" }, ${Number((dur - 0.22).toFixed(2))});`
    );
  }
  animLines.push(`      tl.set({}, {}, ${dur});`);

  const titleTag = isFirst ? "h1" : "h2";
  const underlineHtml = isFirst
    ? `        <svg class="u-svg" viewBox="0 0 540 16" aria-hidden="true"><path id="${p}-u" class="u-path" pathLength="100" d="M 10 10 Q 180 3, 280 9 T 530 7" /></svg>`
    : "";

  return `<template>
  <style>
    @font-face { font-family: "Patrick Hand"; src: url("assets/fonts/PatrickHand-Regular.ttf") format("truetype"); font-weight: 400; font-style: normal; }
    @font-face { font-family: "Kalam"; src: url("assets/fonts/Kalam-Bold.ttf") format("truetype"); font-weight: 700; font-style: normal; }
    #root { position: absolute; inset: 0; background: #faf9f4; overflow: hidden; font-family: "Patrick Hand", "Inter", sans-serif; color: #18181b; }
    .st { position: absolute; inset: 0; ${isFirst ? "" : "opacity: 0;"} }
    .cam { position: absolute; inset: 0; transform-origin: 50% 50%; }
    .lyr { position: absolute; left: ${artRect.left}px; top: ${artRect.top}px; width: ${artRect.width}px; height: ${artRect.height}px; object-fit: contain; pointer-events: none; }
    .hdr { position: absolute; left: 192px; right: 192px; top: 34px; text-align: center; z-index: 6; }
    .kicker { font-family: "JetBrains Mono", monospace; font-size: 28px; font-weight: 700; letter-spacing: 0.08em; color: ${kickerColor}; text-transform: uppercase; margin-bottom: 12px; }
    .title { font-family: "Kalam", sans-serif; font-size: 52px; font-weight: 700; line-height: 1.14; color: #18181b; }
    .u-svg { display: block; margin: 2px auto 0; width: 540px; height: 16px; overflow: visible; }
    .u-path { fill: none; stroke: ${kickerColor}; stroke-width: 6; stroke-linecap: round; stroke-dasharray: 100 120; stroke-dashoffset: 110; }
    .pill-row { position: absolute; left: 192px; right: 192px; top: 164px; text-align: center; z-index: 7; }
    .tpill { display: inline-block; margin: 0 8px; padding: 6px 18px; background: #faf9f4; border: 2.5px solid #18181b; border-radius: 8px; font-family: "JetBrains Mono", monospace; font-size: 28px; font-weight: 700; opacity: 0; }
    .card { position: absolute; background: #faf9f4; border: 3px solid #18181b; border-radius: 10px; padding: 10px 18px; z-index: 7; opacity: 0; }
    .ch { font-family: "Kalam", sans-serif; font-size: 31px; font-weight: 700; line-height: 1.08; }
    .cp { font-size: 28px; color: #334155; line-height: 1.12; margin-top: 2px; }
  </style>
  <div id="root" data-composition-id="${id}" data-width="1920" data-height="1080">
    <div id="${p}-st" class="st">
      <div id="${p}-cam" class="cam" data-layout-allow-overflow="true">
${layersHtml}
      </div>
      <div class="hdr" data-beat="title">
        <div class="kicker">${esc(sceneCfg.kicker)}</div>
        <${titleTag} class="title">${esc(sceneCfg.title)}</${titleTag}>
${underlineHtml}
      </div>
${pillsHtml ? `      <div class="pill-row">\n${pillsHtml}\n      </div>` : ""}
${cardsHtml}
    </div>
  </div>
  <script>
    (function () {
      const s = document.currentScript.closest("[data-composition-id='${id}']") || document.getElementById("root");
      const q = (sel) => s.querySelector(sel);
      const tl = gsap.timeline({ paused: true });
${initLines.join("\n")}
${animLines.join("\n")}
      window.__timelines = window.__timelines || {};
      window.__timelines["${id}"] = tl;
    })();
  </script>
</template>
`;
}

// 1. Write hyperframes.json
fs.writeFileSync(
  path.join(EPISODE_DIR, "hyperframes.json"),
  JSON.stringify(
    {
      version: 1,
      name: manifest.episodeId,
      entry: "index.html",
      width: 1920,
      height: 1080,
      fps: 30,
      duration: manifest.totalDurationSec,
    },
    null,
    2
  ) + "\n"
);

// 2. Write index.html
const sceneHosts = manifest.scenes
  .map(
    (sc) =>
      `      <div id="${sc.id}" class="clip scene-host" data-composition-id="${sc.id}" data-composition-src="compositions/${sc.id}.html" data-track-kind="graphics" data-track-index="1" data-start="${sc.startSec}" data-duration="${sc.slotDurationSec}" data-width="1920" data-height="1080"></div>`
  )
  .join("\n");

const audioClips = manifest.scenes
  .map(
    (sc, i) =>
      `      <audio id="vo-0${i + 1}" class="clip" src="${sc.audioSrc}" data-track-index="2" data-start="${sc.startSec}" data-duration="${sc.audioDurationSec}" data-volume="1"></audio>`
  )
  .join("\n");

const indexHtml = `<!doctype html>
<html lang="pt-BR" data-composition-variables='[{"id":"episodeBadge","type":"string","label":"Episode Badge","default":"${esc(episode.badge)}"},{"id":"paperBg","type":"color","label":"Paper Background","default":"#faf9f4"}]'>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(episode.title)}</title>
    <style>
      @font-face { font-family: "Patrick Hand"; src: url("assets/fonts/PatrickHand-Regular.ttf") format("truetype"); font-weight: 400; font-style: normal; font-display: swap; }
      @font-face { font-family: "Kalam"; src: url("assets/fonts/Kalam-Bold.ttf") format("truetype"); font-weight: 700; font-style: normal; font-display: swap; }
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: var(--paperBg, #faf9f4); color: #18181b; font-family: "Patrick Hand", "Inter", sans-serif; }
      #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; }
      .paper-backdrop { position: absolute; inset: 0; background: var(--paperBg, #faf9f4); z-index: 0; }
      .scene-host { position: absolute; inset: 0; width: 1920px; height: 1080px; z-index: 1; }
      .captions-host { position: absolute; inset: 0; width: 1920px; height: 1080px; z-index: 20; pointer-events: none; }
    </style>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js"></script>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${manifest.totalDurationSec}" data-width="1920" data-height="1080">
      <div class="paper-backdrop" data-layout-ignore="true"></div>
${sceneHosts}
${audioClips}
      <div id="captions" class="clip captions-host" data-composition-id="captions" data-composition-src="compositions/captions.html" data-track-kind="captions" data-track-index="3" data-start="0" data-duration="${manifest.totalDurationSec}" data-width="1920" data-height="1080"></div>
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
fs.writeFileSync(path.join(EPISODE_DIR, "index.html"), indexHtml, "utf8");

// 3. Write scene sub-compositions
fs.mkdirSync(path.join(EPISODE_DIR, "compositions"), { recursive: true });
episode.scenes.forEach((scCfg, idx) => {
  const slot = manifest.scenes.find((m) => m.id === scCfg.id);
  if (!slot) throw new Error(`Missing timeline-manifest slot for ${scCfg.id}`);
  const html = renderSceneHtml(scCfg, slot, idx === 0, idx === episode.scenes.length - 1);
  fs.writeFileSync(path.join(EPISODE_DIR, "compositions", `${scCfg.id}.html`), html, "utf8");
});

// 4. Generate synchronized captions
execFileSync("node", [path.join(ROOT, "scripts", "build-captions.mjs"), path.relative(ROOT, EPISODE_DIR)], { stdio: "inherit" });
console.log(`Built modular HyperFrames project for ${manifest.episodeId} (${episode.scenes.length} scenes, ${manifest.totalDurationSec}s).`);
