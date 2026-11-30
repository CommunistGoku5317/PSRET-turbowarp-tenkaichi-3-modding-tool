/*
 * CTE-compatible indexed texture transforms.
 *
 * The PS2 8-bit address mapping and CTE's 4-bit Type-2 path were independently
 * reimplemented from the published algorithm documented in ReverseBox:
 * https://github.com/bartlomiejduda/ReverseBox
 * ReverseBox is GPL-3.0; this project is also GPL-3.0. This file is a new
 * implementation, not a copy of that project's Python source.
 *
 * PSP block layout follows the documented 16-byte row-stride / 16x8-byte
 * block arrangement. All functions preserve palette indices, not RGBA.
 */

function bytes(input, label = 'buffer') {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  throw new TypeError(label + ' deve essere un Uint8Array o un buffer binario.');
}

function dimension(value, label) {
  value = Number(value);
  if (!Number.isSafeInteger(value) || value <= 0) throw new RangeError(label + ' deve essere un intero positivo.');
  return value;
}

function ps2Swizzle8Address(x, y, width) {
  const blockLocation = (y & ~0x0F) * width + (x & ~0x0F) * 2;
  const swapSelector = (((y + 2) >> 2) & 1) * 4;
  const posY = ((((y & ~3) >> 1) + (y & 1)) & 7);
  const columnLocation = posY * width * 2 + (((x + swapSelector) & 7) * 4);
  const byteNumber = ((y >> 1) & 1) + ((x >> 2) & 2);
  return blockLocation + columnLocation + byteNumber;
}

function validatePs2SwizzleGeometry(width, height) {
  const count = width * height;
  if (!Number.isSafeInteger(count)) throw new RangeError('Dimensioni PS2 troppo grandi.');
  const seen = new Uint8Array(count);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const address = ps2Swizzle8Address(x, y, width);
      if (address < 0 || address >= count || seen[address]) {
        throw new RangeError('Geometria PS2 non compatibile con la mappa CTE 8-bit: ' + width + '×' + height + '.');
      }
      seen[address] = 1;
    }
  }
  return count;
}

/**
 * PS2 8bpp swizzle/unswizzle.
 * mode='unswizzle': swizzled bytes -> row-major indices.
 * mode='swizzle': row-major indices -> swizzled bytes.
 */
export function transformPs2_8bpp(input, width, height, mode = 'unswizzle') {
  const src = bytes(input);
  width = dimension(width, 'width');
  height = dimension(height, 'height');
  if (mode !== 'swizzle' && mode !== 'unswizzle') throw new TypeError('mode deve essere swizzle o unswizzle.');
  const count = validatePs2SwizzleGeometry(width, height);
  if (src.length < count) throw new RangeError('Payload PS2 8bpp troncato.');
  const out = new Uint8Array(count);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const linear = y * width + x;
      const swizzled = ps2Swizzle8Address(x, y, width);
      if (mode === 'unswizzle') out[linear] = src[swizzled];
      else out[swizzled] = src[linear];
    }
  }
  return out;
}

function unpack4bpp(input, pixelCount) {
  const src = bytes(input);
  const required = Math.ceil(pixelCount / 2);
  if (src.length < required) throw new RangeError('Payload PS2 4bpp troncato.');
  const out = new Uint8Array(pixelCount);
  for (let i = 0; i < pixelCount; i++) {
    const value = src[i >>> 1];
    out[i] = (i & 1) ? (value >>> 4) : (value & 0x0F);
  }
  return out;
}

function pack4bpp(indices) {
  const out = new Uint8Array(Math.ceil(indices.length / 2));
  for (let i = 0; i < indices.length; i++) {
    const value = Number(indices[i]);
    if (!Number.isInteger(value) || value < 0 || value > 15) throw new RangeError('Indice palette 4bpp fuori intervallo.');
    if (i & 1) out[i >>> 1] |= value << 4;
    else out[i >>> 1] = value;
  }
  return out;
}

/**
 * PS2 4bpp CTE Type-2 path: unpack nibbles, apply the 8bpp mapping,
 * then repack. This is deliberately not the separate native PS2 PSMT4
 * Type-1 swizzle used by some games.
 */
export function transformPs2_4bppCte(input, width, height, mode = 'unswizzle') {
  width = dimension(width, 'width');
  height = dimension(height, 'height');
  const count = width * height;
  if (!Number.isSafeInteger(count)) throw new RangeError('Dimensioni PS2 4bpp troppo grandi.');
  const unpacked = unpack4bpp(input, count);
  const transformed = transformPs2_8bpp(unpacked, width, height, mode);
  return pack4bpp(transformed);
}

export function getPspStorageInfo(width, height, bpp) {
  width = dimension(width, 'width');
  height = dimension(height, 'height');
  if (bpp !== 4 && bpp !== 8) throw new RangeError('PSP CTE supporta qui solo 4bpp e 8bpp.');
  const rowBits = width * bpp;
  if (rowBits % 8 !== 0) throw new RangeError('La larghezza PSP deve produrre un numero intero di byte per riga.');
  const rowBytes = rowBits / 8;
  const strideBytes = (rowBytes + 15) & ~15;
  const paddedHeight = (height + 7) & ~7;
  return Object.freeze({ width, height, bpp, rowBytes, strideBytes, paddedHeight, storageBytes: strideBytes * paddedHeight });
}

/** PSP 16x8-byte block unswizzle. Returns rows with their 16-byte-aligned stride. */
export function unswizzlePsp(input, width, height, bpp) {
  const src = bytes(input);
  const info = getPspStorageInfo(width, height, bpp);
  if (src.length < info.storageBytes) throw new RangeError('Payload PSP swizzled troncato: servono ' + info.storageBytes + ' byte.');
  const out = new Uint8Array(info.strideBytes * info.height);
  const blocksPerRow = info.strideBytes >>> 4;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.strideBytes; x++) {
      const blockX = x >>> 4;
      const blockY = y >>> 3;
      const blockAddress = (blockX + blockY * blocksPerRow) * 128;
      const localPosition = (x & 15) + ((y & 7) << 4);
      out[y * info.strideBytes + x] = src[blockAddress + localPosition];
    }
  }
  return out;
}

/** PSP 16x8-byte block swizzle. Input rows must include 16-byte row padding. */
export function swizzlePsp(input, width, height, bpp) {
  const src = bytes(input);
  const info = getPspStorageInfo(width, height, bpp);
  if (src.length < info.strideBytes * info.height) throw new RangeError('Payload PSP lineare troncato.');
  const out = new Uint8Array(info.storageBytes);
  const blocksPerRow = info.strideBytes >>> 4;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.strideBytes; x++) {
      const blockX = x >>> 4;
      const blockY = y >>> 3;
      const blockAddress = (blockX + blockY * blocksPerRow) * 128;
      const localPosition = (x & 15) + ((y & 7) << 4);
      out[blockAddress + localPosition] = src[y * info.strideBytes + x];
    }
  }
  return out;
}

/** Remove per-row PSP storage padding from a linearized PSP image. */
export function cropPspRowPadding(input, width, height, bpp) {
  const src = bytes(input);
  const info = getPspStorageInfo(width, height, bpp);
  const out = new Uint8Array(info.rowBytes * info.height);
  if (src.length < info.strideBytes * info.height) throw new RangeError('Buffer PSP lineare troncato.');
  for (let y = 0; y < info.height; y++) {
    out.set(src.subarray(y * info.strideBytes, y * info.strideBytes + info.rowBytes), y * info.rowBytes);
  }
  return out;
}

/** Add PSP's 16-byte row padding to a compact linear image. */
export function padPspRows(input, width, height, bpp) {
  const src = bytes(input);
  const info = getPspStorageInfo(width, height, bpp);
  if (src.length < info.rowBytes * info.height) throw new RangeError('Immagine PSP lineare troncata.');
  const out = new Uint8Array(info.strideBytes * info.height);
  for (let y = 0; y < info.height; y++) {
    out.set(src.subarray(y * info.rowBytes, y * info.rowBytes + info.rowBytes), y * info.strideBytes);
  }
  return out;
}
