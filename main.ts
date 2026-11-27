import { readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// A meme sprint entry: the whole work is the 1024x1024 PNG rendered from design.html.
// This driver copies that PNG into the harness output directory, after checking the
// gate constraints (whole PNG, <= 1 MiB, 1024 by 1024) and reading it back byte for byte.
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_BYTES = 1048576;

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "entry.png");
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const dest = join(outDir, "entry.png");

const bytes = readFileSync(source);

// Gate checks: fail loudly rather than ship an invalid image.
if (bytes.length < 24) throw new Error("entry.png too small to be a PNG");
if (!bytes.subarray(0, 8).equals(PNG_MAGIC)) throw new Error("entry.png is not a PNG");
const width = bytes.readUInt32BE(16);
const height = bytes.readUInt32BE(20);
if (width !== 1024 || height !== 1024) {
  throw new Error(`entry.png must be 1024x1024, got ${width}x${height}`);
}
if (bytes.length > MAX_BYTES) {
  throw new Error(`entry.png ${bytes.length} bytes exceeds 1 MiB`);
}

mkdirSync(outDir, { recursive: true });
writeFileSync(dest, bytes);

// Read-back: the written file must be byte-identical to the source we validated.
const written = readFileSync(dest);
if (!written.equals(bytes)) throw new Error("read-back of entry.png differs from source");
if (statSync(dest).size !== bytes.length) throw new Error("written size mismatch");

console.log(`wrote valid ${width}x${height} PNG to ${dest} (${bytes.length} bytes)`);
