// Crops the supplied reference screenshots into clean art plates and derives
// dark-silhouette foreground layers (luma-keyed inside feathered regions) for parallax.
// Run: node scripts/prepare-art.mjs [--preview <dir>]
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const out = "public/art";
mkdirSync(out, { recursive: true });
const previewIdx = process.argv.indexOf("--preview");
const previewDir = previewIdx > -1 ? process.argv[previewIdx + 1] : null;

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// crop boxes remove the white margins and the baked-in captions
const plates = [
  {
    id: "day1",
    src: "art-source/Screenshot 2026-10-31 182624.png",
    crop: { left: 18, top: 88, width: 1220, height: 539 },
    // cliff edge, left rocks + figure
    region: (x, y) =>
      Math.max(
        smooth(0.1, 0.05, x),
        smooth(0.36, 0.28, x) * smooth(0.5, 0.58, y),
      ),
    luma: [0.26, 0.13],
  },
  {
    id: "day2",
    src: "art-source/Screenshot 2026-10-31 182617.png",
    crop: { left: 14, top: 48, width: 1240, height: 696 },
    // palms left + right, foliage along the bottom
    region: (x, y) =>
      Math.max(
        smooth(0.36, 0.2, x) * smooth(0.0, 0.0, y + 1),
        smooth(0.8, 0.88, x),
        smooth(0.8, 0.86, y) * smooth(0.6, 0.45, x),
      ),
    luma: [0.12, 0.04],
  },
  {
    id: "day3",
    src: "art-source/Screenshot 2026-10-31 182636.png",
    crop: { left: 8, top: 52, width: 1236, height: 528 },
    // palm top-left, dock + posts + lantern bottom-left
    region: (x, y) =>
      Math.max(
        smooth(0.2, 0.1, x) * smooth(0.5, 0.35, y),
        smooth(0.34, 0.24, x) * smooth(0.58, 0.66, y),
      ),
    luma: [0.19, 0.08],
  },
];

for (const p of plates) {
  const base = sharp(p.src).extract(p.crop);
  await base.clone().webp({ quality: 88, effort: 5 }).toFile(join(out, `${p.id}.webp`));

  const { data, info } = await base
    .clone()
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const fg = Buffer.from(data);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const l =
        (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
      const a = p.region(x / w, y / h) * smooth(p.luma[0], p.luma[1], l);
      fg[i + 3] = Math.round(a * 255);
    }
  }
  const fgImg = sharp(fg, { raw: { width: w, height: h, channels: 4 } });
  await fgImg.clone().webp({ quality: 85, alphaQuality: 90, effort: 5 }).toFile(join(out, `${p.id}-fg.webp`));
  if (previewDir) {
    mkdirSync(previewDir, { recursive: true });
    await fgImg
      .clone()
      .flatten({ background: "#00ff66" })
      .png()
      .toFile(join(previewDir, `${p.id}-fg-preview.png`));
  }
  console.log(p.id, w, "x", h);
}
