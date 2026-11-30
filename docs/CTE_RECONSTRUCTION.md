# CTE reconstruction notes

Status: initial independent reconstruction, not yet validated pixel-for-pixel against the original CTE executable.

## Sources and roles

- **Console Texture Explorer (CTE)** is the texture viewer/importer/exporter. The supplied archive contains a PE32 Windows executable and a README describing PS2/PSP, indexed 4bpp/8bpp textures, swizzle/unswizzle, mipmap parameters, graphics offsets and separate palette offsets.
- **CTE Plugin** is a BT3-specific metadata generator. Its C++ source scans QRS headers and writes a CTE `.ini`. It does not decode or export pixels.
- The existing `web/src/qrs.js` remains the separate QRS Explorer-derived decoder. The new CTE compatibility transforms are intentionally in separate modules so the two algorithms are not conflated.

## Reconstructed CTE Plugin

Original source:
- https://github.com/MatrixDJ96/DBZBT3/blob/master/Libraries/CTECore/Sources/CTECore.cpp
- https://github.com/MatrixDJ96/DBZBT3/blob/master/Libraries/CTECore/Headers/CTECore.h
- https://github.com/MatrixDJ96/DBZBT3/blob/master/CTE-Plugin/Sources/Main.cpp

The scanner works on little-endian 32-bit words. Its 12-word pattern begins at header offset `+0x20`:

```text
word:   0  1  2  3  4      5       6   7  8  9  10  11
value:  0  0  Q  0  width  height  R   0  0  0  S   0
```

Q is accepted as any nonzero value by the source; R is 82 and S is 83. Width and height are multiplied by two. The payload offset is `header + 0x60`, corresponding to the original `tellg() + 12` calculation after the signature.

The original plugin pairs headers in order: first graphics, second palette, then repeats. It does not inspect the palette header's dimensions or prove the pairing. It emits these fields for every completed pair:

- `platform=PS2`
- `BPP=8`
- `mipmaps=-1`
- `palette_offset=<offset>`
- `swizzling=Enabled`

The reconstruction in `web/src/cte-plugin.js` preserves this pairing convention for compatibility, but adds bounds checks and exposes an unmatched final graphics header. It avoids the original source's out-of-bounds `qrs_matrix[12]` access.

## Reconstructed CTE texture transforms

Reference implementation used to cross-check the published mappings:
- https://github.com/bartlomiejduda/ReverseBox/blob/main/reversebox/image/swizzling/swizzle_ps2.py
- https://github.com/bartlomiejduda/ReverseBox/blob/main/reversebox/image/swizzling/swizzle_psp.py
- https://github.com/bartlomiejduda/ReverseBox/blob/main/reversebox/image/common.py

The project is GPL-3.0; the reference project is also GPL-3.0. `web/src/cte-texture.js` is a new JavaScript implementation and records the reference attribution in its header.

### PS2 8bpp

The transform uses the PS2 byte-address mapping with page/block/column selection. Unswizzle reads each linear pixel from its mapped swizzled byte; swizzle performs the inverse write. The implementation verifies that the requested dimensions form a complete in-range permutation before transforming data.

### PS2 4bpp — CTE Type-2

The CTE-specific 4bpp path is not the separate native PSMT4 Type-1 arrangement. It:
1. expands each packed byte into two 8-bit indices (low nibble first, then high nibble);
2. applies the PS2 8bpp mapping to that expanded index plane;
3. packs adjacent indices back into low/high nibbles.

This is why the CTE 4bpp path can be reconstructed from the same 8bpp address mapping.

### PSP 4bpp/8bpp

The PSP path uses 16-byte-aligned row strides and 16-by-8-byte swizzle blocks. Swizzled storage pads the image height to an 8-row boundary. Swizzling accepts compact row-major input; unswizzling returns rows with their aligned stride, so `cropPspRowPadding` removes the per-row padding before exporting a compact image.

## Current implementation and tests

- `web/src/cte-plugin.js`: QRS header scan, original alternating graphics/palette pairing and CTE INI generation.
- `web/src/cte-texture.js`: PS2 8bpp, PS2 CTE Type-2 4bpp, PSP 4bpp/8bpp transforms and PSP row-padding helpers.
- `web/test/cte.test.js`: synthetic QRS metadata tests and swizzle/unswizzle round-trip tests.

The tests establish internal round-trip consistency and expected offsets on synthetic data. They do **not** yet prove byte-for-byte equivalence with CTE's output.

## Still unresolved

1. **Palette interpretation:** CTE's exact PS2/PSP palette byte order, CLUT mode, alpha conversion and any palette permutation have not been proven from the packed executable or a trusted CTE export.
2. **Mipmaps:** the README documents a palette-after-graphics mode that accounts for mipmap levels, but the exact per-level sizing/alignment rule is not yet recovered.
3. **Partial PS2 dimensions:** the current transform rejects dimensions whose address mapping is not a complete in-range permutation. CTE may use padding or special handling for partial pages; this needs real fixtures.
4. **CTE import/export serialization:** the executable is PE32 and contains ASPack sections. The exact INI parser, image-format handling, palette writer and archive writeback routines have not yet been recovered.
5. **BT3 validation:** a real QRS-containing BT3 entry and a CTE-exported reference PNG/INI are still needed for pixel-for-pixel comparison and round-trip validation.

Do not replace the QRS Explorer decoder in `web/src/qrs.js` with these transforms automatically. The CTE and QRS Explorer paths must remain separately selectable until a real BT3 sample proves that they agree.
