import test from 'node:test';
import assert from 'node:assert/strict';
import {
  transformPs2_8bpp, transformPs2_4bppCte,
  getPspStorageInfo, swizzlePsp, unswizzlePsp,
  cropPspRowPadding, padPspRows
} from '../src/cte-texture.js';
import {
  scanCteQrsHeaders, buildCtePluginTextures, generateCtePluginIni
} from '../src/cte-plugin.js';

function seq(n, mod, mul = 37, add = 11) {
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = (i * mul + add) % mod;
  return out;
}

function makeHeader(bytes, offset, rawWidth, rawHeight, q = 81) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  view.setUint32(offset + 0x28, q, true);
  view.setUint32(offset + 0x30, rawWidth, true);
  view.setUint32(offset + 0x34, rawHeight, true);
  view.setUint32(offset + 0x38, 82, true);
  view.setUint32(offset + 0x48, 83, true);
}

test('CTE PS2 8bpp swizzle/unswizzle round-trips 64x64', () => {
  const input = seq(64 * 64, 256);
  const swizzled = transformPs2_8bpp(input, 64, 64, 'swizzle');
  const restored = transformPs2_8bpp(swizzled, 64, 64, 'unswizzle');
  assert.deepEqual(restored, input);
});

test('CTE PS2 4bpp Type-2 swizzle/unswizzle round-trips packed indices', () => {
  const indices = seq(64 * 32, 16, 7, 3);
  const packed = new Uint8Array(indices.length / 2);
  for (let i = 0; i < indices.length; i += 2) packed[i / 2] = indices[i] | (indices[i + 1] << 4);
  const swizzled = transformPs2_4bppCte(packed, 64, 32, 'swizzle');
  const restored = transformPs2_4bppCte(swizzled, 64, 32, 'unswizzle');
  assert.deepEqual(restored, packed);
});

test('CTE PS2 rejects dimensions that do not form a complete swizzle permutation', () => {
  assert.throws(() => transformPs2_8bpp(new Uint8Array(19 * 7), 19, 7), /Geometria PS2/);
});

test('PSP 8bpp padded rows round-trip', () => {
  const info = getPspStorageInfo(19, 9, 8);
  const compact = seq(19 * 9, 256, 13, 9);
  const padded = padPspRows(compact, 19, 9, 8);
  const swizzled = swizzlePsp(padded, 19, 9, 8);
  const linear = unswizzlePsp(swizzled, 19, 9, 8);
  assert.deepEqual(cropPspRowPadding(linear, 19, 9, 8), compact);
  assert.equal(info.strideBytes, 32);
  assert.equal(info.paddedHeight, 16);
});

test('PSP 4bpp padded rows round-trip', () => {
  const compact = seq((18 * 9) / 2, 256, 17, 5);
  const padded = padPspRows(compact, 18, 9, 4);
  const swizzled = swizzlePsp(padded, 18, 9, 4);
  const linear = unswizzlePsp(swizzled, 18, 9, 4);
  assert.deepEqual(cropPspRowPadding(linear, 18, 9, 4), compact);
});

test('CTE Plugin scanner finds QRS headers and computes payload offsets', () => {
  const file = new Uint8Array(0x300);
  makeHeader(file, 0x00, 32, 16);
  makeHeader(file, 0x100, 8, 2);
  const headers = scanCteQrsHeaders(file);
  assert.equal(headers.length, 2);
  assert.deepEqual(headers.map(x => x.payloadOffset), [0x60, 0x160]);
  assert.equal(headers[0].width, 64);
  assert.equal(headers[0].height, 32);
});

test('CTE Plugin pairs graphics/palette headers and emits original INI fields', () => {
  const file = new Uint8Array(0x300);
  makeHeader(file, 0x00, 32, 16);
  makeHeader(file, 0x100, 8, 2);
  const parsed = buildCtePluginTextures(file);
  assert.equal(parsed.textures.length, 1);
  assert.equal(parsed.textures[0].gfxOffset, 0x60);
  assert.equal(parsed.textures[0].paletteOffset, 0x160);
  const result = generateCtePluginIni(file);
  assert.match(result.ini, /platform=PS2/);
  assert.match(result.ini, /BPP=8/);
  assert.match(result.ini, /mipmaps=-1/);
  assert.match(result.ini, /swizzling=Enabled/);
});
