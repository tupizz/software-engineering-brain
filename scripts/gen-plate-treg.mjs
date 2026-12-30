#!/usr/bin/env node
/**
 * Generate hand-drawn sketchnote plates from <episodeDir>/ART-BRIEFS.json
 * using Google Nano Banana 3 (`google-ai.image-gen.gemini-nano-banana-3`) via treg CLI.
 *
 * Uses approved Ch1/Ch3 style references inline as base64, requests 1K 16:9 plates,
 * saves directly to <episodeDir>/assets/art/<sceneId>.jpg, and logs exact settled
 * costs & call IDs to <episodeDir>/assets/art/treg-ledger.json.
 *
 * Usage:
 *   node scripts/gen-plate-treg.mjs hyperframes/sahp-ch04-drawing [--scene scene-01] [--force]
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const targetArg = args.find((a) => !a.startsWith("--"));
if (!targetArg) {
  console.error("Usage: node scripts/gen-plate-treg.mjs <episodeDir> [--scene scene-0X] [--force]");
  process.exit(1);
}
const force = args.includes("--force");
const sceneFilterIdx = args.indexOf("--scene");
const sceneFilter = sceneFilterIdx >= 0 ? args[sceneFilterIdx + 1] : null;

const EPISODE_DIR = path.isAbsolute(targetArg) ? targetArg : path.join(ROOT, targetArg);
const briefsPath = path.join(EPISODE_DIR, "ART-BRIEFS.json");
const briefs = JSON.parse(fs.readFileSync(briefsPath, "utf8"));
const artDir = path.join(EPISODE_DIR, "assets", "art");
fs.mkdirSync(artDir, { recursive: true });

const ledgerPath = path.join(artDir, "treg-ledger.json");
const ledger = fs.existsSync(ledgerPath) ? JSON.parse(fs.readFileSync(ledgerPath, "utf8")) : { calls: [], totalUsd: 0 };

// Encode style reference images once
const refParts = (briefs.styleRefs || [])
  .filter((p) => fs.existsSync(p))
  .map((p) => ({
    inlineData: {
      mimeType: p.endsWith(".png") ? "image/png" : "image/jpeg",
      data: fs.readFileSync(p).toString("base64"),
    },
  }));

const STYLE_PREFIX = `Match the EXACT hand-drawn architectural sketchnote illustration style of the attached reference images: pure flat warm-white drafting paper background (#faf9f4), crisp black fineliner ink outlines with delicate pen cross-hatching shading, and restrained marker accents ONLY in teal (#0d9488), cobalt blue (#2563eb), terracotta orange (#ea580c), and soft pale yellow (#fef08a). STRICT RULE: ABSOLUTELY ZERO TEXT, ZERO WORDS, ZERO LETTERS, ZERO NUMBERS anywhere in the image — pure visual drawings & icons only! Keep generous empty warm-white paper borders (top 20%, bottom 20%) and wide clean blank white channels between distinct visual islands so each island isolates cleanly into transparent RGBA layers.\n\nSCENE TO DRAW:\n`;

let batchCostUsd = 0;

for (const plate of briefs.plates) {
  if (sceneFilter && plate.sceneId !== sceneFilter) continue;
  const outPath = path.join(artDir, `${plate.sceneId}.jpg`);
  if (fs.existsSync(outPath) && !force) {
    console.log(`[skip] ${briefs.episodeId}/${plate.sceneId}.jpg already exists`);
    continue;
  }

  const reqBody = {
    contents: [
      {
        parts: [{ text: STYLE_PREFIX + plate.prompt }, ...refParts],
      },
    ],
    generationConfig: {
      responseModalities: ["IMAGE"],
      thinkingConfig: { thinkingLevel: "high" },
      imageConfig: {
        imageSize: "1K",
        aspectRatio: "16:9",
      },
    },
  };

  const tmpFile = path.join(os.tmpdir(), `treg-nb3-${briefs.episodeId}-${plate.sceneId}-${Date.now()}.json`);
  fs.writeFileSync(tmpFile, JSON.stringify(reqBody));

  console.log(`[gen]  ${briefs.episodeId}/${plate.sceneId} — ${plate.concept}...`);
  let rawOut;
  try {
    rawOut = execFileSync(
      "treg",
      [
        "--json",
        "call",
        "google-ai.image-gen.gemini-nano-banana-3",
        "--query",
        "model=gemini-nano-banana-3",
        "--query",
        "fields=candidates(content(parts(text,inlineData)),finishReason),usageMetadata,modelVersion,responseId,promptFeedback",
        "--data",
        `@${tmpFile}`,
      ],
      { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 180000 }
    );
  } finally {
    fs.rmSync(tmpFile, { force: true });
  }

  const env = JSON.parse(rawOut);
  const meta = env._treg || {};
  const costUsd = (meta.charged_micro || 0) / 1e6;
  batchCostUsd += costUsd;

  if (meta.http_status !== 200) {
    console.error(`[err]  HTTP ${meta.http_status} for ${plate.sceneId}:`, JSON.stringify(env).slice(0, 500));
    process.exit(1);
  }

  const parts = env.result?.candidates?.[0]?.content?.parts || [];
  const imgPart = parts.find((p) => p.inlineData?.data);
  if (!imgPart) {
    console.error(`[err]  No image returned for ${plate.sceneId}:`, JSON.stringify(env.result).slice(0, 500));
    process.exit(1);
  }

  const buf = Buffer.from(imgPart.inlineData.data, "base64");
  const mime = imgPart.inlineData.mimeType || "image/jpeg";
  if (mime.includes("png")) {
    const tmpPng = outPath + ".tmp.png";
    fs.writeFileSync(tmpPng, buf);
    execFileSync("python3", [
      "-c",
      `from PIL import Image; im = Image.open(${JSON.stringify(tmpPng)}).convert("RGB"); im.save(${JSON.stringify(outPath)}, quality=94)`,
    ]);
    fs.rmSync(tmpPng, { force: true });
  } else {
    fs.writeFileSync(outPath, buf);
  }

  ledger.calls.push({
    ts: new Date().toISOString(),
    sceneId: plate.sceneId,
    callId: meta.call_id,
    costUsd: Number(costUsd.toFixed(6)),
    mime,
    bytes: fs.statSync(outPath).size,
    usage: env.result?.usageMetadata || null,
  });
  ledger.totalUsd = Number(ledger.calls.reduce((a, c) => a + c.costUsd, 0).toFixed(6));
  fs.writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + "\n");

  console.log(
    `[ok]   ${briefs.episodeId}/${plate.sceneId}.jpg (${Math.round(fs.statSync(outPath).size / 1024)} KB) · $${costUsd.toFixed(4)} · call ${meta.call_id}`
  );
}

console.log(`Done ${briefs.episodeId}: batch cost $${batchCostUsd.toFixed(4)} · cumulative episode cost $${ledger.totalUsd.toFixed(4)}`);
