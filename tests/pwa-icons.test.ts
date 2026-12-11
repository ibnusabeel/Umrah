/**
 * Favicon & PWA icon integrity tests.
 * Verifies manifest metadata, PNG IHDR dimensions, corner opacity contracts (opaque on iOS & maskable,
 * rounded transparent on standard icons), multi-frame ICO container, SVG favicon, and root layout links.
 */
import { existsSync, readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { join, resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/local", () => ({
  __esModule: true,
  default: () => ({ className: "font-mock", variable: "--font-mock" }),
}));

import manifest from "@/app/manifest";
import { metadata } from "@/app/layout";

const PUBLIC_DIR = resolve(process.cwd(), "public");
const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function readPngHeaderAndTopLeftAlpha(absPath: string): { width: number; height: number; topLeftAlpha: number } {
  const buf = readFileSync(absPath);
  expect(buf.subarray(0, 8).equals(PNG_SIG), `${absPath} PNG signature`).toBe(true);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);

  // Collect IDAT chunks to inspect pixel (0, 0) alpha (filter type 0 written by gen-icons.mjs).
  const idatParts: Buffer[] = [];
  let offset = 8;
  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString("ascii");
    if (type === "IDAT") {
      idatParts.push(buf.subarray(offset + 8, offset + 8 + len));
    }
    offset += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idatParts));
  // Byte 0 is scanline 0 filter byte (0), bytes 1..4 are RGBA of pixel (0, 0).
  const topLeftAlpha = raw[4];
  return { width, height, topLeftAlpha };
}

describe("PWA web app manifest & icon set", () => {
  it("declares standalone display, v3 Noor theme/background colours, and required any + maskable icons", () => {
    const data = manifest();
    expect(data.display).toBe("standalone");
    expect(data.background_color).toBe("#F6F1E4");
    expect(data.theme_color).toBe("#0F5B46");

    const icons = data.icons ?? [];
    expect(icons.length).toBeGreaterThanOrEqual(5);

    const anySizes = icons.filter((i) => i.purpose === "any").map((i) => i.sizes);
    const maskableSizes = icons.filter((i) => i.purpose === "maskable").map((i) => i.sizes);
    expect(anySizes).toEqual(expect.arrayContaining(["192x192", "384x384", "512x512"]));
    expect(maskableSizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));

    for (const icon of icons) {
      const file = join(PUBLIC_DIR, icon.src.replace(/^\//, ""));
      expect(existsSync(file), `${icon.src} exists`).toBe(true);
      const { width, height, topLeftAlpha } = readPngHeaderAndTopLeftAlpha(file);
      expect(`${width}x${height}`, `${icon.src} dimensions`).toBe(icon.sizes);
      if (icon.purpose === "maskable") {
        expect(topLeftAlpha, `${icon.src} must be full-bleed opaque`).toBe(255);
      } else {
        expect(topLeftAlpha, `${icon.src} must have transparent rounded corners`).toBe(0);
      }
    }
  });

  it("ships an opaque 180x180 apple-touch-icon so iOS never renders black corners", () => {
    const applePath = join(PUBLIC_DIR, "icons", "apple-touch-icon-180.png");
    expect(existsSync(applePath)).toBe(true);
    const { width, height, topLeftAlpha } = readPngHeaderAndTopLeftAlpha(applePath);
    expect(width).toBe(180);
    expect(height).toBe(180);
    expect(topLeftAlpha).toBe(255);
  });
});

describe("Favicons (ICO, SVG, PNG) and layout metadata", () => {
  it("ships valid 16x16 and 32x32 PNG favicons and a scalable SVG favicon", () => {
    const png16 = readPngHeaderAndTopLeftAlpha(join(PUBLIC_DIR, "icons", "favicon-16.png"));
    expect(png16.width).toBe(16);
    expect(png16.height).toBe(16);

    const png32 = readPngHeaderAndTopLeftAlpha(join(PUBLIC_DIR, "icons", "favicon-32.png"));
    expect(png32.width).toBe(32);
    expect(png32.height).toBe(32);

    const svgText = readFileSync(join(PUBLIC_DIR, "favicon.svg"), "utf8");
    expect(svgText).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(svgText).toContain('viewBox="0 0 64 64"');
  });

  it("ships a multi-resolution favicon.ico containing 16x16, 32x32, and 48x48 PNG frames", () => {
    const ico = readFileSync(join(PUBLIC_DIR, "favicon.ico"));
    expect(ico.readUInt16LE(0)).toBe(0); // reserved
    expect(ico.readUInt16LE(2)).toBe(1); // type = ICO
    const count = ico.readUInt16LE(4);
    expect(count).toBe(3);

    const sizes: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const entryOffset = 6 + i * 16;
      const w = ico[entryOffset];
      const h = ico[entryOffset + 1];
      expect(w).toBe(h);
      sizes.push(w);

      const byteLen = ico.readUInt32LE(entryOffset + 8);
      const dataOffset = ico.readUInt32LE(entryOffset + 12);
      const frame = ico.subarray(dataOffset, dataOffset + byteLen);
      expect(frame.subarray(0, 8).equals(PNG_SIG)).toBe(true);
      expect(frame.readUInt32BE(16)).toBe(w);
      expect(frame.readUInt32BE(20)).toBe(h);
    }
    expect(sizes).toEqual([16, 32, 48]);
  });

  it("wires favicon.ico, favicon.svg, PNG favicons, apple-touch-icon, and manifest in root layout metadata", () => {
    expect(metadata.manifest).toBe("/manifest.webmanifest");
    const icons = metadata.icons as {
      icon: Array<{ url: string }>;
      apple: Array<{ url: string }>;
    };
    const iconUrls = icons.icon.map((entry) => entry.url);
    expect(iconUrls).toEqual(
      expect.arrayContaining(["/favicon.ico", "/favicon.svg", "/icons/favicon-32.png", "/icons/favicon-16.png"]),
    );
    expect(icons.apple.map((entry) => entry.url)).toContain("/icons/apple-touch-icon-180.png");
  });
});
