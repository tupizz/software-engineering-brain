// Validates and renders all 6 HyperFrames animated concept explainers into
// web-optimized MP4 videos + poster PNGs under public/media/explainers/.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const HF_CLI = '/Users/tadeutupinamba/Library/Application Support/orca/agy-sessions/fb11f3410821b7859fb171a36dfa7e17/skills/hyperframes/scripts/plugin-cli.mjs';
const OUT_DIR = path.join(ROOT, 'public', 'media', 'explainers');
fs.mkdirSync(OUT_DIR, { recursive: true });

const ONLY = process.argv.slice(2);
const EXPLAINERS = (ONLY.length ? ONLY : [
  'deep-modules',
  'legacy-seams',
  'architecture-quanta',
  'ai-engineering-stack',
  'architecture-styles',
  'pragmatic-pipelines',
]);

for (const slug of EXPLAINERS) {
  const dir = path.join(ROOT, 'hyperframes', slug);
  const rawMp4 = path.join(dir, 'render-raw.mp4');
  const webMp4 = path.join(OUT_DIR, `${slug}.mp4`);
  const posterPng = path.join(OUT_DIR, `${slug}.png`);

  console.log(`\n=== HyperFrames: ${slug} ===`);
  const checkRaw = execFileSync(process.execPath, [HF_CLI, 'check', '--json'], {
    cwd: dir,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  const jsonStart = checkRaw.indexOf('{');
  const report = JSON.parse(checkRaw.slice(jsonStart));
  if (!report.ok || report.lint?.errorCount > 0) {
    throw new Error(`HyperFrames check failed for ${slug}: ${report.lint?.errorCount} errors`);
  }
  console.log(`  check OK (lint errors: ${report.lint?.errorCount ?? 0})`);

  execFileSync(process.execPath, [HF_CLI, 'render', '-o', rawMp4], {
    cwd: dir,
    stdio: 'inherit',
  });

  // Web-optimized 1280x720 H.264 with faststart + clean poster at 9.5s (fully landed final state)
  execFileSync('ffmpeg', [
    '-y', '-i', rawMp4,
    '-an', '-vf', 'scale=1280:-2',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '26',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    webMp4,
  ], { stdio: 'pipe' });

  execFileSync('ffmpeg', [
    '-y', '-ss', '9.5', '-i', webMp4,
    '-frames:v', '1', '-q:v', '2',
    posterPng,
  ], { stdio: 'pipe' });

  fs.rmSync(rawMp4, { force: true });
  const sizeKb = (fs.statSync(webMp4).size / 1024).toFixed(1);
  console.log(`  rendered -> ${path.relative(ROOT, webMp4)} (${sizeKb} KB) + poster PNG`);
}

console.log('\nAll 6 HyperFrames animated concept explainers rendered cleanly!');
