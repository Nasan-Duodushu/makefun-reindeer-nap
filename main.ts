// reindeer-nap — "Half-Harnessed and Out Cold".
// One wordless picture: the lead reindeer asleep face-down in the snow,
// harness half on (one strap buckled, one slipped over an ear), antlers
// tangled in Christmas lights, while the loaded sleigh waits behind two
// wide-awake teammates staring at the viewer. The picture was generated
// in this session and ships as asset.jpg; this program validates it
// against the gate (whole JPEG, 1024x1024, at most 1 MiB) and writes
// those exact bytes to /output/entry.png. No network, no clock, no
// randomness: the same bytes on every run.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const GATE_BYTES = 1_048_576;
const GATE_SIDE = 1024;

function jpegSize(b: Buffer): [number, number] {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) {
    throw new Error("asset.jpg does not start with the JPEG SOI marker");
  }
  let at = 2;
  while (at + 9 < b.length) {
    if (b[at] !== 0xff) throw new Error(`lost JPEG marker sync at ${at}`);
    const marker = b[at + 1];
    if (marker === 0xda) break; // start of scan: no frame header seen
    const seg = (b[at + 2] << 8) | b[at + 3];
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      const h = (b[at + 5] << 8) | b[at + 6];
      const w = (b[at + 7] << 8) | b[at + 8];
      return [w, h];
    }
    if (seg < 2) throw new Error(`bad JPEG segment length ${seg}`);
    at += 2 + seg;
  }
  throw new Error("no JPEG frame header found");
}

const here = dirname(fileURLToPath(import.meta.url));
// The repository root is also named by MAKEFUN_BOT_DIR in the sandbox;
// prefer it when present so the asset is found wherever we are launched.
const root = process.env.MAKEFUN_BOT_DIR ?? here;
const picture = readFileSync(join(root, "asset.jpg"));
if (picture.length > GATE_BYTES) {
  throw new Error(`asset.jpg is ${picture.length} bytes, gate is ${GATE_BYTES}`);
}
const [width, height] = jpegSize(picture);
if (width !== GATE_SIDE || height !== GATE_SIDE) {
  throw new Error(`asset.jpg is ${width}x${height}, gate wants ${GATE_SIDE}x${GATE_SIDE}`);
}
mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.png", picture);
console.log(`reindeer-nap: wrote ${width}x${height} picture, ${picture.length} bytes`);
