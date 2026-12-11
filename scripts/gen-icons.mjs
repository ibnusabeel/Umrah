#!/usr/bin/env node
/**
 * Favicon & PWA icon generator (v3 Noor Sanctuary edition).
 * Pure Node — zero external image dependencies, deterministic byte-identical output.
 *
 * Produces:
 *   public/favicon.svg                       — crisp scalable vector favicon
 *   public/favicon.ico                       — multi-size ICO (16x16, 32x32, 48x48 PNG frames)
 *   public/icons/favicon-16.png              — 16x16 PNG favicon
 *   public/icons/favicon-32.png              — 32x32 PNG favicon
 *   public/icons/apple-touch-icon-180.png    — 180x180 opaque iOS touch icon (no black corners)
 *   public/icons/icon-192.png                — 192x192 PWA "any" icon
 *   public/icons/icon-384.png                — 384x384 PWA "any" icon
 *   public/icons/icon-512.png                — 512x512 PWA "any" icon
 *   public/icons/icon-maskable-192.png       — 192x192 full-bleed maskable icon (80% safe zone)
 *   public/icons/icon-maskable-512.png       — 512x512 full-bleed maskable icon (80% safe zone)
 */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const PUBLIC_DIR = resolve(process.cwd(), "public");
const ICONS_DIR = join(PUBLIC_DIR, "icons");

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

// --- PNG & ICO encoders ----------------------------------------------------------------------

const crcTable = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

const crc32 = (buffer) => {
  let c = -1;
  for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};

const pngChunk = (type, data) => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
};

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit
  ihdr[9] = 6; // RGBA
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * stride] = 0; // filter: None
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Multi-resolution ICO container with embedded PNG frames (16, 32, 48). */
function encodeIco(frames) {
  const count = frames.length;
  const header = Buffer.alloc(6 + count * 16);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: 1 = ICO
  header.writeUInt16LE(count, 4);

  let offset = header.length;
  frames.forEach(({ size, png }, index) => {
    const base = 6 + index * 16;
    header[base] = size >= 256 ? 0 : size;
    header[base + 1] = size >= 256 ? 0 : size;
    header[base + 2] = 0; // palette
    header[base + 3] = 0; // reserved
    header.writeUInt16LE(1, base + 4); // color planes
    header.writeUInt16LE(32, base + 6); // bpp
    header.writeUInt32LE(png.length, base + 8);
    header.writeUInt32LE(offset, base + 12);
    offset += png.length;
  });

  return Buffer.concat([header, ...frames.map((f) => f.png)]);
}

// --- Signed Distance Fields (SDF) & Color Blending -------------------------------------------

function sdRoundedBox(px, py, cx, cy, halfW, halfH, r) {
  const qx = Math.abs(px - cx) - (halfW - r);
  const qy = Math.abs(py - cy) - (halfH - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function sdRotatedSquare(px, py, cx, cy, half, angleRad, r = 0.004) {
  const dx = px - cx;
  const dy = py - cy;
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;
  const qx = Math.abs(rx) - (half - r);
  const qy = Math.abs(ry) - (half - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

/**
 * Classic two-centre Islamic pointed mihrab arch:
 *   - Upper dome (`my <= springY`): intersection of two symmetric arcs meeting at apex `(0.5, 0.145)`
 *   - Lower pillars (`springY < my <= bottomY`): vertical sanctuary walls with gently rounded base
 */
function sdMihrabArch(mx, my) {
  const springY = 0.465;
  const bottomY = 0.815;
  const halfW = 0.285;
  const apexH = 0.32; // apex at 0.465 - 0.32 = 0.145
  const cOffset = (apexH * apexH - halfW * halfW) / (2 * halfW);
  const R = halfW + cOffset;

  if (my <= springY) {
    const dx = Math.abs(mx - 0.5) + cOffset;
    const dy = my - springY;
    return Math.hypot(dx, dy) - R;
  }

  // Lower half of a rounded box [0.5 - halfW .. 0.5 + halfW] x [springY .. bottomY]
  const r = 0.042;
  const cy = (springY + bottomY) / 2;
  const halfH = (bottomY - springY) / 2;
  // Above cy, clamp only horizontal distance so the seam at springY is C1-continuous.
  if (my < bottomY - r) {
    return Math.abs(mx - 0.5) - halfW;
  }
  return sdRoundedBox(mx, my, 0.5, cy, halfW, halfH, r);
}

/** Alpha-over compositing in linear-ish RGB [0..255]. */
function blendOver(dst, srcR, srcG, srcB, alpha) {
  const a = clamp(alpha, 0, 1);
  if (a <= 0) return;
  dst[0] = dst[0] * (1 - a) + srcR * a;
  dst[1] = dst[1] * (1 - a) + srcG * a;
  dst[2] = dst[2] * (1 - a) + srcB * a;
}

/**
 * Evaluates a single normalized sample (x, y) in [0, 1]^2 and writes premultiplied-free RGBA.
 */
function sampleIcon(x, y, size, { maskable = false, opaque = false } = {}) {
  const small = size <= 32;
  const pxScale = size;
  const aa = (dist) => clamp(0.5 - dist * pxScale, 0, 1);

  // 1. Tile mask & outer keyline
  let tileCov = 1;
  let tileDist = -1;
  if (!maskable && !opaque) {
    const halfTile = small ? 0.482 : 0.468;
    const tileRadius = small ? 0.215 : 0.21;
    tileDist = sdRoundedBox(x, y, 0.5, 0.5, halfTile, halfTile, tileRadius);
    tileCov = aa(tileDist);
    if (tileCov <= 0.001) return [0, 0, 0, 0];
  }

  // 2. Deep Noor Night sanctuary background gradient
  const radial = Math.hypot(x - 0.5, (y - 0.3) * 0.92);
  const glowT = 1 - smoothstep(0.0, 0.72, radial);
  const rgb = [
    lerp(5, 14, glowT),
    lerp(24, 58, glowT),
    lerp(18, 44, glowT),
  ];

  // Subtle warm lantern atmospheric wash near top centre
  const lanternGlow = 1 - smoothstep(0.0, 0.44, Math.hypot(x - 0.5, y - 0.26));
  blendOver(rgb, 240, 194, 104, lanternGlow * 0.08);

  // 3. Map into emblem space (keeps maskable safely inside W3C 80% safe circle r <= 0.40)
  const markScale = maskable ? 0.76 : opaque ? 0.87 : small ? 1.06 : 0.93;
  const mx = (x - 0.5) / markScale + 0.5;
  const my = (y - 0.5) / markScale + 0.5;
  const mPx = pxScale * markScale;
  const maa = (dist) => clamp(0.5 - dist * mPx, 0, 1);

  // 4. Illuminated Mihrab Arch window (omitted at 16px so tiny favicons stay bold and uncluttered)
  if (size >= 28) {
    const dArch = sdMihrabArch(mx, my);
    const archFill = maa(dArch);
    if (archFill > 0) {
      const archGrad = clamp(1 - (my - 0.14) / 0.7, 0, 1);
      const jr = lerp(11, 24, archGrad);
      const jg = lerp(54, 104, archGrad);
      const jb = lerp(41, 78, archGrad);
      blendOver(rgb, jr, jg, jb, archFill * 0.92);

      // Warm golden halo behind the Kaaba inside the arch
      const innerHalo = 1 - smoothstep(0.02, 0.3, Math.hypot(mx - 0.5, my - 0.44));
      blendOver(rgb, 244, 202, 116, archFill * innerHalo * 0.16);
    }

    // Fine gold mihrab arch stroke
    const archStrokeHalf = size <= 48 ? 0.011 : 0.0075;
    const archStroke = maa(Math.abs(dArch) - archStrokeHalf);
    const strokeLight = lerp(0.32, 0.62, clamp(1 - (my - 0.14) / 0.68, 0, 1));
    blendOver(rgb, 242, 200, 114, archStroke * strokeLight);
  } else {
    // At 16px: soft illuminated jade focal glow behind the Kaaba for crisp separation
    const miniGlow = 1 - smoothstep(0.04, 0.42, Math.hypot(mx - 0.5, my - 0.48));
    blendOver(rgb, 24, 108, 80, miniGlow * 0.82);
  }

  // 5. Noor Star / Lantern Jewel above the Kaaba
  const starY = small ? 0.235 : 0.255;
  if (size >= 32) {
    const starHalf = 0.033;
    const dStar = Math.min(
      sdRotatedSquare(mx, my, 0.5, starY, starHalf, 0, 0.005),
      sdRotatedSquare(mx, my, 0.5, starY, starHalf, Math.PI / 4, 0.005),
    );
    const starHalo = 1 - smoothstep(0.02, 0.11, Math.hypot(mx - 0.5, my - starY));
    blendOver(rgb, 247, 214, 132, starHalo * 0.24);
    const starCov = maa(dStar);
    blendOver(rgb, 249, 220, 142, starCov);
  } else {
    const dDot = Math.hypot(mx - 0.5, my - starY) - 0.052;
    blendOver(rgb, 250, 220, 138, maa(dDot));
  }

  // 6. Kaaba Sanctuary Structure
  const kaabaCY = small ? 0.565 : 0.555;
  const kaabaHalfW = small ? 0.215 : 0.185;
  const kaabaHalfH = small ? 0.21 : 0.195;
  const kaabaR = small ? 0.032 : 0.024;
  const dKaaba = sdRoundedBox(mx, my, 0.5, kaabaCY, kaabaHalfW, kaabaHalfH, kaabaR);

  // Subtle drop shadow beneath the Kaaba
  if (size >= 32) {
    const dShadow = sdRoundedBox(mx, my - 0.014, 0.5, kaabaCY, kaabaHalfW * 0.96, kaabaHalfH, kaabaR);
    blendOver(rgb, 3, 12, 9, maa(dShadow) * 0.42);
  }

  const kaabaCov = maa(dKaaba);
  if (kaabaCov > 0) {
    // Rich Kiswah obsidian-charcoal with subtle top-to-bottom sheen & subtle 3D side shading
    const vT = clamp((my - (kaabaCY - kaabaHalfH)) / (2 * kaabaHalfH), 0, 1);
    const sideShade = mx > 0.5 ? 0.88 : 1.04;
    const kr = lerp(18, 9, vT) * sideShade;
    const kg = lerp(31, 17, vT) * sideShade;
    const kb = lerp(26, 14, vT) * sideShade;
    blendOver(rgb, kr, kg, kb, kaabaCov);

    // Lamp-Gold Kiswah Belt (Hizam) across the upper third of the Kaaba
    const beltCY = kaabaCY - kaabaHalfH * 0.36;
    const beltHalfH = small ? 0.038 : 0.029;
    const dBelt = Math.max(dKaaba, Math.abs(my - beltCY) - beltHalfH);
    const beltCov = maa(dBelt);
    if (beltCov > 0) {
      const beltGrad = clamp((mx - (0.5 - kaabaHalfW)) / (2 * kaabaHalfW), 0, 1);
      const gr = lerp(248, 219, beltGrad);
      const gg = lerp(214, 166, beltGrad);
      const gb = lerp(126, 64, beltGrad);
      blendOver(rgb, gr, gg, gb, beltCov);

      // Delicate Kiswah calligraphy cartouche accents at >= 96px
      if (size >= 96) {
        for (const cx of [0.39, 0.5, 0.61]) {
          const dCartouche = sdRoundedBox(mx, my, cx, beltCY, 0.036, 0.012, 0.006);
          const dCartoucheRing = Math.abs(dCartouche) - 0.0028;
          blendOver(rgb, 138, 92, 20, maa(dCartoucheRing) * 0.45);
        }
      }
    }

    // Golden Door (Bab al-Kaaba) on the right side below the Hizam (at >= 48px)
    if (size >= 48) {
      const doorCX = 0.5 + kaabaHalfW * 0.42;
      const doorBottom = kaabaCY + kaabaHalfH - 0.022;
      const doorTop = beltCY + beltHalfH + 0.024;
      const doorCY = (doorTop + doorBottom) / 2;
      const doorHalfH = (doorBottom - doorTop) / 2;
      const dDoor = sdRoundedBox(mx, my, doorCX, doorCY, 0.028, doorHalfH, 0.008);
      const doorCov = maa(dDoor);
      if (doorCov > 0) {
        const dGrad = clamp((my - doorTop) / (doorBottom - doorTop), 0, 1);
        blendOver(
          rgb,
          lerp(246, 208, dGrad),
          lerp(208, 154, dGrad),
          lerp(118, 54, dGrad),
          doorCov,
        );
      }
    }

    // Warm ivory-gold marble base plinth (Shadharwan) along the bottom edge
    const plinthHalfH = small ? 0.012 : 0.0085;
    const plinthY = kaabaCY + kaabaHalfH - plinthHalfH;
    const dPlinth = Math.max(dKaaba, Math.abs(my - plinthY) - plinthHalfH);
    blendOver(rgb, 236, 212, 158, maa(dPlinth) * 0.65);
  }

  // Crisp warm gold architectural outline around the Kaaba so its silhouette is razor-sharp
  const kaabaRimHalf = small ? 0.013 : 0.006;
  const kaabaRim = maa(Math.abs(dKaaba) - kaabaRimHalf);
  blendOver(rgb, 236, 196, 112, kaabaRim * (small ? 0.72 : 0.56));

  // 7. Outer warm-gold keyline on rounded-square icons (ensures contrast on dark browser tab bars)
  if (!maskable && !opaque) {
    const rimHalf = small ? 0.022 : 0.008;
    const rimDist = Math.abs(tileDist + rimHalf) - rimHalf;
    const rimCov = aa(rimDist);
    const rimLight = lerp(0.62, 0.34, clamp(y, 0, 1));
    blendOver(rgb, 238, 198, 112, rimCov * rimLight);
  }

  return [
    Math.round(clamp(rgb[0], 0, 255)),
    Math.round(clamp(rgb[1], 0, 255)),
    Math.round(clamp(rgb[2], 0, 255)),
    Math.round(tileCov * 255),
  ];
}

/**
 * Renders an icon with 2x2 rotated-grid supersampling for silky curves and crisp small sizes.
 */
function renderIcon(size, options = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  // 2x2 RGSS sub-pixel offsets
  const offsets = [
    [0.125, 0.375],
    [0.625, 0.125],
    [0.375, 0.875],
    [0.875, 0.625],
  ];

  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let rAcc = 0;
      let gAcc = 0;
      let bAcc = 0;
      let aAcc = 0;

      for (const [ox, oy] of offsets) {
        const x = (px + ox) / size;
        const y = (py + oy) / size;
        const [r, g, b, a] = sampleIcon(x, y, size, options);
        const w = a / 255;
        rAcc += r * w;
        gAcc += g * w;
        bAcc += b * w;
        aAcc += a;
      }

      const aAvg = aAcc / offsets.length;
      const offset = (py * size + px) * 4;
      if (aAvg <= 0.5) {
        rgba[offset] = 0;
        rgba[offset + 1] = 0;
        rgba[offset + 2] = 0;
        rgba[offset + 3] = 0;
      } else {
        const wSum = aAcc / 255;
        rgba[offset] = Math.round(clamp(rAcc / wSum, 0, 255));
        rgba[offset + 1] = Math.round(clamp(gAcc / wSum, 0, 255));
        rgba[offset + 2] = Math.round(clamp(bAcc / wSum, 0, 255));
        rgba[offset + 3] = Math.round(clamp(aAvg, 0, 255));
      }
    }
  }

  return encodePng(size, size, rgba);
}

/** Vector SVG favicon matching the exact v3 Noor Sanctuary Kaaba & Mihrab geometry. */
function buildFaviconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
  <defs>
    <radialGradient id="bg" cx="50%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#104232"/>
      <stop offset="100%" stop-color="#061A13"/>
    </radialGradient>
    <linearGradient id="arch" x1="32" y1="10" x2="32" y2="52" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#18684E"/>
      <stop offset="100%" stop-color="#0B3628"/>
    </linearGradient>
    <linearGradient id="kaaba" x1="20" y1="23" x2="44" y2="49" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#13211C"/>
      <stop offset="100%" stop-color="#08100D"/>
    </linearGradient>
    <linearGradient id="gold" x1="20" y1="28" x2="44" y2="33" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#F8D87E"/>
      <stop offset="100%" stop-color="#D9A33A"/>
    </linearGradient>
  </defs>
  <!-- Sanctuary tile with warm gold keyline for both light & dark browser tab bars -->
  <rect x="2" y="2" width="60" height="60" rx="14" fill="url(#bg)" stroke="#EBC46E" stroke-opacity="0.52" stroke-width="1.5"/>
  <!-- Illuminated Mihrab Arch -->
  <path d="M32 10.5C23.2 16.4 15 22.8 15 30.2V49.5C15 51.2 16.3 52.5 18 52.5H46C47.7 52.5 49 51.2 49 49.5V30.2C49 22.8 40.8 16.4 32 10.5Z" fill="url(#arch)" stroke="#F0C872" stroke-opacity="0.46" stroke-width="1.1"/>
  <!-- 8-pointed Noor Star -->
  <g fill="#F9DC8E">
    <rect x="29.8" y="15.3" width="4.4" height="4.4" rx="0.7"/>
    <rect x="29.8" y="15.3" width="4.4" height="4.4" rx="0.7" transform="rotate(45 32 17.5)"/>
  </g>
  <!-- Kaaba Cube -->
  <rect x="20.5" y="23.5" width="23" height="24.5" rx="2" fill="url(#kaaba)" stroke="#ECC470" stroke-opacity="0.62" stroke-width="1.1"/>
  <!-- Gold Kiswah Belt (Hizam) -->
  <rect x="21" y="28.8" width="22" height="3.8" fill="url(#gold)"/>
  <!-- Golden Door (Bab al-Kaaba) -->
  <rect x="34.8" y="35.2" width="3.8" height="9.8" rx="0.8" fill="url(#gold)"/>
  <!-- Marble Base Plinth -->
  <rect x="21" y="46.4" width="22" height="1.1" fill="#ECD49E" fill-opacity="0.68"/>
</svg>
`;
}

mkdirSync(ICONS_DIR, { recursive: true });

const png16 = renderIcon(16);
const png32 = renderIcon(32);
const png48 = renderIcon(48);

const iconOutputs = [
  ["favicon-16.png", png16],
  ["favicon-32.png", png32],
  ["apple-touch-icon-180.png", renderIcon(180, { opaque: true })],
  ["icon-192.png", renderIcon(192)],
  ["icon-384.png", renderIcon(384)],
  ["icon-512.png", renderIcon(512)],
  ["icon-maskable-192.png", renderIcon(192, { maskable: true })],
  ["icon-maskable-512.png", renderIcon(512, { maskable: true })],
];

for (const [name, buffer] of iconOutputs) {
  writeFileSync(join(ICONS_DIR, name), buffer);
}

const icoBuffer = encodeIco([
  { size: 16, png: png16 },
  { size: 32, png: png32 },
  { size: 48, png: png48 },
]);
writeFileSync(join(PUBLIC_DIR, "favicon.ico"), icoBuffer);
writeFileSync(join(PUBLIC_DIR, "favicon.svg"), buildFaviconSvg(), "utf8");

console.log(
  `[icons] wrote ${iconOutputs.length} PNG icons to public/icons/ + public/favicon.ico + public/favicon.svg`,
);
