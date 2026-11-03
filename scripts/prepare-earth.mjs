// Downsizes the 8K Earth source maps into web textures for the orbit scene.
// Sources (put them in art-source/earth, kept out of git):
//   8k_earth_daymap.jpg, 8k_earth_nightmap.jpg, 8k_earth_clouds.jpg  — solarsystemscope.com/textures (CC BY 4.0)
//   earth_normal_2048.jpg, earth_specular_2048.jpg                    — three.js examples/textures/planets
// Run: node scripts/prepare-earth.mjs [sourceDir]
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const src = process.argv[2] ?? "art-source/earth";
const out = "public/textures/earth";
mkdirSync(out, { recursive: true });

// desktop gets 4K, phones 2K
const jobs = [
  { file: "8k_earth_daymap.jpg", id: "day", sizes: [4096, 2048], q: 86 },
  { file: "8k_earth_nightmap.jpg", id: "night", sizes: [4096, 2048], q: 80 },
  { file: "8k_earth_clouds.jpg", id: "clouds", sizes: [4096, 2048], q: 64, grey: true },
  { file: "earth_normal_2048.jpg", id: "normal", sizes: [2048], q: 90 },
  { file: "earth_specular_2048.jpg", id: "ocean", sizes: [2048], q: 85, grey: true },
];

for (const j of jobs) {
  for (const w of j.sizes) {
    let img = sharp(join(src, j.file)).resize(w, w / 2, { kernel: "lanczos3" });
    if (j.grey) img = img.greyscale();
    const name = `${j.id}-${w / 1024}k.webp`;
    const info = await img.webp({ quality: j.q, effort: 6 }).toFile(join(out, name));
    console.log(name, `${(info.size / 1024).toFixed(0)} KB`);
  }
}
