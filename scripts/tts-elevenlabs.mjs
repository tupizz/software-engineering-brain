#!/usr/bin/env node
/**
 * Generate per-scene ElevenLabs v4 narration audio + exact word-level timestamps
 * from a HyperFrames episode STORYBOARD.json.
 *
 * Reads ELEVENLABS_API_KEY exclusively from .env.local (never logs or echoes it).
 * Normalizes audio to -15 LUFS / -1.0 dBTP via ffmpeg loudnorm and probes exact durations.
 */

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const ENV_PATH = path.join(ROOT, ".env.local");

function loadApiKey() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY.trim();
  if (!fs.existsSync(ENV_PATH)) {
    throw new Error("Missing .env.local with ELEVENLABS_API_KEY");
  }
  const raw = fs.readFileSync(ENV_PATH, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key === "ELEVENLABS_API_KEY" && val) return val;
  }
  throw new Error("ELEVENLABS_API_KEY not found in .env.local");
}

function charsToWords(alignment) {
  if (!alignment || !Array.isArray(alignment.characters)) return [];
  const { characters, character_start_times_seconds: starts, character_end_times_seconds: ends } = alignment;
  const words = [];
  let buf = "";
  let wordStart = null;
  let wordEnd = null;

  for (let i = 0; i < characters.length; i++) {
    const ch = characters[i];
    const s = starts[i];
    const e = ends[i];
    if (/\s/.test(ch)) {
      if (buf.length > 0) {
        words.push({ text: buf, start: Number(wordStart.toFixed(3)), end: Number(wordEnd.toFixed(3)) });
        buf = "";
        wordStart = null;
        wordEnd = null;
      }
    } else {
      if (wordStart === null) wordStart = s;
      wordEnd = e;
      buf += ch;
    }
  }
  if (buf.length > 0) {
    words.push({ text: buf, start: Number(wordStart.toFixed(3)), end: Number(wordEnd.toFixed(3)) });
  }
  return words;
}

function probeDuration(filePath) {
  const out = execFileSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filePath],
    { encoding: "utf8" }
  ).trim();
  return Number(parseFloat(out).toFixed(3));
}

function normalizeAudio(inPath, outPath) {
  // Single-pass EBU R128 loudness normalization to -15 LUFS, true peak -1.0 dBTP, 44.1kHz stereo/mono mp3
  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i", inPath,
      "-af", "loudnorm=I=-15:TP=-1.0:LRA=11",
      "-ar", "44100",
      "-b:a", "192k",
      outPath,
    ],
    { stdio: "pipe" }
  );
}

async function generateScene(apiKey, voice, scene, audioDir, force = false) {
  const finalMp3 = path.join(audioDir, `${scene.id}.mp3`);
  const rawMp3 = path.join(audioDir, `${scene.id}.raw.mp3`);
  const tsJson = path.join(audioDir, `${scene.id}.timestamps.json`);

  if (!force && fs.existsSync(finalMp3) && fs.existsSync(tsJson)) {
    const cached = JSON.parse(fs.readFileSync(tsJson, "utf8"));
    console.log(`[skip] ${scene.id}: cached (${cached.durationSec}s, ${cached.words.length} words)`);
    return cached;
  }

  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voice.voiceId}/with-timestamps?output_format=mp3_44100_128`;
  const body = {
    text: scene.narration,
    model_id: voice.modelId || "eleven_v4",
    language_code: "pt",
    voice_settings: voice.voiceSettings || {
      stability: 0.55,
      similarity_boost: 0.78,
      style: 0.25,
      use_speaker_boost: true,
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ElevenLabs HTTP ${res.status} on ${scene.id}: ${errText.slice(0, 400)}`);
  }

  const data = await res.json();
  if (!data.audio_base64) {
    throw new Error(`Missing audio_base64 in ElevenLabs response for ${scene.id}`);
  }

  fs.writeFileSync(rawMp3, Buffer.from(data.audio_base64, "base64"));
  normalizeAudio(rawMp3, finalMp3);
  fs.unlinkSync(rawMp3);

  const durationSec = probeDuration(finalMp3);
  const words = charsToWords(data.normalized_alignment || data.alignment);

  const payload = {
    sceneId: scene.id,
    title: scene.title,
    charCount: scene.narration.length,
    durationSec,
    padAfterSec: scene.padAfterSec ?? 0.65,
    slotDurationSec: Number((durationSec + (scene.padAfterSec ?? 0.65)).toFixed(3)),
    words,
  };
  fs.writeFileSync(tsJson, JSON.stringify(payload, null, 2));
  console.log(`[ok]   ${scene.id}: ${durationSec}s (${words.length} words, ${scene.narration.length} chars)`);
  return payload;
}

async function main() {
  const episodeDirArg = process.argv[2] || "hyperframes/sahp-ch01-drawing";
  const force = process.argv.includes("--force");
  const episodeDir = path.isAbsolute(episodeDirArg) ? episodeDirArg : path.join(ROOT, episodeDirArg);
  const sbPath = path.join(episodeDir, "STORYBOARD.json");
  if (!fs.existsSync(sbPath)) {
    throw new Error(`STORYBOARD.json not found at ${sbPath}`);
  }
  const storyboard = JSON.parse(fs.readFileSync(sbPath, "utf8"));
  const audioDir = path.join(episodeDir, "assets", "audio");
  fs.mkdirSync(audioDir, { recursive: true });

  const apiKey = loadApiKey();
  const manifest = {
    episodeId: storyboard.episodeId,
    voiceModel: storyboard.voice.modelId,
    voiceName: storyboard.voice.voiceName,
    generatedAt: new Date().toISOString(),
    totalChars: 0,
    totalDurationSec: 0,
    scenes: [],
  };

  let cursor = 0;
  for (const scene of storyboard.scenes) {
    const info = await generateScene(apiKey, storyboard.voice, scene, audioDir, force);
    const startSec = Number(cursor.toFixed(3));
    const endSec = Number((cursor + info.slotDurationSec).toFixed(3));
    manifest.scenes.push({
      id: scene.id,
      title: scene.title,
      audioSrc: `assets/audio/${scene.id}.mp3`,
      startSec,
      audioDurationSec: info.durationSec,
      slotDurationSec: info.slotDurationSec,
      endSec,
      charCount: info.charCount,
      wordCount: info.words.length,
    });
    manifest.totalChars += info.charCount;
    cursor = endSec;
  }

  manifest.totalDurationSec = Number(cursor.toFixed(3));
  const manifestPath = path.join(audioDir, "timeline-manifest.json");
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`\nDone! Total: ${manifest.totalChars} chars · ${manifest.totalDurationSec}s (${(manifest.totalDurationSec / 60).toFixed(2)} min)`);
  console.log(`Manifest: ${manifestPath}`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
