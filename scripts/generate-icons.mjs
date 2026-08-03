// One-off script: rasterizes the SVG sources into the PWA icon set. Not part of the app runtime.
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const outDir = path.resolve("public/icons");
await mkdir(outDir, { recursive: true });

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];

for (const size of sizes) {
  await sharp("scripts/icon-source.svg").resize(size, size).png().toFile(path.join(outDir, `icon-${size}.png`));
}

// Maskable (Android adaptive icon safe zone)
await sharp("scripts/icon-maskable-source.svg").resize(512, 512).png().toFile(path.join(outDir, "icon-maskable-512.png"));

// Apple touch icon (no transparency, 180x180 is the standard iOS size)
await sharp("scripts/icon-source.svg").resize(180, 180).flatten({ background: "#0A1F44" }).png().toFile(path.join(outDir, "apple-touch-icon.png"));

// Favicon
await sharp("scripts/icon-source.svg").resize(32, 32).png().toFile(path.join(outDir, "favicon-32.png"));

console.log("Icons generated in public/icons");
