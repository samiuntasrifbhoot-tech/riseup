import fs from 'node:fs';
import zlib from 'node:zlib';

// Minimal pure-Node PNG generator for PWA compliance without heavyweight native dependencies
function createPng(width, height, r, g, b, a = 255) {
  // Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData.writeUInt8(8, 8); // 8-bit depth
  ihdrData.writeUInt8(6, 9); // RGBA color type
  ihdrData.writeUInt8(0, 10); // compression
  ihdrData.writeUInt8(0, 11); // filter
  ihdrData.writeUInt8(0, 12); // interlace

  const ihdrChunk = createChunk('IHDR', ihdrData);

  // Raw image data with filter byte 0 at start of each scanline
  const rawScanline = Buffer.alloc(1 + width * 4);
  rawScanline[0] = 0; // Filter None
  
  // Create gradient / midnight navy with glowing center
  const scanlines = [];
  const cx = width / 2;
  const cy = height / 2;
  const radius = width * 0.45;

  for (let y = 0; y < height; y++) {
    const line = Buffer.alloc(1 + width * 4);
    line[0] = 0;
    for (let x = 0; x < width; x++) {
      const idx = 1 + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < radius * 0.3) {
        // Cyan glow center
        line[idx] = 0x00;     // R
        line[idx + 1] = 0xf2; // G
        line[idx + 2] = 0xfe; // B
        line[idx + 3] = 0xff; // A
      } else if (dist < radius) {
        // Deep midnight blue circle
        const t = (dist - radius * 0.3) / (radius * 0.7);
        line[idx] = Math.round(0x0e + t * (0x1e - 0x0e));
        line[idx + 1] = Math.round(0x24 + t * (0x3e - 0x24));
        line[idx + 2] = Math.round(0x4a + t * (0x6b - 0x4a));
        line[idx + 3] = 0xff;
      } else {
        // Background midnight navy
        line[idx] = 0x0a;
        line[idx + 1] = 0x0f;
        line[idx + 2] = 0x1d;
        line[idx + 3] = 0xff;
      }
    }
    scanlines.push(line);
  }

  const rawBuffer = Buffer.concat(scanlines);
  const compressed = zlib.deflateSync(rawBuffer);
  const idatChunk = createChunk('IDAT', compressed);

  // IEND chunk
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function crc32(buf) {
  let crc = -1;
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xff];
  }
  return (crc ^ -1) >>> 0;
}

const crcTable = new Int32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[i] = c;
}

function createChunk(type, data) {
  const len = data.length;
  const chunk = Buffer.alloc(4 + 4 + len + 4);
  chunk.writeUInt32BE(len, 0);
  chunk.write(type, 4, 4, 'ascii');
  data.copy(chunk, 8);
  const typeAndData = chunk.subarray(4, 8 + len);
  const crc = crc32(typeAndData);
  chunk.writeUInt32BE(crc, 8 + len);
  return chunk;
}

const publicDir = './public';
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

fs.writeFileSync(`${publicDir}/pwa-192x192.png`, createPng(192, 192));
fs.writeFileSync(`${publicDir}/pwa-512x512.png`, createPng(512, 512));
fs.writeFileSync(`${publicDir}/pwa-maskable-512x512.png`, createPng(512, 512));
fs.writeFileSync(`${publicDir}/apple-touch-icon.png`, createPng(180, 180));
fs.writeFileSync(`${publicDir}/favicon.ico`, createPng(32, 32));

console.log('Successfully generated compliant PWA icons in /public');
