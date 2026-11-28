import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { QRS } from '../src/qrs.js';
import { decodeIndexedPNG, encodeIndexedPNG } from '../src/indexed-png.js';


function crc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function pngChunk(type, data) {
  const name = Buffer.from(type, 'ascii');
  const body = Buffer.concat([name, Buffer.from(data)]);
  const header = Buffer.alloc(4);
  header.writeUInt32BE(data.length);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(body));
  return Buffer.concat([header, body, tail]);
}

// Simula un PNG indicizzato a 8 bit, come quelli basati su QImage::Format_Indexed8.
function makeIndexed8Png(width, height, indices, rgbaPalette) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 3;
  const plte = Buffer.alloc(rgbaPalette.length / 4 * 3);
  const alpha = Buffer.alloc(rgbaPalette.length / 4);
  for (let i = 0; i < alpha.length; i++) {
    plte[i * 3] = rgbaPalette[i * 4];
    plte[i * 3 + 1] = rgbaPalette[i * 4 + 1];
    plte[i * 3 + 2] = rgbaPalette[i * 4 + 2];
    alpha[i] = rgbaPalette[i * 4 + 3];
  }
  let alphaLength = alpha.length;
  while (alphaLength && alpha[alphaLength - 1] === 255) alphaLength--;
  const raw = Buffer.alloc(height * (width + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (width + 1)] = 0;
    Buffer.from(indices.subarray(y * width, (y + 1) * width)).copy(raw, y * (width + 1) + 1);
  }
  const chunks = [
    Buffer.from([137,80,78,71,13,10,26,10]),
    pngChunk('IHDR', ihdr),
    pngChunk('PLTE', plte)
  ];
  if (alphaLength) chunks.push(pngChunk('tRNS', alpha.subarray(0, alphaLength)));
  chunks.push(pngChunk('IDAT', deflateSync(raw)), pngChunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(chunks);
}

function sequence(length, modulus, multiplier, add) {
  const values = new Uint8Array(length);
  for (let i = 0; i < length; i++) values[i] = (i * multiplier + add) % modulus;
  return values;
}

test('QRS 4-bit encoder round-trips the exact palette indices', () => {
  const width = 32, height = 32;
  const input = sequence(width * height, 16, 7, 3);
  const packed = QRS.encodeQrs4Texture(input, width, height);
  const decoded = QRS.decodeQrs4Texture(packed, width, height);
  assert.deepEqual(decoded.indices, input);
  assert.equal(packed.length, width * height / 2);
});

test('QRS 8-bit encoder round-trips the exact palette indices', () => {
  const width = 64, height = 64;
  const input = sequence(width * height, 256, 37, 19);
  const packed = QRS.encodeQrs8Texture(input, width, height);
  const decoded = QRS.decodeQrs8Texture(packed, width, height);
  assert.deepEqual(decoded.indices, input);
  assert.equal(packed.length, width * height);
});

test('CSM1 palette permutation is an involution', () => {
  for (let i = 0; i < 256; i++)
    assert.equal(QRS.csm1PaletteIndex(QRS.csm1PaletteIndex(i)), i);
});

test('indexed PNG preserves indices and alpha palette', async () => {
  const width = 17, height = 9;
  const indices = sequence(width * height, 16, 5, 1);
  const palette = new Uint8Array(16 * 4);
  for (let i = 0; i < 16; i++) {
    palette[i * 4] = i * 11;
    palette[i * 4 + 1] = 255 - i * 9;
    palette[i * 4 + 2] = i * 3;
    palette[i * 4 + 3] = i === 0 ? 0 : (i === 15 ? 254 : 255);
  }
  const blob = await encodeIndexedPNG(width, height, indices, palette);
  const decoded = await decodeIndexedPNG(await blob.arrayBuffer(), width, height);
  assert.deepEqual(decoded.indices, indices);
  assert.deepEqual(decoded.palette, palette);
  assert.equal(decoded.bitDepth, 4);
});


test('KkTeam-style Indexed8 PNG imports without changing logical indices or palette', async () => {
  const width = 19, height = 7;
  const indices = sequence(width * height, 16, 11, 5);
  const palette = new Uint8Array(16 * 4);
  for (let i = 0; i < 16; i++) {
    palette[i * 4] = i * 13;
    palette[i * 4 + 1] = 255 - i * 7;
    palette[i * 4 + 2] = i * 5;
    palette[i * 4 + 3] = i === 0 ? 0 : 255;
  }
  const png = makeIndexed8Png(width, height, indices, palette);
  const decoded = await decodeIndexedPNG(png, width, height);
  assert.equal(decoded.bitDepth, 8);
  assert.deepEqual(decoded.indices, indices);
  assert.deepEqual(decoded.palette, palette);
});

test('indexed PNG rejects a mismatched requested size', async () => {
  const indices = new Uint8Array(16);
  const palette = new Uint8Array([0, 0, 0, 255]);
  const png = await encodeIndexedPNG(4, 4, indices, palette);
  await assert.rejects(
    decodeIndexedPNG(await png.arrayBuffer(), 8, 8),
    /dimensioni PNG non coincidono/i
  );
});
