/*
 * Reimplementation of MatrixDJ96/DBZBT3 CTE-Plugin metadata generation.
 * Original reference: https://github.com/MatrixDJ96/DBZBT3/tree/master/CTE-Plugin
 * The original plugin emits CTE .ini metadata; it does not decode pixels.
 */

function asBytes(input) {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  throw new TypeError('Il file deve essere un buffer binario.');
}

function readU32LE(data, offset) {
  if (offset < 0 || offset + 4 > data.length) throw new RangeError('Lettura DWORD fuori dal file.');
  return (data[offset] | (data[offset + 1] << 8) | (data[offset + 2] << 16) | (data[offset + 3] << 24)) >>> 0;
}

/**
 * Find the QRS headers used by the original CTE plugin.
 * The signature starts at header+0x20 and contains:
 * [0,0,nonzero,0,width,height,82,0,0,0,83,0].
 * Pixel/palette payload begins at header+0x60.
 */
export function scanCteQrsHeaders(input, options = {}) {
  const data = asBytes(input);
  const alignment = options.alignment === 1 ? 1 : 4;
  const maxDimension = options.maxDimension == null ? 0xFFFFFFFF : Number(options.maxDimension);
  if (!Number.isSafeInteger(maxDimension) || maxDimension <= 0) throw new RangeError('maxDimension non valido.');
  const headers = [];
  for (let headerOffset = 0; headerOffset + 0x60 <= data.length; headerOffset += alignment) {
    const p = headerOffset + 0x20;
    if (readU32LE(data, p) !== 0 || readU32LE(data, p + 4) !== 0) continue;
    const q = readU32LE(data, p + 8);
    if (q === 0 || readU32LE(data, p + 12) !== 0) continue;
    const rawWidth = readU32LE(data, p + 16);
    const rawHeight = readU32LE(data, p + 20);
    if (readU32LE(data, p + 24) !== 82) continue;
    if (readU32LE(data, p + 28) !== 0 || readU32LE(data, p + 32) !== 0 || readU32LE(data, p + 36) !== 0) continue;
    if (readU32LE(data, p + 40) !== 83 || readU32LE(data, p + 44) !== 0) continue;
    const width = (rawWidth * 2) >>> 0;
    const height = (rawHeight * 2) >>> 0;
    const validDimensions = width > 0 && height > 0 && width <= maxDimension && height <= maxDimension;
    if (options.requireValidDimensions && !validDimensions) continue;
    headers.push(Object.freeze({
      headerOffset,
      payloadOffset: headerOffset + 0x60,
      rawWidth,
      rawHeight,
      width,
      height,
      qMarker: q,
      validDimensions
    }));
  }
  return Object.freeze(headers);
}

/**
 * Reproduce the original plugin's alternating pairing:
 * header 0 = graphics, header 1 = palette, then repeat.
 * Unmatched final graphics headers are not emitted, as in CTECore::Convert.
 */
export function buildCtePluginTextures(input, options = {}) {
  const headers = scanCteQrsHeaders(input, options);
  const textures = [];
  let graphicsHeader = null;
  for (const header of headers) {
    if (graphicsHeader === null) {
      graphicsHeader = header;
    } else {
      textures.push(Object.freeze({
        width: graphicsHeader.width,
        height: graphicsHeader.height,
        gfxOffset: graphicsHeader.payloadOffset,
        paletteOffset: header.payloadOffset,
        graphicsHeaderOffset: graphicsHeader.headerOffset,
        paletteHeaderOffset: header.headerOffset,
        graphicsDimensionsValid: graphicsHeader.validDimensions
      }));
      graphicsHeader = null;
    }
  }
  return Object.freeze({ headers, textures, unmatchedGraphicsHeader: graphicsHeader });
}

/** Generate the .ini text written by the original CTE Plugin. */
export function generateCtePluginIni(input, options = {}) {
  const parsed = buildCtePluginTextures(input, options);
  const lines = ['[items_count]', 'count=' + parsed.textures.length];
  parsed.textures.forEach((texture, index) => {
    lines.push(
      '[item_' + index + ']',
      'name=texture_' + (index + 1),
      'platform=PS2',
      'offset=' + texture.gfxOffset,
      'width=' + texture.width,
      'height=' + texture.height,
      'BPP=8',
      'mipmaps=-1',
      'palette_offset=' + texture.paletteOffset,
      'swizzling=Enabled'
    );
  });
  return Object.freeze({ ...parsed, ini: lines.join('\r\n') + '\r\n' });
}
