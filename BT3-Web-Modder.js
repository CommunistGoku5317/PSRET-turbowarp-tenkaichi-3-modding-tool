// BT3 Web Modder 0.3.1 — TurboWarp, embedded C/WASM core
// Supporto BPE BT3: decompressione e ricompressione dei PAK interni.
/*
 * NOTA STORICA — commento interno, non mostrato nell'interfaccia.
 * BT3 Web Modder nasce dall'evoluzione del prototipo chiamato PSRET AFS/PAK.
 * Da quel progetto conserva il nucleo di esplorazione degli archivi AFS/PAK,
 * l'analisi delle texture QRS e gli strumenti di esportazione/sostituzione PNG.
 * Il decoder è stato poi aggiornato con le correzioni di GS page-stride.
 * Il vecchio nome è mantenuto qui soltanto per documentare la provenienza;
 * nome, identificativo e testi visibili dell'estensione sono ora BT3 Web Modder.
 * Aggiornamento 2026-12-03: core C/WASM 0.4.0 incorporato in Base64; il parser JS resta fallback.
 */

(function (Scratch) {
  'use strict';
  if (!Scratch.extensions.unsandboxed) throw new Error('BT3 Web Modder richiede Unsandboxed.');
  const ALIGN = 2048;
  const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
  // BT3 C core 0.4.0 (GPL-3.0), compiled to freestanding WebAssembly and embedded.
  // Source: CommunistGoku5317/PSRET-turbowarp-tenkaichi-3-modding-tool, branch wasm-core-prototype.
  const BT3_WASM_CORE_BASE64 =
    'AGFzbQEAAAABOAhgA39/fwF/YAR/f39/AX9gBX9/f39/AX9gAn9/AX9gAX8Bf2AJf39/f39/f39/AX9gAAF/YAAAAxQTAAEAAQACAwQAAQACBQQAAAYHBAUHAQGAAoCAAQYJAX8BQcCNwAALB9gCEQZtZW1vcnkCABBidDNfcGFrX3ZhbGlkYXRlAAASYnQzX3Bha19lbnRyeV9pbmZvAAEQYnQzX2Fmc192YWxpZGF0ZQACEmJ0M19hZnNfZW50cnlfaW5mbwADEGJ0M19hZmxfdmFsaWRhdGUABBJidDNfYWZsX2VudHJ5X25hbWUABRJidDNfY29udGFpbmVyX2tpbmQABhJidDNfc3RhdHVzX21lc3NhZ2UABxRidDNfdGV4ZmlsZV92YWxpZGF0ZQAIFmJ0M190ZXhmaWxlX2VudHJ5X2luZm8ACRJidDNfbW9kZWxfdmlmX3NjYW4AChRidDNfbW9kZWxfdmlmX3JlYmFzZQAMFmJ0M190ZXhfc3RhdHVzX21lc3NhZ2UADRJidDNfd2FzbV9oZWFwX2Jhc2UAEA5idDNfd2FzbV9yZXNldAARDmJ0M193YXNtX2FsbG9jABIKxR4TxQEBBn8CQCAADQBBAQ8LAkAgAUEITw0AQQIPCwJAIAAoAAAiA0G/+0JqQcD7Qk8NAEEEDwsCQCADQQJ0QQhqIgQgAU0NAEEFDwtBBiEFAkAgACgABCIGIAFLDQAgBiAESQ0AAkAgBkEPcUUNAEEIDwsgAEEIaiEAIAMhBwNAIAAoAAAiCCABSw0BAkAgCCAGTw0AQQcPCyAAQQRqIQAgCCEGIAdBf2oiBw0AC0EAIQUgAkUNACACIAQ2AgQgAiADNgIACyAFC/sBAQZ/QQEhBAJAIABFDQAgA0UNAAJAIAFBCE8NAEECDwsCQCAAKAAAIgVBv/tCakHA+0JPDQBBBA8LAkAgBUECdEEIaiIGIAFNDQBBBQ8LQQYhBCAAKAAEIgcgAUsNACAHIAZJDQACQCAHQQ9xRQ0AQQgPCyAAQQRqIQggAEEIaiEAIAUhCQNAIAAoAAAiBiABSw0BAkAgBiAHTw0AQQcPCyAAQQRqIQAgBiEHIAlBf2oiCQ0ACwJAIAUgAksNAEEJDwsgCCACQQJ0aiIAQQRqKAAAIQEgACgAACEAIANBAToACCADIAA2AgAgAyABIABrNgIEQQAhBAsgBAt3AQJ/AkAgAA0AQQEPCwJAIAFBCE8NAEECDwtBBCEDAkAgAEGAiICAAEEEEI+AgIAARQ0AQQoPCwJAIAAoAAQiAEHAhD1LDQACQCAAQQN0QQhqIgQgAU0NAEEFDwtBACEDIAJFDQAgAiAENgIEIAIgADYCAAsgAwuuAQECf0EBIQQCQCAARQ0AIANFDQACQCABQQhPDQBBAg8LQQQhBAJAIABBgIiAgABBBBCPgICAAEUNAEEKDwsgACgABCIFQcCEPUsNAAJAIAVBA3RBCGogAU0NAEEFDwsCQCAFIAJLDQBBCQ8LIAAgAkEDdGoiBEEIaigAACEAIAMgBEEMaigAACIENgIEIAMgADYCACADIAEgAE8gBCABIABrTXE6AAhBACEECyAEC3UBAn8CQCAADQBBAQ8LAkAgAUEQTw0AQQIPC0EEIQMCQCAAQYWIgIAAQQQQj4CAgABFDQBBCg8LAkAgACgADCIAQcCEPUsNAEEFIQMgAEEFdEEQciIEIAFLDQBBACEDIAJFDQAgAiAENgIEIAIgADYCAAsgAwvDAwECf0EBIQUCQCADRQ0AIARFDQAgA0EAOgAAIABFDQACQCABQRBPDQBBAg8LQQQhBQJAIABBhYiAgABBBBCPgICAAEUNAEEKDwsgACgADCIGQcCEPUsNAEEFIQUgBkEFdEEQciABSw0AAkAgBiACSw0AQQkPCyAAIAJBBXRqIgZBEGohAkEAIQACQAJAAkACQAJAA0ACQCAGIABqIgVBEGotAAANACAAIQEMBAsCQCAFQRFqLQAARQ0AIAVBEmotAABFDQIgBUETai0AAEUNA0EgIQEgAEEEaiIAQSBHDQEMBQsLIABBAWohAQwCCyAAQQJqIQEMAQsgAEEDaiEBCyABDQBBACEFQQAhAQwBC0EAIQUCQANAIAIgBWotAABBd2oiAEEXSw0BQQEgAHRBk4CABHFFDQEgASAFQQFqIgVHDQALIAEhBQwBCyABIAVNDQAgAkF/aiEGA0AgBiABai0AAEF3aiIAQRdLDQFBASAAdEGTgIAEcUUNASABQX9qIgEgBUsNAAsgBSEBCwJAIAEgBWsiAEEBaiAETQ0AQQsPCyADIAIgBWogABCOgICAABpBACEFIAMgAGpBADoAAAsgBQuAAgEFf0EAIQICQCAARQ0AAkAgAUEISQ0AAkAgAEGAiICAAEEEEI+AgIAADQAgACgABCICQcCEPUsNACACQQN0QQhqIAFLDQBBAQ8LAkAgACgAACIDQb/7QmpBwPtCSQ0AIANBAnRBCGoiAiABSw0AIAAoAAQiBCABSw0AIAQgAkkNACAEQQ9xDQAgAEEIaiEFA0AgBSgAACIGIAFLDQEgBiAESQ0BIAVBBGohBUECIQIgBiEEIANBf2oiAw0ADAMLCyABQRBJDQAgAEGFiICAAEEEEI+AgIAADQAgACgADCICQcCEPUsNACACQQV0QRByIAFLDQBBAw8LQQAhAgsgAgspAQF/QfmIgIAAIQECQCAAQQtLDQAgAEECdEHkjICAAGooAgAhAQsgAQuKAQICfwJ+AkAgAA0AQQEPCwJAIAFBEE8NAEECDwsCQCAAKAAAIgNB//8DTQ0AQQMPC0EEIQQCQCAAKAAEIgBBgICAgHxqQYSAgIB8SQ0AIACtQgKGIgUgA0EGdK18IgYgAa1WDQAgBkL/////D1YNAEEAIQQgAkUNACACIAU+AgQgAiADNgIACyAEC68EAwN/A34Cf0EBIQQCQCAARQ0AIANFDQACQCABQRBPDQBBAg8LAkAgACgAACIFQf//A00NAEEDDwtBBCEEIAAoAAQiBkGAgICAfGpBhICAgHxJDQAgBq1CAoYiByAFQQZ0rXwiCCABrSIJVg0AIAhC/////w9WDQACQCAFIAJLDQBBBQ8LIAAgB6dqIAJBBnRqIgAoADQhASAAKAAwIQQgACgADCECIAAoAAghBSAAKAAEIQYgACgAACEKIANCADcCOCADQgA3AjAgA0IANwIoIANCADcCICADQgA3AhggA0IANwIQIANCADcCAAJAAkAgCg0AQQAhCwwBC0EBIQsgBUEASA0AIApBgICAgHxqQYSAgIB8SQ0AIAkgCq1CAoYiCFQNACAJIAh9IAWtVA0AIAMgCD4CAEEDIQsLAkACQCAGDQAgCyEKDAELIAtBBHIhCiACQQBIDQAgBkGAgICAfGpBhICAgHxJDQAgCSAGrUIChiIIVA0AIAkgCH0gAq1UDQAgAyAIPgIEIAtBDHIhCgsgAyACNgIMIAMgBTYCCCADIAAoABA2AhAgAyAAKAAUNgIUIAMgACgAGDYCGCADIAAoABw2AhwgAyAAKAAgNgIgIAAoACQhACADIAo2AjwgAyAEQRR2QT9xNgI4IANBASABQQJ0QQxxIARBHnZydDYCNCADQQEgBEEadkEPcXQ2AjAgAyABNgIsIAMgBDYCKCADIAA2AiRBACEECyAEC3EBAX8jgICAgABBEGsiAySAgICAAAJAAkAgAg0AQQEhAQwBCyAAIAEgA0EMaiADQQhqIANBBGoQi4CAgAAiAQ0AIAIgAygCDDYCACACIAMoAgg2AgQgAiADKAIENgIIQQAhAQsgA0EQaiSAgICAACABC+sDARF/AkAgAA0AQQEPC0ECIQUCQCABQQRJDQAgAUEDcQ0AIABBJGohBiAAQSBqIQcgAEEcaiEIIABBGGohCSAAQRRqIQogAEEQaiELIABBDGohDCAAQQhqIQ0gAUECdiEOQQAhAUEAIQ9B//8AIRBB//8AIRECQANAAkACQCAAIAFBAnQiEmooAAAiBUGAgJbgBkYNACAFQYCAgIAHRg0DIAFBAWohAQwBC0EEIQUgAUEKaiITIA5PDQMgACABQQFqIgFBAnRqKAAAQYCAgIAHRg0DIA0gEmooAABBgICAgAdGDQMgDCASaigAAEGAgICAB0YNAyALIBJqKAAAQYCAgIAHRg0DIAogEmooAAAiFEGAgICAB0YNAyAJIBJqKAAAIhVBgICAgAdGDQMgCCASaigAAEGAgICAB0YNAyAHIBJqKAAAQYCAgIAHRg0DIAYgEmooAABBgICAgAdGDQMgACATQQJ0aigAAEGAgICAB0YNAyAUQf//AHEiEiAQIBIgEEkbIRAgFUEFdkH//wBxIhIgESASIBFJGyERIA9BAWohDwsgASAORw0AC0EEDwsCQCACRQ0AIAIgDzYCAAsCQCADRQ0AIAMgEEEAIA8bNgIAC0EAIQUgBEUNACAEIBFBACAPGzYCAAsgBQvNBAELfyOAgICAAEEQayIJJICAgIAAAkACQCAADQBBASEKDAELAkAgCA0AQQEhCgwBCyAAIAEgCUEMaiAJQQhqIAlBBGoQi4CAgAAiCg0AAkAgAyACciAEciAFckH//wBNDQBBASEKDAELAkAgCSgCCCAGIAZBf0YbIgtB//8ATQ0AQQEhCgwBC0EBIQogCSgCBCAHIAdBf0YbIgxB//8ASw0AAkAgAUEESQ0AIAFBAnYhCiAFQQV0IQ0gAyAMa0EFdCEOA0ACQAJAIAAoAAAiAUGAgJbgBkYNACABQYCAgIAHRw0BDAMLIABBJGoiASgAACEFIAEgBDoAACAAQStqIABBKGoiAygAACIGQRh2OgAAIABBG2ogAEEYaiIPKAAAIgdBGHY6AAAgAEEXaiAAQRRqIhAoAAAiAUEYdjoAACAAQRZqIAFBEHY6AAAgAEEpaiAGIA1qIhFBCHY6AAAgAEEZaiAHIA5qIhJBCHY6AAAgECABIAtrIAJqIhM6AAAgAyARQeD/H3EgBkGfgGBxciIQOgAAIABBJ2ogBUGAgH9xIARyIgZBGHY6AAAgAEEmaiAGQRB2OgAAIABBJWogBkEIdjoAACAPIBJB4P8fcSAHQZ+AYHFyIgY6AAAgAEEqaiAQQRB2OgAAIABBGmogBkEQdjoAACAAQRVqIBNBgP4AcSABQYCAA3FyQQh2OgAACyAAQQRqIQAgCkF/aiIKDQALCyAIIAw2AgggCCALNgIEIAggCSgCDDYCAEEAIQoLIAlBEGokgICAgAAgCgspAQF/QeKIgIAAIQECQCAAQQZLDQAgAEECdEGUjYCAAGooAgAhAQsgAQu4AQEEfwJAIAJFDQAgAkEDcSEDQQAhBAJAIAJBBEkNACACQXxxIQVBACEEA0AgACAEaiICIAEgBGoiBi0AADoAACACQQFqIAZBAWotAAA6AAAgAkECaiAGQQJqLQAAOgAAIAJBA2ogBkEDai0AADoAACAFIARBBGoiBEcNAAsLIANFDQAgASAEaiECIAAgBGohBANAIAQgAi0AADoAACACQQFqIQIgBEEBaiEEIANBf2oiAw0ACwsgAAtPAQN/QQAhAwJAIAJFDQACQANAIAAtAAAiBCABLQAAIgVHDQEgAEEBaiEAIAFBAWohASACQX9qIgJFDQIMAAsLQX9BASAEIAVJGyEDCyADCwgAQcCNwIAACxEAQQBBwI3AgAA2ArCNgIAACzYBAX9BAEEAKAKwjYCAACIBQcCNwIAAIAEbQQ9qQXBxIgEgAEEBIABBAUsbajYCsI2AgAAgAQsLuAUBAEGACAuwBUFGUwAAQUZMAABJbnZhbGlkIG9yIGV4Y2Vzc2l2ZSBlbnRyeSBjb3VudABJbnZhbGlkIGFyZ3VtZW50AEZpbGUgZXhjZWVkcyB0aGUgMzItYml0IG9mZnNldCBmb3JtYXQAVW5rbm93biB0ZXh0dXJlIHN0YXR1cwBVbmtub3duIEJUMyBDb3JlIHN0YXR1cwBUZXhGaWxlIGV4Y2VlZHMgMzItYml0IG9mZnNldHMARW50cnkgb2Zmc2V0IGlzIG91dHNpZGUgdGhlIGZpbGUgb3Igb3ZlcmxhcHMgdGhlIGhlYWRlcgBPdXRwdXQgbmFtZSBidWZmZXIgaXMgdG9vIHNtYWxsAEZpbGUgaXMgdG9vIHNtYWxsAFVucmVjb2duaXplZCBmaWxlIHNpZ25hdHVyZQBUZXhGaWxlIGVudHJ5IGNvdW50IGlzIG5vdCBwbGF1c2libGUAVGV4RmlsZSBlbnRyeSBpbmRleCBpcyBvdXQgb2YgcmFuZ2UARW50cnkgaW5kZXggaXMgb3V0IG9mIHJhbmdlAFRleEZpbGUgZW50cnkgdGFibGUgb3IgVklGIHN0cmVhbSBpcyB0cnVuY2F0ZWQvaW52YWxpZABFbnRyeSB0YWJsZSBpcyB0cnVuY2F0ZWQAQnVmZmVyIGlzIHRvbyBzbWFsbCBvciBub3Qgd29yZC1hbGlnbmVkAEZpcnN0IFBBSyBkYXRhIG9mZnNldCBpcyBub3QgMTYtYnl0ZSBhbGlnbmVkAFBBSyBvZmZzZXRzIGFyZSBub3QgbW9ub3RvbmljAE9LAAAAAF4GAAArBAAACAUAADwEAAAKBAAA0gUAALAEAABABgAAEwYAAH8FAAAaBQAA6AQAAF4GAAArBAAA6wUAADYFAACbBQAAWwUAAJEEAAAAkQMEbmFtZQAODWJ0M19jb3JlLndhc20B2QITABBidDNfcGFrX3ZhbGlkYXRlARJidDNfcGFrX2VudHJ5X2luZm8CEGJ0M19hZnNfdmFsaWRhdGUDEmJ0M19hZnNfZW50cnlfaW5mbwQQYnQzX2FmbF92YWxpZGF0ZQUSYnQzX2FmbF9lbnRyeV9uYW1lBhJidDNfY29udGFpbmVyX2tpbmQHEmJ0M19zdGF0dXNfbWVzc2FnZQgUYnQzX3RleGZpbGVfdmFsaWRhdGUJFmJ0M190ZXhmaWxlX2VudHJ5X2luZm8KEmJ0M19tb2RlbF92aWZfc2NhbgsIc2Nhbl92aWYMFGJ0M19tb2RlbF92aWZfcmViYXNlDRZidDNfdGV4X3N0YXR1c19tZXNzYWdlDgZtZW1jcHkPBm1lbWNtcBASYnQzX3dhc21faGVhcF9iYXNlEQ5idDNfd2FzbV9yZXNldBIOYnQzX3dhc21fYWxsb2MHEgEAD19fc3RhY2tfcG9pbnRlcgkKAQAHLnJvZGF0YQB/CXByb2R1Y2VycwEMcHJvY2Vzc2VkLWJ5AQVjbGFuZ18xNy4wLjAgKGh0dHBzOi8vZ2l0aHViLmNvbS9zd2lmdGxhbmcvbGx2bS1wcm9qZWN0LmdpdCAxMDk5OWI2ZDAzNGZlMzE4ZjNkNTZjODNiZGRiNjU3MjU5M2E4YmIwKQBJD3RhcmdldF9mZWF0dXJlcwQrCm11bHRpdmFsdWUrD211dGFibGUtZ2xvYmFscysPcmVmZXJlbmNlLXR5cGVzKwhzaWduLWV4dA==';
  // RAR/7Z import: libarchive.js 2.0.2 (MIT), loaded on demand from jsDelivr.

  // Decoder QRS ricostruito dal loader originale; nessuna dipendenza esterna.
/*
 * KkTeamQrsExplorer v1.1 - decoder QRS PAK 4/8-bit con palette, swizzle e multi-pass.
 * Ricostruzione statica diretta dal PE32 originale.
 *
 * Modulo di riferimento statico. I helper e gli indici sono trascritti
 * dalle routine x86; il wrapper completo dei loader resta separato.
 * Coordinate e dimensioni devono essere non negative; il loader standard
 * chiama queste routine con coordinate locali non negative.
 */
(function (root) {
  'use strict';
  const T4119A0 = Object.freeze([
    0,1,4,5,16,17,20,21,2,3,6,7,18,19,22,23,
    8,9,12,13,24,25,28,29,10,11,14,15,26,27,30,31,
    0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,
    0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1
  ]);
  // 0x4117A0 is 128 DWORD long: the second 64 entries are indexed by
  // ((y mod 16)/4 & 1) << 6. The previous 64-entry extraction was incomplete.
  const T4117A0 = Object.freeze([
    0,1,4,5,8,9,12,13,0,1,4,5,8,9,12,13,
    2,3,6,7,10,11,14,15,2,3,6,7,10,11,14,15,
    8,9,12,13,0,1,4,5,8,9,12,13,0,1,4,5,
    10,11,14,15,2,3,6,7,10,11,14,15,2,3,6,7,
    8,9,12,13,0,1,4,5,8,9,12,13,0,1,4,5,
    10,11,14,15,2,3,6,7,10,11,14,15,2,3,6,7,
    0,1,4,5,8,9,12,13,0,1,4,5,8,9,12,13,
    2,3,6,7,10,11,14,15,2,3,6,7,10,11,14,15
  ]);
  const T4116A0 = Object.freeze([
    0,0,0,0,0,0,0,0,2,2,2,2,2,2,2,2,
    0,0,0,0,0,0,0,0,2,2,2,2,2,2,2,2,
    1,1,1,1,1,1,1,1,3,3,3,3,3,3,3,3,
    1,1,1,1,1,1,1,1,3,3,3,3,3,3,3,3
  ]);

  function int(v, name) {
    v = Number(v);
    if (!Number.isSafeInteger(v) || v < 0) throw new RangeError(name + ' deve essere un intero >= 0.');
    return v;
  }

  // Replica dell'indirizzo [0x433040 + computed*4 + T4116A0[index]].
  function scratchByteOffset8(x, y, rowStride, base64) {
    x = int(x, 'x'); y = int(y, 'y');
    rowStride = int(rowStride, 'rowStride'); base64 = int(base64 || 0, 'base64');

    const x128 = x & 127;
    const y64 = y & 63;
    const y16 = y & 15;
    const q = y16 >>> 2;
    const tableAIndex = (x128 >>> 4) + ((y64 >>> 4) * 8);
    const tableBIndex = ((q & 1) << 6) + (x128 & 15) + ((y & 3) << 4);
    const tableCIndex = (x128 & 15) + ((y & 3) << 4);

    const wordIndex = (
      (((x >>> 7) + ((y >>> 6) * rowStride)) << 11) +
      (T4119A0[tableAIndex] << 6) +
      T4117A0[tableBIndex] +
      (q << 4) +
      (base64 << 6)
    );
    return (wordIndex << 2) + T4116A0[tableCIndex];
  }

  // Parametri equivalenti agli argomenti della routine x86:
  // base64, rowStride2, xStart, yStart, width, height, data.
  // rowStride2 viene diviso per 2 dal binario.
  function scatter8(data, options) {
    const o = options || {};
    const xStart = int(o.xStart || 0, 'xStart');
    const yStart = int(o.yStart || 0, 'yStart');
    const width = int(o.width, 'width');
    const height = int(o.height, 'height');
    const base64 = int(o.base64 || 0, 'base64');
    const rowStride2 = int(o.rowStride2 == null ? Math.max(2, Math.ceil(width / 128) * 2) : o.rowStride2, 'rowStride2');
    if ((rowStride2 & 1) !== 0) throw new RangeError('rowStride2 deve essere pari.');
    if (!data || data.length < width * height) throw new RangeError('Buffer sorgente troppo corto.');
    const rowStride = rowStride2 >>> 1;
    let max = -1;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const p = scratchByteOffset8(xStart + x, yStart + y, rowStride, base64);
      if (p > max) max = p;
    }
    const scratch = new Uint8Array(max + 1);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      scratch[scratchByteOffset8(xStart + x, yStart + y, rowStride, base64)] = data[y * width + x];
    }
    return scratch;
  }

  function gather8(scratch, options) {
    const o = options || {};
    const xStart = int(o.xStart || 0, 'xStart');
    const yStart = int(o.yStart || 0, 'yStart');
    const width = int(o.width, 'width');
    const height = int(o.height, 'height');
    const base64 = int(o.base64 || 0, 'base64');
    const rowStride2 = int(o.rowStride2 == null ? Math.max(2, Math.ceil(width / 128) * 2) : o.rowStride2, 'rowStride2');
    if ((rowStride2 & 1) !== 0) throw new RangeError('rowStride2 deve essere pari.');
    const rowStride = rowStride2 >>> 1;
    const out = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const p = scratchByteOffset8(xStart + x, yStart + y, rowStride, base64);
      if (p >= scratch.length) throw new RangeError('Scratch buffer troppo corto per il percorso inverso.');
      out[y * width + x] = scratch[p];
    }
    return out;
  }

  const T411020 = Object.freeze([
    0,0,0,0,0,0,0,0,2,2,2,2,2,2,2,2,
    4,4,4,4,4,4,4,4,6,6,6,6,6,6,6,6,
    0,0,0,0,0,0,0,0,2,2,2,2,2,2,2,2,
    4,4,4,4,4,4,4,4,6,6,6,6,6,6,6,6,
    1,1,1,1,1,1,1,1,3,3,3,3,3,3,3,3,
    5,5,5,5,5,5,5,5,7,7,7,7,7,7,7,7,
    1,1,1,1,1,1,1,1,3,3,3,3,3,3,3,3,
    5,5,5,5,5,5,5,5,7,7,7,7,7,7,7,7
  ]);
  const T411620 = Object.freeze([
    0,2,8,10,1,3,9,11,4,6,12,14,5,7,13,15,
    16,18,24,26,17,19,25,27,20,22,28,30,21,23,29,31
  ]);
  const T411220 = Object.freeze([
    0,1,4,5,8,9,12,13,0,1,4,5,8,9,12,13,
    0,1,4,5,8,9,12,13,0,1,4,5,8,9,12,13,
    2,3,6,7,10,11,14,15,2,3,6,7,10,11,14,15,
    2,3,6,7,10,11,14,15,2,3,6,7,10,11,14,15,
    8,9,12,13,0,1,4,5,8,9,12,13,0,1,4,5,
    8,9,12,13,0,1,4,5,8,9,12,13,0,1,4,5,
    10,11,14,15,2,3,6,7,10,11,14,15,2,3,6,7,
    10,11,14,15,2,3,6,7,10,11,14,15,2,3,6,7,
    8,9,12,13,0,1,4,5,8,9,12,13,0,1,4,5,
    8,9,12,13,0,1,4,5,8,9,12,13,0,1,4,5,
    10,11,14,15,2,3,6,7,10,11,14,15,2,3,6,7,
    10,11,14,15,2,3,6,7,10,11,14,15,2,3,6,7,
    0,1,4,5,8,9,12,13,0,1,4,5,8,9,12,13,
    0,1,4,5,8,9,12,13,0,1,4,5,8,9,12,13,
    2,3,6,7,10,11,14,15,2,3,6,7,10,11,14,15,
    2,3,6,7,10,11,14,15,2,3,6,7,10,11,14,15
  ]);

  function scratchNibbleAddress4(x, y, rowStride, base64) {
    x = int(x, 'x'); y = int(y, 'y');
    rowStride = int(rowStride, 'rowStride'); base64 = int(base64 || 0, 'base64');
    const x128 = x & 127;
    const y128 = y & 127;
    const q = (y128 & 15) >>> 2;
    const y4 = y & 3;
    const table0Index = (x128 & 31) + (y4 << 5);
    const table1Index = (x128 >>> 5) + ((y128 >>> 4) << 2);
    const table2Index = (x128 & 31) + (y4 << 5) + ((q & 1) << 7);
    const selector = T411020[table0Index];
    const wordIndex = (
      (((x >>> 7) + ((y >>> 7) * rowStride)) << 11) +
      (T411620[table1Index] << 6) +
      T411220[table2Index] +
      (q << 4) +
      (base64 << 6)
    );
    return { byteOffset: (wordIndex << 2) + (selector >>> 1), highNibble: (selector & 1) !== 0 };
  }

  function scatter4(sourceBytes, options) {
    const o = options || {};
    const xStart = int(o.xStart || 0, 'xStart');
    const yStart = int(o.yStart || 0, 'yStart');
    const width = int(o.width, 'width');
    const height = int(o.height, 'height');
    const base64 = int(o.base64 || 0, 'base64');
    const rowStride2 = int(o.rowStride2 == null ? Math.max(2, Math.ceil(width / 128) * 2) : o.rowStride2, 'rowStride2');
    if (rowStride2 & 1) throw new RangeError('rowStride2 deve essere pari.');
    const count = width * height;
    if (!Number.isSafeInteger(count)) throw new RangeError('Dimensioni 4-bit troppo grandi.');
    const requiredSourceBytes = Math.ceil(count / 2);
    if (!sourceBytes || sourceBytes.length < requiredSourceBytes)
      throw new RangeError('Buffer 4-bit Explorer troppo corto: servono ceil(width*height/2) byte packed.');
    const rowStride = rowStride2 >>> 1;
    let max = -1;
    for (let i = 0; i < count; i++) {
      const x = xStart + (i % width), y = yStart + Math.floor(i / width);
      const a = scratchNibbleAddress4(x, y, rowStride, base64);
      if (a.byteOffset > max) max = a.byteOffset;
    }
    const scratch = new Uint8Array(max + 1);
    for (let i = 0; i < count; i++) {
      const x = xStart + (i % width), y = yStart + Math.floor(i / width);
      const a = scratchNibbleAddress4(x, y, rowStride, base64);
      // 0x405B20: legge lo stesso byte sorgente per due pixel consecutivi.
      // Il primo pixel usa il nibble basso, il secondo quello alto; il
      // contatore di parita' si azzera a ogni chiamata helper, non a ogni riga.
      const sourceByte = sourceBytes[i >>> 1];
      const nibble = (i & 1) ? (sourceByte >>> 4) : (sourceByte & 15);
      const old = scratch[a.byteOffset];
      scratch[a.byteOffset] = a.highNibble ? ((old & 15) | (nibble << 4)) : ((old & 240) | nibble);
    }
    return scratch;
  }

  function unpackPaletteIndices4(packed) {
    if (!packed || typeof packed.length !== 'number') throw new TypeError('Buffer 4-bit packed non valido.');
    const out = new Uint8Array(packed.length * 2);
    for (let i = 0; i < packed.length; i++) {
      const b = Number(packed[i]) & 255;
      out[i * 2] = b & 15;
      out[i * 2 + 1] = b >>> 4;
    }
    return out;
  }

  function gather4(scratch, options) {
    const o = options || {};
    const xStart = int(o.xStart || 0, 'xStart');
    const yStart = int(o.yStart || 0, 'yStart');
    const width = int(o.width, 'width');
    const height = int(o.height, 'height');
    const base64 = int(o.base64 || 0, 'base64');
    const rowStride2 = int(o.rowStride2 == null ? Math.max(2, Math.ceil(width / 128) * 2) : o.rowStride2, 'rowStride2');
    if (rowStride2 & 1) throw new RangeError('rowStride2 deve essere pari.');
    const rowStride = rowStride2 >>> 1;
    const count = width * height;
    // Il percorso inverso restituisce un byte per pixel, alternando la
    // posizione del nibble nello scratch; non ricompone uno stream packed.
    const out = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      const x = xStart + (i % width), y = yStart + Math.floor(i / width);
      const a = scratchNibbleAddress4(x, y, rowStride, base64);
      if (a.byteOffset >= scratch.length) throw new RangeError('Scratch 4-bit troppo corto.');
      const b = scratch[a.byteOffset];
      const n = a.highNibble ? (b >>> 4) : (b & 15);
      out[i] = (i & 1) ? (n << 4) : n;
    }
    return out;
  }

  const T412120 = Object.freeze([
    0,1,4,5,16,17,20,21,2,3,6,7,18,19,22,23,
    8,9,12,13,24,25,28,29,10,11,14,15,26,27,30,31
  ]);
  const T4120E0 = Object.freeze([
    0,1,4,5,8,9,12,13,2,3,6,7,10,11,14,15
  ]);

  function scratchDwordIndex404780(x, y, rowStride, base64) {
    x = int(x, 'x'); y = int(y, 'y');
    rowStride = int(rowStride, 'rowStride'); base64 = int(base64 || 0, 'base64');
    const x64 = x & 63;
    const y32 = y & 31;
    const y8 = y & 7;
    const tableAIndex = (x64 >>> 3) + (y32 & 24);
    const tableBIndex = (x64 & 7) + ((y8 & 1) << 3);
    return (((((x >>> 6) + ((y >>> 5) * rowStride)) << 11) +
      (T412120[tableAIndex] << 6) + T4120E0[tableBIndex] +
      ((y8 >>> 1) << 4) + (base64 << 6)));
  }

  // Trascrizione del passaggio 0x404780: legge DWORD dal buffer 0x433040
  // e li scrive in ordine lineare nel buffer destinazione.
  function bytesToDwordsLE(bytes) {
    if (!bytes || typeof bytes.length !== 'number') throw new TypeError('Buffer byte non valido.');
    const count = Math.floor(bytes.length / 4);
    const out = new Uint32Array(count);
    for (let i = 0; i < count; i++) {
      const p = i * 4;
      out[i] = (bytes[p] | (bytes[p + 1] << 8) | (bytes[p + 2] << 16) | (bytes[p + 3] << 24)) >>> 0;
    }
    return out;
  }

  function finalStage404780(scratchDwords, options) {
    const o = options || {};
    const xStart = int(o.xStart || 0, 'xStart');
    const yStart = int(o.yStart || 0, 'yStart');
    const width = int(o.width, 'width');
    const height = int(o.height, 'height');
    const rowStride = int(o.rowStride || 0, 'rowStride');
    const base64 = int(o.base64 || 0, 'base64');
    const out = new Uint32Array(width * height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const p = scratchDwordIndex404780(xStart + x, yStart + y, rowStride, base64);
      if (p >= scratchDwords.length) throw new RangeError('Scratch DWORD troppo corto per 0x404780.');
      out[y * width + x] = scratchDwords[p];
    }
    return out;
  }

  // Ricostruzione del ramo 4-bit di 0x4062C0 per altezza <= 0x80.
  // Contratto: width=arg3 del loader, height=arg4; sourceBytes e' lo
  // stream packed a 4 bit. 0x405B20 consuma un byte ogni due pixel.
  // La provenienza/struttura completa del file QRS resta da verificare.
  function decode4SinglePassExplorer(sourceBytes, width, height) {
    width = int(width, 'width'); height = int(height, 'height');
    if (height > 128) throw new RangeError('Il ramo single-pass vale solo per height <= 128.');
    if (width === 0 || height === 0) throw new RangeError('Dimensioni texture non valide.');
    if (!sourceBytes || sourceBytes.length < Math.ceil(width * height / 2))
      throw new RangeError('Il ramo 0x405B20 richiede ceil(width*height/2) byte packed.');

    // 0x406410: 0x405B20(0,0,0,0,width,height,src)
    const scratchBytes = scatter4(sourceBytes, {
      base64: 0, rowStride2: Math.max(2, Math.ceil(width / 128) * 2), xStart: 0, yStart: 0,
      width, height
    });

    // 0x406444..0x40646A: final mapper width=ceil(width/2),
    // height=ceil(height/4), rowStride=0, base64=0.
    const outWidth = (width + 1) >>> 1;
    const outHeight = (height + 3) >>> 2;
    let maxDword = -1;
    for (let y = 0; y < outHeight; y++) for (let x = 0; x < outWidth; x++) {
      const idx = scratchDwordIndex404780(x, y, Math.max(1, Math.ceil(outWidth / 64)), 0);
      if (idx > maxDword) maxDword = idx;
    }
    const requiredBytes = (maxDword + 1) * 4;
    const completeScratch = new Uint8Array(Math.max(requiredBytes, scratchBytes.length));
    completeScratch.set(scratchBytes);
    const scratchDwords = bytesToDwordsLE(completeScratch);
    const outputDwords = finalStage404780(scratchDwords, {
      xStart: 0, yStart: 0, width: outWidth, height: outHeight,
      rowStride: Math.max(1, Math.ceil(outWidth / 64)), base64: 0
    });
    return Object.freeze({
      mode: 'explorer-4bit-single-pass-reference',
      sourceWidth: width, sourceHeight: height,
      outputWidth: outWidth, outputHeight: outHeight,
      scratchBytes: completeScratch,
      scratchDwords,
      outputDwords
    });
  }


  // Piano delle chiamate 0x4062C0 per i rami multi-pass. Riproduce gli
  // argomenti osservati nel disassemblato, ma non presume ancora che il
  // puntatore destinazione sia un array Uint32 lineare: l'offset x86 viene
  // conservato in byte esattamente come calcolato dal binario.
  function plan4MultiPassExplorer(width, height) {
    width = int(width, 'width'); height = int(height, 'height');
    if (!width || !height) throw new RangeError('Dimensioni texture non valide.');
    if (height > 512) {
      if ((width & 1) !== 0) return Object.freeze({ supported: false, reason: 'Il mapper 4-bit richiede larghezza pari.', passes: [] });
      if (width > 128 && (height % 128) !== 0) return Object.freeze({ supported: false, reason: 'Per larghezze oltre 128 pixel, il tiling esteso richiede blocchi verticali completi da 128 righe.', passes: [] });
      if (width <= 128 && (height % 32) !== 0) return Object.freeze({ supported: false, reason: 'Il tiling esteso richiede un’altezza multipla di 32 righe.', passes: [] });
      const passes = [];
      let rowStart = 0;
      while (rowStart < height) {
        const remaining = height - rowStart;
        const candidates = (width > 128 ? [128] : [128, 96, 64, 32]).filter(h => h <= remaining);
        const blockHeight = candidates[0];
        if (!blockHeight) return Object.freeze({ supported: false, reason: 'Fascia finale non coperta dal tiling QRS.', passes: [] });
        passes.push(Object.freeze({
          index: passes.length,
          sourceByteOffset: rowStart * width / 2,
          sourceBytes: width * blockHeight / 2,
          destinationPixelOffset: rowStart * width,
          helperWidth: width,
          helperHeight: blockHeight
        }));
        rowStart += blockHeight;
      }
      return Object.freeze({
        supported: true,
        mode: '0.1-extended-4bit-vertical-tiles',
        sourceWidth: width, sourceHeight: height,
        passCount: passes.length,
        passCountIsExtension: true,
        passes: Object.freeze(passes),
        note: 'Estensione a tile verticali; il loader nativo 0x4062C0 si ferma a 512 righe.'
      });
    }
    if (height <= 128) throw new RangeError('Per height <= 128 usare decode4SinglePassExplorer.');

    const twoPass = height <= 256;
    const alignment = twoPass ? 8 : 16;
    if ((width & 1) !== 0) return Object.freeze({
      supported: false,
      reason: 'Il mapper 4-bit del loader QRS richiede width pari.',
      passes: []
    });
    if ((height % alignment) !== 0) return Object.freeze({
      supported: false,
      reason: `Il ramo ${twoPass ? 'two-pass' : 'four-pass'} usa H>>${twoPass ? 3 : 4}; height deve essere multiplo di ${alignment} per non perdere righe.`,
      passes: []
    });
    const passDivisor = twoPass ? 2 : 4;
    const chunkDivisor = twoPass ? 4 : 8;
    const mapperDivisor = twoPass ? 8 : 16;
    const helperHeight = Math.floor(height / passDivisor);
    const mapperWidth = Math.ceil(width / 2);
    const mapperHeight = Math.floor(height / mapperDivisor);
    const pixelCount = width * height;
    if (!Number.isSafeInteger(pixelCount)) throw new RangeError('Dimensioni 4-bit troppo grandi.');
    // 0x40638F..0x4063C7 and 0x4064F9..0x406546:
    // the pointer step is ceil(width*height/4) or ceil(width*height/8),
    // not the number of packed bytes consumed by one helper call.
    const chunkOffset = Math.ceil(pixelCount / chunkDivisor);
    const passCount = twoPass ? 2 : 4;
    const helperInputBytes = Math.ceil((width * helperHeight) / 2);
    const passes = [];
    for (let i = 0; i < passCount; i++) {
      const offset = i * chunkOffset;
      const nextOffset = (i + 1) * chunkOffset;
      passes.push(Object.freeze({
        index: i,
        helper405B20: Object.freeze({
          base64: 0, rowStride2: Math.max(2, Math.ceil(width / 128) * 2), xStart: 0, yStart: 0,
          width, height: helperHeight,
          sourceByteOffset: offset,
          requiredPackedSourceBytes: helperInputBytes,
          nextPassSourceByteOffset: i + 1 < passCount ? nextOffset : null,
          sourceBytesUntilNextPass: i + 1 < passCount ? chunkOffset : null,
          overlapWithNextPass: i + 1 < passCount ? Math.max(0, offset + helperInputBytes - nextOffset) : 0,
          gapBeforeNextPass: i + 1 < passCount ? Math.max(0, nextOffset - (offset + helperInputBytes)) : 0
        }),
        mapper404780: Object.freeze({
          base64: 0, rowStride: Math.max(1, Math.ceil(mapperWidth / 64)), xStart: 0, yStart: 0,
          width: mapperWidth, height: mapperHeight,
          destinationByteOffset: offset,
          logicalDwordCount: mapperWidth * mapperHeight
        })
      }));
    }
    return Object.freeze({
      supported: true,
      mode: twoPass ? 'explorer-4bit-two-pass-call-plan' : 'explorer-4bit-four-pass-call-plan',
      sourceWidth: width, sourceHeight: height, pixelCount,
      passCount, helperHeight, helperInputBytes, mapperWidth, mapperHeight,
      chunkByteOffset: chunkOffset,
      chunkOffsetFormula: `ceil(width*height/${chunkDivisor})`,
      helperInputFormula: 'ceil(width*floor(height/passDivisor)/2)',
      helperAndChunkOffsetsAreNotAssumedEqual: true,
      destinationOffsetUnit: 'byte (il binario aggiunge l’offset direttamente al puntatore destinazione)',
      assembly: Object.freeze({
        twoPass: '0x406300-0x40646A',
        fourPass: '0x406470-0x406653',
        sourceAndDestinationStep: twoPass ? 'ceil(width*height/4)' : 'ceil(width*height/8)'
      }),
      passes: Object.freeze(passes)
    });
  }

  // Preprocessing osservato nel loader Qt: pixelIndex() produce indici
  // palette; il ramo 4-bit li ricompatta due per byte (pixel pari nel nibble
  // basso, pixel dispari nel nibble alto). Il ramo 8-bit conserva un byte
  // per indice. Questi helper modellano solo questa trasformazione.
  function packPaletteIndices4(indices) {
    if (!indices || typeof indices.length !== 'number') throw new TypeError('Indici palette non validi.');
    const count = int(indices.length, 'numero indici');
    const out = new Uint8Array(Math.ceil(count / 2));
    for (let i = 0; i < count; i++) {
      const value = int(Number(indices[i]), 'indice palette');
      if (value > 15) throw new RangeError('Indice palette 4-bit fuori intervallo 0..15.');
      if ((i & 1) === 0) out[i >>> 1] = value;
      else out[i >>> 1] |= value << 4;
    }
    return out;
  }

  function copyPaletteIndices8(indices) {
    if (!indices || typeof indices.length !== 'number') throw new TypeError('Indici palette non validi.');
    const out = new Uint8Array(indices.length);
    for (let i = 0; i < indices.length; i++) {
      const value = int(Number(indices[i]), 'indice palette');
      if (value > 255) throw new RangeError('Indice palette 8-bit fuori intervallo 0..255.');
      out[i] = value;
    }
    return out;
  }



  // Hint QImage::fromData confermati direttamente dai puntatori .rdata
  // usati nel percorso 0x4077F0. Non sono estensioni file: sono format hints.
  const QRS_IMAGE_HINTS = Object.freeze({
    fourBitCustom: '4bitTm2',       // VA 0x4130BB, file offset 0x116BB
    png: 'png',                     // VA 0x4130C3, file offset 0x116C3
    indexed8: 'Format_Indexed8',    // VA 0x4130C7, file offset 0x116C7
    eightBitCustom: '8bitTxs'       // VA 0x4130D7, file offset 0x116D7
  });

  // Traccia le chiamate fromData osservate. Il risultato descrive i punti
  // decisionali, senza simulare QImage né inventare il risultato dei probe.
  function planQrsImageProbe(bpp) {
    bpp = int(bpp, 'bpp');
    if (bpp !== 4 && bpp !== 8) throw new RangeError('bpp deve essere 4 oppure 8.');
    const steps = [
      Object.freeze({ address: '0x40782F', api: 'QImage::fromData', hint: QRS_IMAGE_HINTS.fourBitCustom,
        nextIfNonNull: '0x407844', nextIfNull: bpp === 4 ? '0x407FC0' : '0x407844' })
    ];
    if (bpp === 8) {
      steps.push(Object.freeze({ address: '0x40786B', api: 'QImage::fromData', hint: QRS_IMAGE_HINTS.png,
        nextIfNonNull: '0x407AB5', nextIfNull: 'fallback-path' }));
    } else {
      steps.push(Object.freeze({ address: '0x40786B', api: 'QImage::fromData', hint: QRS_IMAGE_HINTS.png,
        condition: 'raggiunto se il primo probe 4bitTm2 restituisce un oggetto non nullo',
        nextIfNonNull: '0x407AB5', nextIfNull: 'fallback-path' }));
    }
    steps.push(Object.freeze({ address: '0x407AC7', api: 'QImage::fromData', hint: QRS_IMAGE_HINTS.eightBitCustom,
      condition: 'ramo secondario raggiunto dal flusso di fallback; condizione completa ancora da chiudere' }));
    return Object.freeze({ bpp, steps: Object.freeze(steps), indexed8FormatName: QRS_IMAGE_HINTS.indexed8,
      note: 'Piano statico dei riferimenti; non equivale a eseguire i decoder Qt.' });
  }



  // Mappa statica del fallback 4-bit raggiunto quando QImage::fromData
  // con hint "4bitTm2" restituisce null (salto 0x40783E -> 0x407FC0).
  // Le dimensioni e le chiamate sono osservate nel PE; non simula Qt.
  function plan4BitFallback(width, height) {
    width = int(width, 'width');
    height = int(height, 'height');
    const pixels = width * height;
    if (!Number.isSafeInteger(pixels)) throw new RangeError('Dimensioni troppo grandi.');
    const halfRounded = Math.ceil(pixels / 2);
    return Object.freeze({
      entry: '0x407FC0',
      condition: 'bpp=4 e QImage::fromData(..., "4bitTm2") restituisce null',
      dimensions: Object.freeze({ width, height, pixels, halfRounded }),
      observedOperations: Object.freeze([
        Object.freeze({ address: '0x407FC8-0x407FF2', operation: 'chiama QByteArray::mid(64, ceil(width*height/2)): estrae una slice dal QByteArray sorgente a partire dall’offset 0x40', certainty: 'assembly + import Qt identificato' }),
        Object.freeze({ address: '0x408002-0x408018', operation: 'costruisce un QByteArray di ceil(width*height/2) byte inizializzati a zero', certainty: 'assembly + import Qt identificato' }),
        Object.freeze({ address: '0x408096-0x4080AA', operation: 'chiama 0x4062C0 con la slice QByteArray::mid come sorgente, il QByteArray azzerato come destinazione e le dimensioni del descriptor', certainty: 'assembly' }),
        Object.freeze({ address: '0x408175-0x408195', operation: 'prepara un oggetto immagine con una chiamata indiretta; il significato preciso della funzione va identificato', certainty: 'assembly' }),
        Object.freeze({ address: '0x4081A0-0x4086C5', operation: 'copia indici/byte in buffer con gestione dei confini dei blocchi; poi chiama 0x406950', certainty: 'assembly' }),
        Object.freeze({ address: '0x4086C5', operation: 'chiama 0x406950 per il percorso di immagine', certainty: 'assembly' })
      ]),
      unresolved: Object.freeze([
        'relazione esatta tra inizio del QByteArray passato al loader e inizio del record QRS nel PAK',
        'significato dei buffer locali QImage e loro stride',
        'verifica pixel-per-pixel della trasformazione effettuata da 0x4062C0',
        'formato colore finale e relazione tra la slice a offset 64 e il payload QRS grezzo'
      ]),
      warning: 'Mappa di controllo e dimensionamento, non decoder QRS completo.'
    });
  }



  // Riproduce QByteArray::mid(64, ceil(width*height/2)) osservato nel
  // fallback 4-bit. bytes deve rappresentare esattamente i byte del
  // QByteArray passato al loader, non necessariamente l'intero record PAK.
  function extract4BitFallbackSlice(bytes, width, height) {
    if (!bytes || typeof bytes.length !== 'number') throw new TypeError('QByteArray sorgente non valido.');
    width = int(width, 'width');
    height = int(height, 'height');
    const pixels = width * height;
    if (!Number.isSafeInteger(pixels)) throw new RangeError('Dimensioni troppo grandi.');
    const length = Math.ceil(pixels / 2);
    const start = 64;
    if (bytes.length < start + length) throw new RangeError('QByteArray troppo corto per la slice 4bitTm2 osservata.');
    return new Uint8Array(Array.from(bytes).slice(start, start + length));
  }



  // Import Qt identificati dalla Import Address Table PE32 (non dedotti
  // dai soli call-site): utili per leggere il fallback senza attribuire
  // significati errati alle chiamate indirette.
  const QT_IAT = Object.freeze({
    '0x834528': 'QArrayData::deallocate',
    '0x834530': 'QArrayData::allocate',
    '0x834534': 'QByteArray::reallocData',
    '0x834540': 'QByteArray::expand',
    '0x834548': 'QByteArray::QByteArray(int, char)',
    '0x83454C': 'QByteArray::operator=(QByteArray const&)',
    '0x8345D4': 'QIODevice::readAll',
    '0x8345F0': 'QByteArray::mid(int, int)',
    '0x834634': 'QImage::setColorTable',
    '0x834640': 'QImage::setPixel',
    '0x834644': 'QImage::QImage(int, int, QImage::Format)',
    '0x834668': 'QImage::colorTable',
    '0x83466C': 'QImage::pixelIndex'
  });

  // Estrae il quarto byte di ogni gruppo da 4 e applica la normalizzazione
  // osservata nel ciclo 0x4082C0..0x4084E0. Non assegna un nome RGB/RGBA
  // ai canali: replica soltanto la trasformazione del quarto byte.
  // Il binario parte dall'indice 3 e avanza di 4; il limite osservato e' 0x400.
  function extractNormalizedFourthByteLane(bytes, options) {
    if (!bytes || typeof bytes.length !== 'number') throw new TypeError('Buffer trailing non valido.');
    const o = options || {};
    const start = int(o.start === undefined ? 0 : o.start, 'start');
    const maxRecords = int(o.maxRecords === undefined ? 1024 : o.maxRecords, 'maxRecords');
    const stride = 4;
    const lane = 3;
    const available = Math.max(0, Math.floor((bytes.length - start - lane + stride - 1) / stride));
    const count = Math.min(maxRecords, available);
    const out = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      const value = Number(bytes[start + i * stride + lane]) & 255;
      out[i] = value === 0x7F ? 0x80 : (value >>> 1);
    }
    return out;
  }

  function normalizeExplorerAlphaByte(value) {
    value = int(Number(value), 'alpha byte');
    if (value > 255) throw new RangeError('Il byte alpha deve essere 0..255.');
    return value === 0x7F ? 0x80 : (value >>> 1);
  }

  // Il tratto 0x408175+ usa ancora QByteArray::mid e copia byte/indici
  // nei buffer immagine; non è una semplice conversione lineare RGBA.
  const QRS_POST_FALLBACK = Object.freeze({
    afterDecode: '0x408175',
    operations: Object.freeze([
      Object.freeze({ address: '0x408175-0x408195', operation: 'QByteArray::mid(64 + ceil(width*height/2), -1) sul QByteArray originario: estrae i byte successivi alla slice packed dei pixel; il contenuto è compatibile con una regione dati/palette, ma il parsing completo non è ancora chiuso' }),
      Object.freeze({ address: '0x4081A0-0x40826A', operation: 'copia byte dalla regione successiva ai pixel in buffer associati ai dati immagine/palette; QByteArray::expand viene usato quando la destinazione deve crescere' }),
      Object.freeze({ address: '0x4082C0-0x4086C5', operation: 'ulteriore copia a blocchi; il ramo tratta gruppi di 4 byte e normalizza il byte alpha: A==0x7F diventa 0x80, altrimenti A>>1; poi chiama 0x406950' })
    ]),
    unresolved: 'il formato esatto della regione trailing e la semantica completa della trasformazione alpha vanno verificati contro un QRS reale; la routine arriva fino alla chiamata 0x406950 a 0x4086C5'
  });

  // Origine del QByteArray: nel caller 0x40AE00, QIODevice::readAll
  // (IAT 0x8345D4) riempie il QByteArray locale poi passato a 0x4077F0.
  const QRS_FALLBACK_INPUT = Object.freeze({
    caller: '0x40AE00',
    readAllCall: '0x40AF7F',
    importAddress: '0x8345D4',
    importSymbol: 'QIODevice::readAll()',
    loaderCall: '0x40AFD1',
    loader: '0x4077F0',
    meaning: 'il QByteArray usato da QByteArray::mid(64, len) deriva dalla lettura completa del file aperto dal programma'
  });


  // ---------------- QRS PAK texture decoder (stage 2) ----------------
  // Nel PAK il record QRS descrive le dimensioni base dell'upload. Il
  // costruttore 0x406AE0 le espande in base alla profondita' della palette:
  // 4-bit: width=2*baseWidth, height=4*baseHeight;
  // 8-bit: width=2*baseWidth, height=2*baseHeight.
  // I byte sorgente iniziano a +0x60; il record occupa 0x80 + 4*baseW*baseH.

  function readU32LE(bytes, offset) {
    if (offset < 0 || offset + 4 > bytes.length) throw new RangeError('Lettura DWORD fuori dal buffer.');
    return (bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)) >>> 0;
  }

  function hasQrsMarker(bytes, offset) {
    return offset >= 0 && offset + 0x4c <= bytes.length &&
      bytes[offset + 0x28] === 0x51 && bytes[offset + 0x38] === 0x52 && bytes[offset + 0x48] === 0x53;
  }

  function parseQrsPak(bytes, options) {
    if (!bytes || typeof bytes.length !== 'number' || bytes.length < 8)
      throw new TypeError('PAK non valido o troppo corto.');
    const maxDimension = (options && options.maxDimension) || 4096;
    const entryCount = readU32LE(bytes, 0);
    if (!entryCount || entryCount > 65535)
      throw new RangeError('Numero entry PAK non plausibile.');

    // Header Spike: uint32 N seguito da N+1 offset LE.
    const tableEnd = 4 + (entryCount + 1) * 4;
    if (tableEnd > bytes.length)
      throw new RangeError('Tabella offset PAK (N+1) troncata.');
    const offsets = new Array(entryCount + 1);
    for (let i = 0; i <= entryCount; i++) {
      offsets[i] = readU32LE(bytes, 4 + i * 4);
      if (offsets[i] > bytes.length || (i === 0 && offsets[i] < tableEnd) ||
          (i > 0 && offsets[i] < offsets[i - 1]))
        throw new RangeError('Offset PAK non monotoni o fuori file.');
    }
    if ((offsets[0] & 15) !== 0)
      throw new RangeError('Il primo dato PAK non rispetta l’allineamento a 16 byte.');
    if (offsets[entryCount] !== bytes.length)
      throw new RangeError('Il puntatore terminale PAK non coincide con la fine del file.');

    const entries = [];
    const records = [];
    for (let ei = 0; ei < entryCount; ei++) {
      const start = offsets[ei];
      const end = offsets[ei + 1];
      const entryRecords = [];
      let pos = start;
      while (pos + 0x80 <= end) {
        if (!hasQrsMarker(bytes, pos)) { pos += 4; continue; }
        const baseWidth = readU32LE(bytes, pos + 0x30);
        const baseHeight = readU32LE(bytes, pos + 0x34);
        if (!baseWidth || !baseHeight || baseWidth > maxDimension || baseHeight > maxDimension) {
          pos += 4; continue;
        }
        const payloadBytes = baseWidth * baseHeight * 4;
        const recordSize = 0x80 + payloadBytes;
        if (!Number.isSafeInteger(payloadBytes) || pos + recordSize > end) {
          pos += 4; continue;
        }
        const recordId = readU32LE(bytes, pos + 0x0c);
        const isPalette16 = recordId === 0x5000000b || (baseWidth === 8 && baseHeight === 2);
        const isPalette256 = recordId === 0x50000047 || (baseWidth === 16 && baseHeight === 16);
        const paletteCount = isPalette16 ? baseWidth * baseHeight : (isPalette256 ? baseWidth * baseHeight : 0);
        const record = Object.freeze({
          entryIndex: ei, offset: pos, relativeOffset: pos - start, recordId,
          baseWidth, baseHeight, payloadOffset: pos + 0x60,
          payloadBytes, recordSize,
          isPalette: isPalette16 || isPalette256, paletteCount
        });
        entryRecords.push(record);
        records.push(record);
        pos += recordSize;
      }
      let activePalette = null;
      const linked = entryRecords.map(record => {
        if (record.isPalette) { activePalette = record; return Object.freeze({ ...record, paletteForNext: true }); }
        return Object.freeze({ ...record, palette: activePalette });
      });
      entries.push(Object.freeze({ index: ei, start, end, size: end - start, records: Object.freeze(linked) }));
    }
    return Object.freeze({ entryCount, tableEnd, offsets: Object.freeze(offsets), entries: Object.freeze(entries), records: Object.freeze(records) });
  }

  function buildMapperDwordMap(width, height) {
    const outWidth = Math.ceil(width / 2);
    const outHeight = Math.ceil(height / 4);
    const map = new Map();
    let maxIndex = -1;
    for (let y = 0; y < outHeight; y++) for (let x = 0; x < outWidth; x++) {
      const p = scratchDwordIndex404780(x, y, Math.max(1, Math.ceil(outWidth / 64)), 0);
      if (map.has(p)) throw new Error('Collisione nella mappa DWORD 0x404780.');
      map.set(p, y * outWidth + x);
      if (p > maxIndex) maxIndex = p;
    }
    return { map, outWidth, outHeight, maxIndex };
  }

  // Ricostruzione 4-bit usata dal percorso QImage: 0x404600 -> 0x405D20.
  // Il vecchio percorso 0x405B20 -> 0x404780 era una trasformazione
  // inversa/adatta a un buffer intermedio, non il passaggio finale mostrato
  // dal loader. Il risultato del vecchio percorso erano le scacchiere viste
  // nelle texture 4-bit.
  function gatherPacked4_405D20(scratch, width, height) {
    width = int(width, 'width');
    height = int(height, 'height');
    // Una pagina GS 4-bit copre 128 pixel in larghezza. Il rowStride
    // conta le pagine per riga: senza questo valore y>=128 riutilizza
    // gli indirizzi della prima pagina e sovrascrive le righe superiori.
    const pageRowStride = Math.max(1, Math.ceil(width / 128));
    const xCount = width;  // 0x405D20 riceve arg5=altezza nativa, che corrisponde alla larghezza QRS decodificata
    const yCount = height; // arg6=larghezza nativa, corrispondente all’altezza QRS decodificata
    const pixelCount = xCount * yCount;
    if (!Number.isSafeInteger(pixelCount)) throw new RangeError('Dimensioni 4-bit troppo grandi.');
    const packed = new Uint8Array(Math.ceil(pixelCount / 2));
    let writeByte = 0;
    let highHalf = false;

    // 0x405D20: il ciclo interno avanza sulla coordinata x (larghezza
    // decodificata), quello esterno sulla y (altezza decodificata).
    // Ogni pixel legge il nibble basso/alto scelto da 0x411020.
    for (let y = 0; y < yCount; y++) {
      for (let x = 0; x < xCount; x++) {
        const a = scratchNibbleAddress4(x, y, pageRowStride, 0);
        if (a.byteOffset >= scratch.length) throw new RangeError('Scratch 4-bit insufficiente nel gather 0x405D20.');
        const value = scratch[a.byteOffset];
        const nibble = a.highNibble ? ((value >>> 4) & 15) : (value & 15);
        if (!highHalf) {
          packed[writeByte] = nibble;
          highHalf = true;
        } else {
          packed[writeByte] |= nibble << 4;
          writeByte++;
          highHalf = false;
        }
      }
    }
    return packed;
  }

  // Percorso 4-bit originale 0x405B20 -> 0x404780.
  // Viene usato per le geometrie grandi e per i passaggi multipli; il
  // percorso 0x404600 -> 0x405D20 della 0.0.8.11 resta come fallback per
  // le geometrie che non soddisfano la copertura del mapper originale.
  function decodeQrs4BlockMapper(source, width, height) {
    width = int(width, 'width');
    height = int(height, 'height');
    if (!width || !height || (width & 1) || (height & 3))
      throw new RangeError('Il mapper 4-bit richiede larghezza pari e altezza multipla di 4.');
    const required = Math.ceil(width * height / 2);
    if (!Number.isSafeInteger(width * height) || !source || source.length < required)
      throw new RangeError('Blocco QRS 4-bit troncato.');

    const mapper = buildMapperDwordMap(width, height);
    const mapperKeys = new Set(mapper.map.keys());
    const pageRowStride = Math.max(1, Math.ceil(width / 128));

    function candidate(swapped) {
      const groups = new Set();
      const addresses = new Array(width * height);
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const a = swapped
          ? scratchNibbleAddress4(y, x, pageRowStride, 0)
          : scratchNibbleAddress4(x, y, pageRowStride, 0);
        addresses[y * width + x] = a;
        groups.add(a.byteOffset >>> 2);
      }
      if (groups.size !== mapperKeys.size) return null;
      for (const key of mapperKeys) if (!groups.has(key)) return null;
      for (const key of groups) if (!mapperKeys.has(key)) return null;
      return addresses;
    }

    const addresses = candidate(false) || candidate(true);
    if (!addresses)
      throw new Error('Geometria scratch 4-bit non compatibile con il mapper 0x404780.');

    const scratch = new Uint8Array((mapper.maxIndex + 1) * 4);
    for (let i = 0; i < width * height; i++) {
      const sourceByte = source[i >>> 1];
      const nibble = (i & 1)
        ? ((sourceByte >>> 4) & 15)
        : (sourceByte & 15);
      const a = addresses[i];
      if (a.highNibble) scratch[a.byteOffset] = (scratch[a.byteOffset] & 0x0f) | (nibble << 4);
      else scratch[a.byteOffset] = (scratch[a.byteOffset] & 0xf0) | nibble;
    }

    const scratchDwords = bytesToDwordsLE(scratch);
    const outputDwords = finalStage404780(scratchDwords, {
      xStart: 0, yStart: 0,
      width: mapper.outWidth, height: mapper.outHeight,
      rowStride: Math.max(1, Math.ceil(mapper.outWidth / 64)), base64: 0
    });
    const outputPixelCount = outputDwords.length * 8;
    if (outputPixelCount !== width * height) {
      throw new RangeError(
        'Geometria 4-bit non allineata al mapper: ' + outputPixelCount +
        ' indici prodotti, ' + (width * height) + ' richiesti.'
      );
    }
    const indices = new Uint8Array(outputPixelCount);
    for (let i = 0; i < outputPixelCount; i++) {
      const dword = outputDwords[i >>> 3];
      indices[i] = (dword >>> ((i & 7) * 4)) & 15;
    }
    return indices;
  }

  // Decodifica multipass del loader 0x4062C0: 1 pass <=128 righe,
  // 2 pass <=256, 4 pass <=512. Gli offset sono in byte sulla sorgente
  // packed e in pixel sul risultato (due indici per byte).
  function decodeQrs4TextureMapper(source, width, height) {
    width = int(width, 'width');
    height = int(height, 'height');
    if (!width || !height || (width & 1) || (height & 3))
      throw new RangeError('Dimensioni QRS 4-bit non valide: ' + width + '×' + height + '.');
    const pixelCount = width * height;
    const required = Math.ceil(pixelCount / 2);
    if (!Number.isSafeInteger(pixelCount) || !source || source.length < required)
      throw new RangeError('Texture QRS 4-bit troncata.');

    if (height > 512)
      throw new RangeError('L’altezza supera il limite nativo di 512 righe: serve il tiling esteso.');

    const passCount = height <= 128 ? 1 : (height <= 256 ? 2 : 4);
    const alignment = passCount === 1 ? 4 : (passCount === 2 ? 8 : 16);
    if (height % alignment)
      throw new RangeError('Geometria 4-bit non allineata: altezza ' + height +
        ' non multipla di ' + alignment + ' per il ramo a ' + passCount + ' passaggi.');

    const helperHeight = height / passCount;
    const chunkOffset = passCount === 1 ? 0 : Math.ceil(pixelCount / (passCount * 2));
    const indices = new Uint8Array(pixelCount);
    const passReports = [];
    for (let pass = 0; pass < passCount; pass++) {
      const sourceOffset = pass * chunkOffset;
      const sourceBytes = Math.ceil(width * helperHeight / 2);
      const block = source.subarray(sourceOffset, sourceOffset + sourceBytes);
      if (block.length < sourceBytes)
        throw new RangeError('Sorgente QRS insufficiente nel passaggio ' + (pass + 1) + '.');
      const passIndices = decodeQrs4BlockMapper(block, width, helperHeight);
      const destinationByteOffset = sourceOffset;
      const destinationPixelOffset = destinationByteOffset * 2;
      if (destinationPixelOffset + passIndices.length > indices.length)
        throw new RangeError('Il passaggio ' + (pass + 1) + ' supera il buffer destinazione 4-bit.');
      indices.set(passIndices, destinationPixelOffset);
      passReports.push(Object.freeze({
        pass: pass + 1,
        sourceByteOffset: sourceOffset,
        sourceBytes,
        destinationByteOffset,
        destinationPixelOffset,
        helperWidth: width,
        helperHeight,
        mapperWidth: Math.ceil(width / 2),
        mapperHeight: helperHeight / 4
      }));
    }
    return Object.freeze({
      indices,
      passCount,
      mode: passCount === 1 ? '0x4062C0-4bit-single-pass' :
        (passCount === 2 ? '0x4062C0-4bit-two-pass' : '0x4062C0-4bit-four-pass'),
      passReports: Object.freeze(passReports),
      blocks: Object.freeze([])
    });
  }

  // Estensione oltre il limite di 512 righe del programma originale.
  // Riutilizza il mapper completo su blocchi verticali indipendenti; il
  // blocco finale viene accettato solo se il mapper copre tutta la geometria.
  // Nessuna anteprima viene restituita se resterebbe una fascia rumorosa.
  function decodeQrs4TextureExtended(source, width, height) {
    width = int(width, 'width');
    height = int(height, 'height');
    if (!width || !height || (width & 1) || (height & 3))
      throw new RangeError('Dimensioni QRS 4-bit non valide: ' + width + '×' + height + '.');
    const pixelCount = width * height;
    if (!Number.isSafeInteger(pixelCount) || !source || source.length < Math.ceil(pixelCount / 2))
      throw new RangeError('Texture QRS 4-bit troncata.');

    const indices = new Uint8Array(pixelCount);
    const passReports = [];
    let rowStart = 0;
    let pass = 0;
    while (rowStart < height) {
      const remaining = height - rowStart;
      const candidates = [128, 96, 64, 32].filter(h => h <= remaining);
      let chosen = null;
      let lastError = null;
      const sourceOffset = rowStart * width / 2;
      for (const blockHeight of candidates) {
        const sourceBytes = width * blockHeight / 2;
        const block = source.subarray(sourceOffset, sourceOffset + sourceBytes);
        try {
          const blockIndices = decodeQrs4BlockMapper(block, width, blockHeight);
          chosen = { blockHeight, sourceBytes, blockIndices };
          break;
        } catch (error) {
          lastError = error;
        }
      }
      if (!chosen) {
        const axis = height > 512 ? 'altezza' : 'dimensioni';
        throw new RangeError(
          'Texture 4-bit ' + width + '×' + height + ': impossibile coprire la fascia da riga ' +
          rowStart + ' (' + remaining + ' righe residue) con il mapper QRS. ' +
          'Nessuna anteprima generata per evitare artefatti. ' +
          (lastError ? lastError.message : '')
        );
      }
      const destinationPixelOffset = rowStart * width;
      if (destinationPixelOffset + chosen.blockIndices.length > indices.length)
        throw new RangeError('Il tile 4-bit supera il buffer di destinazione.');
      indices.set(chosen.blockIndices, destinationPixelOffset);
      passReports.push(Object.freeze({
        pass: ++pass,
        sourceByteOffset: sourceOffset,
        sourceBytes: chosen.sourceBytes,
        destinationByteOffset: destinationPixelOffset / 2,
        destinationPixelOffset,
        helperWidth: width,
        helperHeight: chosen.blockHeight,
        mapperWidth: Math.ceil(width / 2),
        mapperHeight: chosen.blockHeight / 4
      }));
      rowStart += chosen.blockHeight;
    }
    return Object.freeze({
      indices,
      passCount: passReports.length,
      mode: '0.1-extended-4bit-vertical-tiles',
      diagnostic: 'Decodifica estesa a tile verticali; oltre 512 righe non è il percorso standard del loader originale.',
      passReports: Object.freeze(passReports),
      blocks: Object.freeze([])
    });
  }

  // Decoder 4-bit QRS 0x404600 -> 0x405D20. Il rowStride calcolato
  // nelle funzioni di scatter/gather consente di attraversare pagine GS.
  function decodeQrs4BlockLegacy(source, width, height) {
    width = int(width, 'width');
    height = int(height, 'height');
    if (!width || !height || (width & 1) || (height & 1))
      throw new RangeError('Il percorso QRS 4-bit richiede larghezza e altezza pari.');
    const pixelCount = width * height;
    const requiredBytes = Math.ceil(pixelCount / 2);
    if (!Number.isSafeInteger(pixelCount) || !source || source.length < requiredBytes)
      throw new RangeError('Blocco QRS 4-bit troncato.');
    const dwordWidth = Math.ceil(width / 2);
    const dwordHeight = Math.ceil(height / 4);
    const scratch = scatterDwords404600(source, dwordWidth, dwordHeight, { readback4: { width, height } });
    const packed = gatherPacked4_405D20(scratch, width, height);
    const unpacked = unpackPaletteIndices4(packed);
    return unpacked.subarray(0, pixelCount);
  }

  function decodeQrs4TextureLegacy(source, width, height, fallbackReason) {
    const requiredBytes = Math.ceil(width * height / 2);
    if (!Number.isSafeInteger(width * height) || !source || source.length < requiredBytes)
      throw new RangeError('Texture QRS 4-bit troncata.');
    const indices = decodeQrs4BlockLegacy(source, width, height);
    return Object.freeze({
      indices,
      passCount: 1,
      mode: fallbackReason ? '0x404600-0x405D20-compatibility-fallback' : '0x404600-0x405D20',
      fallbackReason: fallbackReason || null,
      passReports: Object.freeze([Object.freeze({
        pass: 1, sourceByteOffset: 0, sourceBytes: requiredBytes,
        destinationByteOffset: 0, destinationPixelOffset: 0,
        helperWidth: width, helperHeight: height,
        mapperWidth: Math.ceil(width / 2), mapperHeight: Math.ceil(height / 4)
      })]),
      blocks: Object.freeze([])
    });
  }

  function decodeQrs4Texture(source, width, height) {
    width = int(width, 'width');
    height = int(height, 'height');
    if (!width || !height || (width & 1) || (height & 1))
      throw new RangeError('Dimensioni texture QRS 4-bit non valide: ' + width + '×' + height + '.');
    const pixelCount = width * height;
    if (!Number.isSafeInteger(pixelCount) || !source || source.length < Math.ceil(pixelCount / 2))
      throw new RangeError('Texture QRS 4-bit troncata.');

    // Il percorso 0x404600 -> 0x405D20 gestisce le pagine verticali
    // consecutive quando il rowStride GS è corretto. Manteniamo quindi
    // un unico decoder anche oltre 128/256/512 righe: il vecchio mapper
    // 4-bit multi-pass usava offset a chunk che potevano sovrapporsi.
    return decodeQrs4TextureLegacy(source, width, height, null);
  }

  // Encoder inversi del percorso di decodifica attivo. Sono inclusi nello
  // stesso modulo del decoder, in modo che l'importazione PNG non dipenda da
  // funzioni che nelle versioni merge precedenti erano rimaste fuori dall'API.
  function assertSameIndices(expected, actual, label) {
    if (!actual || actual.length !== expected.length) throw new Error(label + ': dimensione di verifica non valida.');
    for (let i = 0; i < expected.length; i++)
      if (expected[i] !== actual[i]) throw new Error(label + ': mappatura non invertibile alla posizione ' + i + '.');
  }

  function encodeQrs8Block(indices, width, height) {
    width = int(width, 'width'); height = int(height, 'height');
    if (!width || !height || (width & 1) || (height & 1) || height > 64 || indices.length !== width * height)
      throw new RangeError('Dimensioni/indici non validi per il blocco QRS 8-bit (max 64 righe).');
    const dwordRowStride = Math.max(1, Math.ceil(width / 128));
    let maxByte = -1, maxDword = -1;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const a = scratchByteOffset8(x, y, 0, 0); if (a > maxByte) maxByte = a;
    }
    for (let y = 0; y < height / 2; y++) for (let x = 0; x < width / 2; x++) {
      const a = scratchDwordIndex404780(x, y, dwordRowStride, 0); if (a > maxDword) maxDword = a;
    }
    const scratch = new Uint8Array(Math.max(maxByte + 1, (maxDword + 1) * 4));
    for (let i = 0; i < indices.length; i++) {
      const value = int(Number(indices[i]), 'indice QRS 8-bit');
      if (value > 255) throw new RangeError('Indice QRS 8-bit fuori intervallo.');
      const x = i % width, y = Math.floor(i / width);
      scratch[scratchByteOffset8(x, y, 0, 0)] = value;
    }
    const source = new Uint8Array(width * height);
    for (let y = 0; y < height / 2; y++) for (let x = 0; x < width / 2; x++) {
      const src = scratchDwordIndex404780(x, y, dwordRowStride, 0) * 4;
      const dst = (y * (width / 2) + x) * 4;
      source.set(scratch.subarray(src, src + 4), dst);
    }
    assertSameIndices(indices, decodeQrs8Block(source, width, height), 'Encoder QRS 8-bit');
    return source;
  }

  function encodeQrs8Texture(indices, width, height) {
    width = int(width, 'width'); height = int(height, 'height');
    if (indices.length !== width * height || !width || (height & 1))
      throw new RangeError('La texture QRS 8-bit richiede indici completi e altezza pari.');
    const out = new Uint8Array(width * height);
    for (let y = 0; y < height; y += 64) {
      const blockHeight = Math.min(64, height - y);
      if (blockHeight & 1) throw new RangeError('L’ultima fascia QRS 8-bit deve avere altezza pari.');
      const start = y * width;
      const block = encodeQrs8Block(indices.subarray(start, start + width * blockHeight), width, blockHeight);
      out.set(block, start);
    }
    assertSameIndices(indices, decodeQrs8Texture(out, width, height).indices, 'Encoder texture QRS 8-bit');
    return out;
  }

  function encodeQrs4Legacy(indices, width, height) {
    width = int(width, 'width'); height = int(height, 'height');
    const pixelCount = width * height;
    if (!width || !height || (width & 1) || (height & 3) || indices.length !== pixelCount)
      throw new RangeError('Dimensioni/indici non validi per il percorso QRS 4-bit.');
    const dwordWidth = width / 2, dwordHeight = height / 4;
    const pageRowStride = Math.max(1, Math.ceil(width / 128));
    let maxDword = -1, maxNibbleByte = -1;
    for (let y = 0; y < dwordHeight; y++) for (let x = 0; x < dwordWidth; x++) {
      const a = scratchDwordIndex404780(x, y, pageRowStride, 0); if (a > maxDword) maxDword = a;
    }
    for (let i = 0; i < pixelCount; i++) {
      const a = scratchNibbleAddress4(i % width, Math.floor(i / width), pageRowStride, 0);
      if (a.byteOffset > maxNibbleByte) maxNibbleByte = a.byteOffset;
    }
    const scratch = new Uint8Array(Math.max((maxDword + 1) * 4, maxNibbleByte + 1));
    for (let i = 0; i < pixelCount; i++) {
      const value = int(Number(indices[i]), 'indice QRS 4-bit');
      if (value > 15) throw new RangeError('Indice QRS 4-bit fuori intervallo 0..15.');
      const a = scratchNibbleAddress4(i % width, Math.floor(i / width), pageRowStride, 0);
      scratch[a.byteOffset] = a.highNibble
        ? ((scratch[a.byteOffset] & 0x0f) | (value << 4))
        : ((scratch[a.byteOffset] & 0xf0) | value);
    }
    const source = new Uint8Array(pixelCount / 2);
    for (let y = 0; y < dwordHeight; y++) for (let x = 0; x < dwordWidth; x++) {
      const src = scratchDwordIndex404780(x, y, pageRowStride, 0) * 4;
      const dst = (y * dwordWidth + x) * 4;
      source.set(scratch.subarray(src, src + 4), dst);
    }
    assertSameIndices(indices, decodeQrs4Texture(source, width, height).indices, 'Encoder QRS 4-bit');
    return source;
  }

  function encodeQrs4Texture(indices, width, height) {
    width = int(width, 'width'); height = int(height, 'height');
    if (indices.length !== width * height) throw new RangeError('Numero di indici PNG non coerente con la texture.');
    return encodeQrs4Legacy(indices, width, height);
  }

  // 0x404600: distribuisce DWORD sorgente nello scratch GS usando
  // la mappa 0x412120/0x4120E0. Il formato d'ingresso e' una griglia
  // di DWORD, non una griglia di byte-pixel.
  function scatterDwords404600(sourceBytes, widthDwords, heightDwords, options) {
    widthDwords = int(widthDwords, 'widthDwords');
    heightDwords = int(heightDwords, 'heightDwords');
    // Le tre routine usano unità diverse per il TBW:
    // 0x404780: DWORD (64 DWORD per pagina); scratchByteOffset8: byte/texel
    // (TBW in unità da 64 pixel); scratchNibbleAddress4: pagine da 128 pixel.
    // Manteniamo quindi tre stride separati invece di riutilizzare un valore.
    const pixelWidth = widthDwords * 2;
    const is4BitReadback = !!(options && options.readback4);
    const byte8RowStride = Math.max(1, Math.ceil(pixelWidth / 128));
    const nibble4RowStride = Math.max(1, Math.ceil(pixelWidth / 128));
    // La mappa DWORD usa 64 DWORD per pagina; widthDwords è già in DWORD.
    // Le mappe byte e nibble mantengono invece i rispettivi TBW in pixel.
    const dwordRowStride = Math.max(1, Math.ceil(widthDwords / 64));
    const count = widthDwords * heightDwords;
    if (!Number.isSafeInteger(count) || !sourceBytes || sourceBytes.length < count * 4)
      throw new RangeError('Buffer DWORD QRS insufficiente per 0x404600.');
    let maxDword = -1;
    for (let y = 0; y < heightDwords; y++) for (let x = 0; x < widthDwords; x++) {
      const p = scratchDwordIndex404780(x, y, dwordRowStride, 0);
      if (p > maxDword) maxDword = p;
    }
    let maxByte = -1;
    for (let y = 0; y < heightDwords * 2; y++) for (let x = 0; x < widthDwords * 2; x++) {
      const p = scratchByteOffset8(x, y, byte8RowStride, 0);
      if (p > maxByte) maxByte = p;
    }
    // Lo scratch nativo (0x433040) è un'area fissa; il vecchio JS lo
    // dimensionava solo in base alla fase scatter. Nel 4-bit 0x405D20 può
    // leggere indirizzi più alti, quindi includiamo tutta la sua finestra.
    const readback4 = options && options.readback4;
    let maxNibbleByte = -1;
    if (readback4) {
      const rw = int(readback4.width, 'readback4.width');
      const rh = int(readback4.height, 'readback4.height');
      for (let y = 0; y < rh; y++) for (let x = 0; x < rw; x++) {
        const p = scratchNibbleAddress4(x, y, nibble4RowStride, 0).byteOffset;
        if (p > maxNibbleByte) maxNibbleByte = p;
      }
    }
    const scratch = new Uint8Array(Math.max((maxDword + 1) * 4, maxByte + 1, maxNibbleByte + 1));
    const words = new DataView(sourceBytes.buffer, sourceBytes.byteOffset, sourceBytes.byteLength);
    const target = new DataView(scratch.buffer);
    for (let y = 0; y < heightDwords; y++) for (let x = 0; x < widthDwords; x++) {
      const sourceOffset = (y * widthDwords + x) * 4;
      const targetOffset = scratchDwordIndex404780(x, y, dwordRowStride, 0) * 4;
      target.setUint32(targetOffset, words.getUint32(sourceOffset, true), true);
    }
    return scratch;
  }

  function decodeQrs8Block(source, width, height) {
    width = int(width, 'width');
    height = int(height, 'height');
    if (!width || !height || (width & 1) || (height & 1))
      throw new RangeError('Il percorso QRS 8-bit richiede larghezza e altezza pari.');
    const required = width * height;
    if (source.length < required) throw new RangeError('Blocco QRS 8-bit troncato.');

    // 0x406730: 0x404600 riceve W/2 DWORD per H/2 righe;
    // 0x405990 ricostruisce poi W x H byte lineari dallo scratch.
    const pageRowStride = Math.max(1, Math.ceil(width / 128));
    const scratch = scatterDwords404600(source, width >>> 1, height >>> 1);
    return gather8(scratch, {
      xStart: 0, yStart: 0, width, height,
      // scatter8/gather8 ricevono il TBW raddoppiato: il helper
      // divide rowStride2 per 2 prima di calcolare l'indirizzo GS.
      rowStride2: pageRowStride * 2, base64: 0
    });
  }

  function decodeQrs8Texture(source, width, height) {
    width = int(width, 'width');
    height = int(height, 'height');
    if (source.length < width * height) throw new RangeError('Texture QRS 8-bit troncata.');
    const indices = new Uint8Array(width * height);
    const blocks = [];
    // 0x406730 avanza sull'asse verticale (arg4), a fasce di 64 righe.
    for (let y0 = 0; y0 < height; y0 += 64) {
      const blockHeight = Math.min(64, height - y0);
      if (blockHeight & 1) throw new RangeError('L’ultima fascia QRS 8-bit deve avere altezza pari.');
      const sourceOffset = y0 * width;
      const sourceLength = width * blockHeight;
      const block = source.subarray(sourceOffset, sourceOffset + sourceLength);
      const blockIndices = decodeQrs8Block(block, width, blockHeight);
      indices.set(blockIndices, sourceOffset);
      blocks.push(Object.freeze({ yStart: y0, height: blockHeight, sourceByteOffset: sourceOffset, sourceBytes: sourceLength }));
    }
    return Object.freeze({ indices, blocks: Object.freeze(blocks) });
  }

  // CSM1 per CLUT CT32/T8: scambia i bit 3 e 4 dell'indice.
  // La permutazione e' involutiva e corrisponde allo swap GS (i <-> i+8)
  // per gli indici con (i & 0x18) === 0x08.
  function csm1PaletteIndex(index) {
    return (index & 0xE7) | ((index & 0x08) << 1) | ((index & 0x10) >>> 1);
  }

  function resolveQrsPaletteStorageMode(paletteRecord, options) {
    const count = paletteRecord && paletteRecord.paletteCount;
    const requested = options && options.paletteStorageMode != null
      ? String(options.paletteStorageMode).toLowerCase()
      : 'auto';
    if (requested !== 'auto' && requested !== 'linear' && requested !== 'csm1')
      throw new TypeError('paletteStorageMode deve essere auto, linear oppure csm1.');
    if (requested === 'auto') return count === 256 ? 'csm1' : 'linear';
    if (requested === 'csm1' && count !== 256)
      throw new RangeError("CSM1 e implementato qui solo per CLUT CT32 da 256 colori; le palette da 16 colori restano lineari.");
    return requested;
  }

  // Il byte alpha nei record QRS/GS è nel range 0..128.
  // Conversione GS -> RGBA8: scala lineare x2 con saturazione a 255.
  // In particolare 0x7F diventa 254 e 0x80 diventa 255.
  function gsAlphaToRgbaByte(value) {
    value = int(Number(value), 'GS alpha');
    if (value > 0x80) throw new RangeError('Il GS alpha QRS deve essere 0..128.');
    return Math.min(255, value * 2);
  }

  function paletteBytesToRgba(bytes, paletteRecord, options) {
    const count = paletteRecord.paletteCount;
    const start = paletteRecord.payloadOffset;
    if (start + count * 4 > bytes.length) throw new RangeError('Palette QRS troncata.');
    const storageMode = resolveQrsPaletteStorageMode(paletteRecord, options);
    const out = new Uint8Array(count * 4);
    for (let i = 0; i < count; i++) {
      // Per CSM1 i byte della CLUT sono salvati nell'ordine fisico GS:
      // li rimappiamo nell'ordine logico usato dagli indici T8.
      const sourceIndex = storageMode === 'csm1' ? csm1PaletteIndex(i) : i;
      const p = start + sourceIndex * 4;
      out[i * 4] = bytes[p];
      out[i * 4 + 1] = bytes[p + 1];
      out[i * 4 + 2] = bytes[p + 2];
      const a = bytes[p + 3];
      // QRS contiene alpha GS 0..128: 0x7F deve restare 254;
      // solo 0x80 rappresenta il massimo 255 dopo la conversione.
      out[i * 4 + 3] = gsAlphaToRgbaByte(a);
    }
    return out;
  }

  function decodeQrsTexture(bytes, textureRecord, options) {
    if (!textureRecord || textureRecord.isPalette) throw new TypeError('Serve un record QRS texture, non una palette.');
    const palette = textureRecord.palette;
    if (!palette || !palette.paletteCount) throw new Error('Nessuna palette QRS precedente riconosciuta nella stessa entry.');
    const bpp = palette.paletteCount === 16 ? 4 : (palette.paletteCount === 256 ? 8 : 0);
    if (!bpp) throw new Error('Dimensione palette non supportata.');
    const width = textureRecord.baseWidth * 2;
    const height = textureRecord.baseHeight * (bpp === 4 ? 4 : 2);
    const sourceBytes = bpp === 4 ? Math.ceil(width * height / 2) : width * height;
    if (sourceBytes !== textureRecord.payloadBytes) throw new Error('La geometria derivata non coincide con la lunghezza dati QRS.');
    const source = bytes.subarray(textureRecord.payloadOffset, textureRecord.payloadOffset + sourceBytes);
    const decoded = bpp === 4 ? decodeQrs4Texture(source, width, height) : decodeQrs8Texture(source, width, height);
    const paletteStorageMode = resolveQrsPaletteStorageMode(palette, options);
    const paletteRgba = paletteBytesToRgba(bytes, palette, { paletteStorageMode });
    const rgba = new Uint8Array(width * height * 4);
    for (let i = 0; i < decoded.indices.length; i++) {
      const index = decoded.indices[i];
      if (index >= palette.paletteCount) throw new RangeError('Indice palette fuori intervallo alla posizione ' + i + '.');
      const p = index * 4;
      rgba[i * 4] = paletteRgba[p];
      rgba[i * 4 + 1] = paletteRgba[p + 1];
      rgba[i * 4 + 2] = paletteRgba[p + 2];
      rgba[i * 4 + 3] = paletteRgba[p + 3];
    }
    return Object.freeze({
      entryIndex: textureRecord.entryIndex, recordOffset: textureRecord.offset,
      paletteOffset: palette.offset, bpp, width, height,
      baseWidth: textureRecord.baseWidth, baseHeight: textureRecord.baseHeight,
      sourceBytes, paletteCount: palette.paletteCount, paletteStorageMode,
      indices: decoded.indices, rgba,
      passCount: decoded.passCount || 1,
      decoderMode: decoded.mode || null,
      nativeSpecialPath: decoded.nativeSpecialPath || null,
      fallbackReason: decoded.fallbackReason || null,
      diagnostic: decoded.diagnostic || null,
      passReports: decoded.passReports || null,
      blocks: decoded.blocks || null
    });
  }

  function decodeAllQrsTextures(bytes, options) {
    const pak = parseQrsPak(bytes, options);
    const decoded = [];
    const skipped = [];
    for (const entry of pak.entries) for (const record of entry.records) {
      if (record.isPalette) continue;
      if (!record.palette) { skipped.push({ offset: record.offset, entryIndex: record.entryIndex, reason: 'palette-missing' }); continue; }
      try { decoded.push(decodeQrsTexture(bytes, record, options)); }
      catch (error) { skipped.push({ offset: record.offset, entryIndex: record.entryIndex, baseWidth: record.baseWidth, baseHeight: record.baseHeight, width: record.baseWidth * 2, height: record.baseHeight * (record.palette && record.palette.paletteCount === 16 ? 4 : 2), bpp: record.palette && record.palette.paletteCount === 16 ? 4 : 8, reason: error.message }); }
    }
    return Object.freeze({ pak, decoded: Object.freeze(decoded), skipped: Object.freeze(skipped) });
  }


  // Bug #2: associazione esplicita e validata dei descriptor palette.
  // Nel formato osservato non esiste un puntatore texture->palette: l'ordine
  // dei record e' il riferimento. Una palette immediatamente successiva e'
  // associata alla texture precedente; puo' inoltre essere condivisa dalle
  // texture successive della stessa famiglia recordId, fino al descriptor
  // palette seguente. Non si attraversano mai i confini delle entry PAK.
  function getQrsPaletteDescriptor(record) {
    if (!record) return null;
    if (record.recordId === 0x5000000b && record.baseWidth === 8 && record.baseHeight === 2 && record.payloadBytes === 64)
      return Object.freeze({ ...record, isPalette: true, paletteCount: 16, paletteKind: 'T4-16' });
    if (record.recordId === 0x50000047 && record.baseWidth === 16 && record.baseHeight === 16 && record.payloadBytes === 1024)
      return Object.freeze({ ...record, isPalette: true, paletteCount: 256, paletteKind: 'T8-256' });
    return null;
  }

  function pairQrsRecordsInEntry(sourceRecords) {
    const records = sourceRecords.map(record => {
      const descriptor = getQrsPaletteDescriptor(record);
      return descriptor || Object.freeze({ ...record, isPalette: false, paletteCount: 0 });
    });
    const paletteFamilyHints = new Map();

    // I record immediatamente adiacenti sono gli indizi piu' forti. Se una
    // palette e' condivisa, si consente il riuso solo per la stessa famiglia
    // ID osservata ai suoi lati; non basta che sia semplicemente la palette
    // piu' recente dell'entry.
    for (let i = 0; i < records.length; i++) {
      const palette = records[i];
      if (!palette.isPalette) continue;
      const hints = new Set();
      for (let j = i - 1; j >= 0; j--) {
        if (records[j].isPalette) break;
        hints.add(records[j].recordId >>> 0);
        break;
      }
      for (let j = i + 1; j < records.length; j++) {
        if (records[j].isPalette) break;
        hints.add(records[j].recordId >>> 0);
        break;
      }
      paletteFamilyHints.set(palette.offset, hints);
    }

    const linked = records.map((record, index) => {
      if (record.isPalette) {
        const previous = records[index - 1];
        const next = records[index + 1];
        return Object.freeze({
          ...record,
          paletteForPrevious: !!(previous && !previous.isPalette),
          paletteForNext: !!(next && !next.isPalette),
          palette: null,
          paletteLinkReason: 'descriptor'
        });
      }

      const next = records[index + 1] || null;
      let previousPalette = null;
      for (let j = index - 1; j >= 0; j--) {
        if (records[j].isPalette) { previousPalette = records[j]; break; }
      }

      let palette = null;
      let paletteLinkReason = 'unmatched';
      if (next && next.isPalette) {
        palette = next;
        paletteLinkReason = 'following-descriptor';
      } else if (previousPalette) {
        const hints = paletteFamilyHints.get(previousPalette.offset);
        if (hints && hints.has(record.recordId >>> 0)) {
          palette = previousPalette;
          paletteLinkReason = 'shared-descriptor-same-family';
        }
      }

      return Object.freeze({
        ...record,
        palette,
        paletteLinkReason,
        paletteLinkOffset: palette ? palette.offset : null
      });
    });
    return Object.freeze(linked);
  }

  function parseQrsPakPairs(bytes, options) {
    const parsed = parseQrsPak(bytes, options);
    const entries = parsed.entries.map(entry => Object.freeze({
      ...entry,
      records: pairQrsRecordsInEntry(entry.records)
    }));
    return Object.freeze({ ...parsed, entries: Object.freeze(entries) });
  }

  function decodeQrsTexturePaired(bytes, textureRecord, options) {
    if (!textureRecord || textureRecord.isPalette) throw new TypeError('Serve un record QRS texture, non una palette.');
    const palette = textureRecord.palette;
    if (!palette || !palette.paletteCount) throw new Error('Il record QRS successivo non e\' una palette supportata.');
    const bpp = palette.paletteCount === 16 ? 4 : 8;
    const width = textureRecord.baseWidth * 2;
    const height = textureRecord.baseHeight * (bpp === 4 ? 4 : 2);
    const sourceBytes = bpp === 4 ? Math.ceil(width * height / 2) : width * height;
    if (sourceBytes !== textureRecord.payloadBytes) throw new Error('Geometria QRS non coerente con il payload.');
    const source = bytes.subarray(textureRecord.payloadOffset, textureRecord.payloadOffset + sourceBytes);
    const decoded = bpp === 4 ? decodeQrs4Texture(source, width, height) : decodeQrs8Texture(source, width, height);
    const paletteStorageMode = resolveQrsPaletteStorageMode(palette, options);
    const paletteRgba = paletteBytesToRgba(bytes, palette, { paletteStorageMode });
    const rgba = new Uint8Array(width * height * 4);
    for (let i = 0; i < decoded.indices.length; i++) {
      const index = decoded.indices[i];
      if (index >= palette.paletteCount) throw new RangeError('Indice palette fuori intervallo alla posizione ' + i + '.');
      const p = index * 4;
      rgba[i * 4] = paletteRgba[p];
      rgba[i * 4 + 1] = paletteRgba[p + 1];
      rgba[i * 4 + 2] = paletteRgba[p + 2];
      rgba[i * 4 + 3] = paletteRgba[p + 3];
    }
    return Object.freeze({
      entryIndex: textureRecord.entryIndex, recordOffset: textureRecord.offset,
      paletteOffset: palette.offset, paletteRecordId: palette.recordId,
      paletteLinkReason: textureRecord.paletteLinkReason || 'legacy-pairing',
      bpp, width, height,
      baseWidth: textureRecord.baseWidth, baseHeight: textureRecord.baseHeight,
      sourceBytes, paletteCount: palette.paletteCount, paletteStorageMode,
      indices: decoded.indices, rgba,
      passCount: decoded.passCount || 1,
      decoderMode: decoded.mode || null,
      nativeSpecialPath: decoded.nativeSpecialPath || null,
      fallbackReason: decoded.fallbackReason || null,
      diagnostic: decoded.diagnostic || null,
      passReports: decoded.passReports || null,
      blocks: decoded.blocks || null
    });
  }

  function decodeAllQrsTexturesPaired(bytes, options) {
    const pak = parseQrsPakPairs(bytes, options);
    const decoded = [];
    const skipped = [];
    for (const entry of pak.entries) for (const record of entry.records) {
      if (record.isPalette) continue;
      if (!record.palette) { skipped.push({ offset: record.offset, entryIndex: record.entryIndex, reason: 'next-qrs-not-palette' }); continue; }
      try { decoded.push(decodeQrsTexturePaired(bytes, record, options)); }
      catch (error) { skipped.push({ offset: record.offset, entryIndex: record.entryIndex, baseWidth: record.baseWidth, baseHeight: record.baseHeight, width: record.baseWidth * 2, height: record.baseHeight * (record.palette && record.palette.paletteCount === 16 ? 4 : 2), bpp: record.palette && record.palette.paletteCount === 16 ? 4 : 8, reason: error.message }); }
    }
    return Object.freeze({ pak, decoded: Object.freeze(decoded), skipped: Object.freeze(skipped) });
  }

  const api = Object.freeze({
    scratchByteOffset8, scatter8, gather8,
    scratchNibbleAddress4, scatter4, gather4,
    scratchDwordIndex404780, bytesToDwordsLE, finalStage404780, scatterDwords404600,
    decode4SinglePassExplorer, plan4MultiPassExplorer,
    parseQrsPak, decodeQrsTexture, decodeAllQrsTextures, decodeQrs4Texture, decodeQrs8Texture,
    encodeQrs4Texture, encodeQrs8Texture,
    parseQrsPakPairs, pairQrsRecordsInEntry, getQrsPaletteDescriptor, decodeQrsTexturePaired, decodeAllQrsTexturesPaired,
    csm1PaletteIndex, resolveQrsPaletteStorageMode, paletteBytesToRgba, gsAlphaToRgbaByte,
    packPaletteIndices4, unpackPaletteIndices4, copyPaletteIndices8,
    QRS_IMAGE_HINTS, planQrsImageProbe, plan4BitFallback, extract4BitFallbackSlice, QRS_FALLBACK_INPUT,
    QT_IAT, QRS_POST_FALLBACK,
    extractNormalizedFourthByteLane, normalizeExplorerAlphaByte,
    tables: Object.freeze({
      '0x4119A0': T4119A0, '0x4117A0': T4117A0, '0x4116A0': T4116A0,
      '0x411020': T411020, '0x411620': T411620, '0x411220': T411220,
      '0x412120': T412120, '0x4120E0': T4120E0
    })
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BT3_WEB_MODDER_QRS_STAGE2_4_8BIT_IDPAIRS = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

  class BT3WebModder {
    constructor() {
      this.afs = null; this.afl = null; this.entries = []; this.names = [];
      this.archiveType = 'AFS'; this.archiveName = ''; this.archiveStack = [];
      this.isoInfo = null; this.isoDirectoryStack = []; this.isoFileHandle = null;
      this.lang = 'en';
      try { const saved = localStorage.getItem('bt3webmodder.language'); if (['it','es','pt','en','uk','ru'].includes(saved)) this.lang = saved; } catch (_) {}
      this.status = this.t('Waiting for an AFS or PAK archive.'); this.searchResultIndex = -1; this.zipPromise = null; this.batchDownloads = false; this.pendingDownloads = []; this.libArchivePromise = null; this.selectedIndex = -1; this.panel = null; this.characterInfoPanel=null; this.characterInfoEditor=null; this.qrsCache = new Map(); this.qrsPreview = null;
      this.wasmCorePromise = null; this.wasmCoreState = 'embedded'; this.wasmCoreError = '';
      this.lastTexFileInfo = null; this.lastModelVifInfo = null;
      // Built-in character DAT editor plus generic plugin bridge.
      this.plugins = new Map(); this.pluginListeners = new Map(); this.installPluginAPI();
    }
    async loadWasmCore() {
      if (!this.wasmCorePromise) {
        this.wasmCorePromise = (async () => {
          if (typeof WebAssembly !== 'object' || typeof atob !== 'function')
            throw new Error('WebAssembly o atob non disponibile in questo runtime.');
          const binaryString = atob(BT3_WASM_CORE_BASE64);
          const binary = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) binary[i] = binaryString.charCodeAt(i);
          const result = await WebAssembly.instantiate(binary, {});
          const exports = result.instance.exports;
          if (!exports.memory || !exports.bt3_wasm_alloc || !exports.bt3_wasm_reset)
            throw new Error('ABI del core BT3 WASM incompleta.');
          this.wasmCoreState = 'loaded';
          return { exports, memory: exports.memory };
        })().catch(error => {
          this.wasmCoreState = 'fallback-js';
          this.wasmCoreError = error && error.message ? error.message : String(error);
          console.warn('[BT3 Web Modder] Core C/WASM non disponibile; uso il parser JavaScript:', this.wasmCoreError);
          return null;
        });
      }
      return this.wasmCorePromise;
    }
    wasmAlloc(core, size) {
      const n = Math.max(1, Number(size) >>> 0);
      const ptr = core.exports.bt3_wasm_alloc(n) >>> 0;
      const required = ptr + n;
      const current = core.memory.buffer.byteLength;
      if (required > current) {
        const pages = Math.ceil((required - current) / 65536);
        try { core.memory.grow(pages); }
        catch (_) { throw new Error('Memoria WASM insufficiente per il buffer richiesto.'); }
      }
      return ptr;
    }
    async wasmParseArchive(type, tableBytes, archiveSize) {
      const core = await this.loadWasmCore();
      if (!core) return null;
      const e = core.exports, memory = core.memory;
      e.bt3_wasm_reset();
      try {
        const input = this.wasmAlloc(core, tableBytes.length);
        new Uint8Array(memory.buffer, input, tableBytes.length).set(tableBytes);
        const info = this.wasmAlloc(core, 8);
        const entry = this.wasmAlloc(core, 12);
        const name = this.wasmAlloc(core, 33);
        const dv = new DataView(memory.buffer);
        let status = 0;
        if (type === 'PAK') status = e.bt3_pak_validate(input, archiveSize, info);
        else if (type === 'AFS') status = e.bt3_afs_validate(input, archiveSize, info);
        else if (type === 'AFL') status = e.bt3_afl_validate(input, archiveSize, info);
        else return null;
        if (status !== 0) throw new Error(type + ' C core status ' + status + '.');
        const count = dv.getUint32(info, true);
        const tableEnd = dv.getUint32(info + 4, true);
        if (type === 'AFL') {
          const names = [];
          for (let i = 0; i < count; i++) {
            const rc = e.bt3_afl_entry_name(input, archiveSize, i, name, 33);
            if (rc !== 0) throw new Error('AFL name decode status ' + rc + '.');
            const raw = new Uint8Array(memory.buffer, name, 33);
            let end = raw.indexOf(0);
            if (end < 0) end = raw.length;
            names.push(new TextDecoder('ascii').decode(raw.subarray(0, end)).trim());
          }
          return { type, count, tableEnd, names };
        }
        const entries = [];
        for (let i = 0; i < count; i++) {
          const rc = type === 'PAK'
            ? e.bt3_pak_entry_info(input, archiveSize, i, entry)
            : e.bt3_afs_entry_info(input, archiveSize, i, entry);
          if (rc !== 0) throw new Error(type + ' entry ' + i + ' C core status ' + rc + '.');
          entries.push({ index: i, offset: dv.getUint32(entry, true), size: dv.getUint32(entry + 4, true), valid: new Uint8Array(memory.buffer, entry + 8, 1)[0] !== 0 });
        }
        return { type, count, tableEnd, entries };
      } finally {
        e.bt3_wasm_reset();
      }
    }
    async wasmInspectTexFile(bytes) {
      const core = await this.loadWasmCore();
      if (!core) throw new Error('Core C/WASM non disponibile.');
      const e = core.exports, memory = core.memory;
      e.bt3_wasm_reset();
      try {
        const input = this.wasmAlloc(core, bytes.length);
        new Uint8Array(memory.buffer, input, bytes.length).set(bytes);
        const header = this.wasmAlloc(core, 8);
        const out = this.wasmAlloc(core, 64);
        const rc = e.bt3_texfile_validate(input, bytes.length, header);
        if (rc !== 0) throw new Error('TexFile C core status ' + rc + '.');
        const dv = new DataView(memory.buffer);
        const count = dv.getUint32(header, true), entriesOffset = dv.getUint32(header + 4, true);
        const entries = [];
        for (let i = 0; i < count; i++) {
          const erc = e.bt3_texfile_entry_info(input, bytes.length, i, out);
          if (erc !== 0) throw new Error('TexEntry ' + i + ' C core status ' + erc + '.');
          const w = Array.from({ length: 16 }, (_, j) => dv.getUint32(out + j * 4, true));
          entries.push({ index: i, pixelOffset: w[0], clutOffset: w[1], pixelSize: w[2], clutSize: w[3],
            tbpStep: w[4], cbpStep: w[5], pixelBlt: w[6], clutBlt: w[7], tbpOffset: w[8], cbpOffset: w[9],
            tex0Low: w[10], tex0High: w[11], storageWidth: w[12], storageHeight: w[13], psm: w[14], flags: w[15] });
        }
        return { entryCount: count, entriesOffset, entries, source: 'C/WASM' };
      } finally { e.bt3_wasm_reset(); }
    }
    async wasmScanModelVif(bytes) {
      const core = await this.loadWasmCore();
      if (!core) throw new Error('Core C/WASM non disponibile.');
      const e = core.exports, memory = core.memory;
      e.bt3_wasm_reset();
      try {
        const input = this.wasmAlloc(core, bytes.length);
        new Uint8Array(memory.buffer, input, bytes.length).set(bytes);
        const out = this.wasmAlloc(core, 12);
        const rc = e.bt3_model_vif_scan(input, bytes.length, out);
        if (rc !== 0) throw new Error('VIF scan C core status ' + rc + '.');
        const dv = new DataView(memory.buffer);
        return { referenceCount: dv.getUint32(out, true), minTBP: dv.getUint32(out + 4, true), minCBP: dv.getUint32(out + 8, true), source: 'C/WASM' };
      } finally { e.bt3_wasm_reset(); }
    }
    async wasmRebaseModelVif(bytes, params) {
      const core = await this.loadWasmCore();
      if (!core) throw new Error('Core C/WASM non disponibile.');
      const e = core.exports, memory = core.memory;
      e.bt3_wasm_reset();
      try {
        const input = this.wasmAlloc(core, bytes.length);
        new Uint8Array(memory.buffer, input, bytes.length).set(bytes);
        const out = this.wasmAlloc(core, 12);
        const rc = e.bt3_model_vif_rebase(input, bytes.length, params.tbp, params.cbp, params.tbp2, params.cbp2, 0xFFFFFFFF, 0xFFFFFFFF, out);
        if (rc !== 0) throw new Error('VIF rebase C core status ' + rc + '.');
        const dv = new DataView(memory.buffer);
        return { bytes: new Uint8Array(memory.buffer, input, bytes.length).slice(),
          referenceCount: dv.getUint32(out, true), minTBP: dv.getUint32(out + 4, true), minCBP: dv.getUint32(out + 8, true), source: 'C/WASM' };
      } finally { e.bt3_wasm_reset(); }
    }
    installPluginAPI() {
      const api = Object.freeze({ apiVersion:'1.0.0', host:'BT3 Web Modder',
        registerPlugin: plugin => this.registerPlugin(plugin), unregisterPlugin: id => this.unregisterPlugin(id),
        getContext: () => this.getPluginContext(), getEntryBlob: index => this.getPluginEntryBlob(index),
        replaceEntry: (index, blob) => this.pluginReplaceEntry(index, blob),
        downloadArchive: filename => this.pluginDownloadArchive(filename),
        subscribe: (event, callback) => this.subscribePluginEvent(event, callback) });
      try { Object.defineProperty(globalThis, 'BT3WebModderPluginAPI', {value:api, configurable:true, enumerable:false, writable:false}); }
      catch (_) { globalThis.BT3WebModderPluginAPI = api; }
    }
    registerPlugin(plugin) {
      if (!plugin || typeof plugin !== 'object') throw new TypeError('Plugin descriptor must be an object.');
      const id=String(plugin.id||'').trim();
      if (!/^[a-z0-9][a-z0-9._-]{1,63}$/i.test(id)) throw new Error('Plugin id must be 2–64 characters: letters, numbers, dot, underscore or hyphen.');
      if (this.plugins.has(id)) throw new Error('Plugin id already registered: '+id);
      if (typeof plugin.onOpen !== 'function') throw new TypeError('Plugin must provide onOpen(context).');
      const record=Object.freeze({id,name:String(plugin.name||id),version:String(plugin.version||'1.0.0'),
        supports:typeof plugin.supports==='function'?plugin.supports:()=>true,onOpen:plugin.onOpen,events:plugin.events&&typeof plugin.events==='object'?plugin.events:{}});
      this.plugins.set(id,record); this.emitPluginEvent('plugin-registered',{id,name:record.name,version:record.version}); this.render();
      return ()=>this.unregisterPlugin(id);
    }
    unregisterPlugin(id) {
      const removed=this.plugins.delete(String(id));
      if(removed){this.emitPluginEvent('plugin-unregistered',{id:String(id)});this.render();}
      return removed;
    }
    subscribePluginEvent(event,callback) {
      if(typeof callback!=='function') throw new TypeError('Event listener must be a function.');
      const key=String(event); if(!this.pluginListeners.has(key)) this.pluginListeners.set(key,new Set());
      const set=this.pluginListeners.get(key); set.add(callback); return ()=>set.delete(callback);
    }
    emitPluginEvent(event,detail={}) {
      const payload=Object.freeze({event,timestamp:Date.now(),...detail});
      for(const callback of this.pluginListeners.get(event)||[]) { try{callback(payload);}catch(error){console.error('[BT3 Web Modder plugin event]',event,error);} }
      const method='on'+event.split('-').map(part=>part.charAt(0).toUpperCase()+part.slice(1)).join('');
      for(const plugin of this.plugins.values()) if(typeof plugin.events[event]==='function') { try{plugin.events[event](payload);}catch(error){console.error('[BT3 Web Modder plugin]',plugin.id,error);} }
    }
    getPluginContext(index=this.selectedIndex) {
      const i=Math.floor(Number(index)),entry=this.entries[i];
      return Object.freeze({apiVersion:'1.0.0',archiveType:this.archiveType,archiveName:this.archiveName,archiveSize:this.afs?.size||0,
        entryCount:this.entries.length,selectedIndex:this.selectedIndex,
        entry:entry?Object.freeze({index:i,name:this.names[i]||`elemento_${i}.bin`,offset:entry.offset,size:entry.size,valid:!!entry.valid}):null,
        getEntryBlob:n=>this.getPluginEntryBlob(n),replaceEntry:(n,blob)=>this.pluginReplaceEntry(n,blob),
        downloadArchive:filename=>this.pluginDownloadArchive(filename),setStatus:message=>{this.set(message);this.render();}});
    }
    async getPluginEntryBlob(index=this.selectedIndex) {
      const i=Math.floor(Number(index)),entry=this.entries[i];
      if(!this.afs||!entry||!entry.valid||entry.isDirectory) throw new Error('Archive entry is not available.');
      if(this.archiveType==='ISO') throw new Error('Generic plugin entry access currently supports AFS and PAK, not ISO directory records.');
      return this.afs.slice(entry.offset,entry.offset+entry.size,'application/octet-stream');
    }
    async pluginReplaceEntry(index,blob) {
      const i=Math.floor(Number(index));
      if(!this.afs||!['AFS','PAK'].includes(this.archiveType)) throw new Error('Plugin replacement supports only loaded AFS or PAK archives.');
      if(!(blob instanceof Blob)) blob=new Blob([blob],{type:'application/octet-stream'});
      const previousNames=this.names.slice();
      const rebuilt=await this.rebuildArchiveBlob(this.archiveType,this.afs,this.entries,i,blob);
      const parsed=this.archiveType==='PAK'?await this.parsePAKBlob(rebuilt,this.archiveName):await this.parseAFSBlob(rebuilt,this.archiveName);
      if(parsed.entries.length!==this.entries.length||parsed.entries.some(entry=>!entry.valid)) throw new Error('Rebuilt archive validation failed.');
      this.afs=rebuilt;this.entries=parsed.entries;
      this.names=previousNames.length===parsed.entries.length && previousNames.some(Boolean) ? previousNames : parsed.names;
      this.qrsCache.clear();this.qrsPreview=null;
      this.set(`Plugin replacement validated: entry ${i}, ${blob.size.toLocaleString()} bytes.`);
      this.emitPluginEvent('entry-replaced',{index:i,name:this.names[i],size:blob.size,archiveType:this.archiveType});this.render();
      return Object.freeze({index:i,name:this.names[i],size:blob.size,archiveSize:rebuilt.size});
    }
    pluginDownloadArchive(filename) {
      if(!this.afs) throw new Error('No archive is loaded.');
      const fallback=(this.archiveName||'BT3_Web_Modder_archive').replace(/\.(pak|afs)$/i,'')+'_plugin_edited.'+this.archiveType.toLowerCase();
      const safe=this.clean(filename||fallback);this.download(this.afs,safe);return safe;
    }
    async runPlugin(id) {
      const plugin=this.plugins.get(String(id));if(!plugin)return;
      const context=this.getPluginContext();
      try{if(!plugin.supports(context))return;this.set('Plugin: '+plugin.name);this.render();await plugin.onOpen(context);
        this.emitPluginEvent('plugin-opened',{id:plugin.id,name:plugin.name,entryIndex:context.entry?.index??-1});
      }catch(error){this.set(`Plugin ${plugin.name} failed: ${error?.message||error}`);console.error('[BT3 Web Modder plugin]',plugin.id,error);}
      this.render();
    }
    translations = {
      it: {
        'Waiting for an AFS or PAK archive.':'In attesa di un archivio AFS o PAK.', 'Download each file immediately':'Scarica subito ogni file', 'Download collected files':'Scarica file raccolti', 'Load AFS archive':'Carica archivio AFS','Load PAK archive':'Carica archivio PAK','Open archive in selected entry':'Apri archivio nella voce selezionata','Back to previous archive':'Torna all’archivio precedente','Load AFL name index':'Carica indice nomi AFL','Open archive explorer':'Apri esplora archivio','Create new AFS from ZIP archive':'Crea nuovo AFS da archivio ZIP/RAR/7Z','Extract file at index [INDEX]':'Estrai file con indice [INDEX]','Search for file named [NAME]':'Cerca file chiamato [NAME]','AFL name at index [INDEX]':'Nome AFL con indice [INDEX]','File size at index [INDEX]':'Dimensione file con indice [INDEX]','Number of files in archive':'Numero file nell’archivio','Index of last search result':'Indice dell’ultimo risultato di ricerca','Complete file list as JSON':'Elenco completo dei file in JSON','Load AFS archive (legacy)':'Carica archivio AFS (legacy)','Load AFL name index (legacy)':'Carica indice nomi AFL (legacy)','Number of AFS files':'Numero file AFS','File name at index [I]':'Nome file all’indice [I]','File size at index [I]':'Dimensione file all’indice [I]','File offset at index [I]':'Offset file all’indice [I]','Search for name containing [Q]':'Cerca nome contenente [Q]','Search result index':'Indice risultato ricerca','Export file at index [I]':'Esporta file all’indice [I]','Export TXT index':'Esporta indice TXT','Export CSV index':'Esporta indice CSV','Export archive as ZIP':'Esporta archivio in formato ZIP','Replace file at index [I] with local file':'Sostituisci file all’indice [I] con file locale','BT3 Web Modder status':'Stato BT3 Web Modder','Replace selected AFS or PAK entry with a local file':'Sostituisci la voce AFS o PAK selezionata con un file locale','Analyze selected TexFile metadata':'Analizza i metadati TexFile selezionati','TexFile metadata as JSON':'Metadati TexFile in JSON','Scan selected model VIF stream':'Analizza lo stream VIF del modello selezionato','Model VIF scan as JSON':'Analisi VIF del modello in JSON','Rebase selected VIF TBP [TBP] CBP [CBP] TBP2 [TBP2] CBP2 [CBP2]':'Ricalcola VIF selezionato TBP [TBP] CBP [CBP] TBP2 [TBP2] CBP2 [CBP2]','Archive diagnostics':'Diagnostica archivio','Search name or entry':'Cerca nome o elemento','Close':'Chiudi','NAME / ENTRY                         TYPE / DETAILS':'NOME / ELEMENTO                         TIPO / DETTAGLI','Open AFS':'Apri AFS','Open PAK':'Apri PAK','Open selected':'Apri selezionato','Back':'Indietro','Extract selected':'Estrai selezionato','Export ZIP':'Esporta ZIP','Create AFS from ZIP':'Crea AFS da ZIP/RAR/7Z','No file selected.':'Nessun file selezionato.','Selection cancelled.':'Selezione annullata.'
      },
      en: {
        'Waiting for an AFS or PAK archive.':'Waiting for an ISO, AFS or PAK file.', 'Download each file immediately':'Download each file immediately', 'Download collected files':'Download collected files',
        'Create new AFS from ZIP archive':'Create new AFS from ZIP/RAR/7Z archive',
        'Create AFS from ZIP':'Create AFS from ZIP/RAR/7Z',
        'Open ISO image':'Open BT3 ISO image',
        'Analyze selected TexFile metadata':'Analyze selected TexFile metadata',
        'Replace selected AFS or PAK entry with a local file':'Replace selected AFS or PAK entry with a local file',
        'TexFile metadata as JSON':'TexFile metadata as JSON',
        'Scan selected model VIF stream':'Scan selected model VIF stream',
        'Model VIF scan as JSON':'Model VIF scan as JSON',
        'Rebase selected VIF TBP [TBP] CBP [CBP] TBP2 [TBP2] CBP2 [CBP2]':'Rebase selected VIF TBP [TBP] CBP [CBP] TBP2 [TBP2] CBP2 [CBP2]',
        'Palette mismatch':'Palette mismatch',
        'The imported PNG palette differs from the original game palette. Continue by mapping its colors to the original palette? The original palette will not be changed.':'The imported PNG palette differs from the original game palette. Continue by mapping its colors to the original palette? The original palette will not be changed.',
        'Continue with original palette':'Continue with original palette',
        'Cancel':'Cancel',
        'Folder':'Folder',
        'ISO file':'ISO file'
      },
      es: {
        'Waiting for an AFS or PAK archive.':'Esperando un archivo AFS o PAK.','Load AFS archive':'Cargar archivo AFS','Load PAK archive':'Cargar archivo PAK','Open archive in selected entry':'Abrir archivo dentro de la entrada seleccionada','Back to previous archive':'Volver al archivo anterior','Load AFL name index':'Cargar índice de nombres AFL','Open archive explorer':'Abrir explorador de archivos','Create new AFS from ZIP archive':'Crear un AFS desde ZIP/RAR/7Z','Extract file at index [INDEX]':'Extraer archivo con índice [INDEX]','Search for file named [NAME]':'Buscar archivo llamado [NAME]','AFL name at index [INDEX]':'Nombre AFL con índice [INDEX]','File size at index [INDEX]':'Tamaño del archivo con índice [INDEX]','Number of files in archive':'Número de archivos en el archivo','Index of last search result':'Índice del último resultado de búsqueda','Complete file list as JSON':'Lista completa de archivos en JSON','Load AFS archive (legacy)':'Cargar archivo AFS (legacy)','Load AFL name index (legacy)':'Cargar índice AFL (legacy)','Number of AFS files':'Número de archivos AFS','File name at index [I]':'Nombre del archivo en el índice [I]','File size at index [I]':'Tamaño del archivo en el índice [I]','File offset at index [I]':'Desplazamiento del archivo en el índice [I]','Search for name containing [Q]':'Buscar nombre que contenga [Q]','Search result index':'Índice del resultado de búsqueda','Export file at index [I]':'Exportar archivo con índice [I]','Export TXT index':'Exportar índice TXT','Export CSV index':'Exportar índice CSV','Export archive as ZIP':'Exportar archivo como ZIP','Replace file at index [I] with local file':'Reemplazar archivo con índice [I] por un archivo local','BT3 Web Modder status':'Estado de BT3 Web Modder','Archive diagnostics':'Diagnóstico del archivo','Search name or entry':'Buscar nombre o elemento','Close':'Cerrar','NAME / ENTRY                         TYPE / DETAILS':'NOMBRE / ELEMENTO                         TIPO / DETALLES','Open AFS':'Abrir AFS','Open PAK':'Abrir PAK','Open selected':'Abrir seleccionado','Back':'Atrás','Extract selected':'Extraer seleccionado','Export ZIP':'Exportar ZIP','Create AFS from ZIP':'Crear AFS desde ZIP/RAR/7Z','No file selected.':'No se seleccionó ningún archivo.','Selection cancelled.':'Selección cancelada.'
      },
      pt: {
        'Waiting for an AFS or PAK archive.':'Aguardando um arquivo AFS ou PAK.','Load AFS archive':'Carregar arquivo AFS','Load PAK archive':'Carregar arquivo PAK','Open archive in selected entry':'Abrir arquivo dentro da entrada selecionada','Back to previous archive':'Voltar ao arquivo anterior','Load AFL name index':'Carregar índice de nomes AFL','Open archive explorer':'Abrir explorador de arquivos','Create new AFS from ZIP archive':'Criar novo AFS a partir de arquivo ZIP','Extract file at index [INDEX]':'Extrair arquivo no índice [INDEX]','Search for file named [NAME]':'Procurar arquivo chamado [NAME]','AFL name at index [INDEX]':'Nome AFL no índice [INDEX]','File size at index [INDEX]':'Tamanho do arquivo no índice [INDEX]','Number of files in archive':'Número de arquivos no arquivo','Index of last search result':'Índice do último resultado da pesquisa','Complete file list as JSON':'Lista completa de arquivos em JSON','Load AFS archive (legacy)':'Carregar arquivo AFS (legacy)','Load AFL name index (legacy)':'Carregar índice AFL (legacy)','Number of AFS files':'Número de arquivos AFS','File name at index [I]':'Nome do arquivo no índice [I]','File size at index [I]':'Tamanho do arquivo no índice [I]','File offset at index [I]':'Deslocamento do arquivo no índice [I]','Search for name containing [Q]':'Procurar nome contendo [Q]','Search result index':'Índice do resultado da pesquisa','Export file at index [I]':'Exportar arquivo no índice [I]','Export TXT index':'Exportar índice TXT','Export CSV index':'Exportar índice CSV','Export archive as ZIP':'Exportar arquivo como ZIP','Replace file at index [I] with local file':'Substituir arquivo no índice [I] por arquivo local','BT3 Web Modder status':'Estado do BT3 Web Modder','Archive diagnostics':'Diagnóstico do arquivo','Search name or entry':'Pesquisar nome ou item','Close':'Fechar','NAME / ENTRY                         TYPE / DETAILS':'NOME / ITEM                         TIPO / DETALHES','Open AFS':'Abrir AFS','Open PAK':'Abrir PAK','Open selected':'Abrir selecionado','Back':'Voltar','Extract selected':'Extrair selecionado','Export ZIP':'Exportar ZIP','Create AFS from ZIP':'Criar AFS a partir de ZIP/RAR/7Z','No file selected.':'Nenhum arquivo selecionado.','Selection cancelled.':'Seleção cancelada.'
      },
      uk: {
        'Waiting for an AFS or PAK archive.':'Очікування архіву AFS або PAK.','Load AFS archive':'Завантажити архів AFS','Load PAK archive':'Завантажити архів PAK','Open archive in selected entry':'Відкрити архів у вибраному елементі','Back to previous archive':'Повернутися до попереднього архіву','Load AFL name index':'Завантажити індекс назв AFL','Open archive explorer':'Відкрити оглядач архіву','Create new AFS from ZIP archive':'Створити AFS із ZIP/RAR/7Z','Extract file at index [INDEX]':'Витягти файл з індексом [INDEX]','Search for file named [NAME]':'Знайти файл із назвою [NAME]','AFL name at index [INDEX]':'Назва AFL з індексом [INDEX]','File size at index [INDEX]':'Розмір файлу з індексом [INDEX]','Number of files in archive':'Кількість файлів в архіві','Index of last search result':'Індекс останнього результату пошуку','Complete file list as JSON':'Повний список файлів у JSON','Load AFS archive (legacy)':'Завантажити архів AFS (legacy)','Load AFL name index (legacy)':'Завантажити індекс AFL (legacy)','Number of AFS files':'Кількість файлів AFS','File name at index [I]':'Назва файлу з індексом [I]','File size at index [I]':'Розмір файлу з індексом [I]','File offset at index [I]':'Зміщення файлу з індексом [I]','Search for name containing [Q]':'Шукати назву, що містить [Q]','Search result index':'Індекс результату пошуку','Export file at index [I]':'Експортувати файл з індексом [I]','Export TXT index':'Експортувати індекс TXT','Export CSV index':'Експортувати індекс CSV','Export archive as ZIP':'Експортувати архів у ZIP','Replace file at index [I] with local file':'Замінити файл з індексом [I] локальним файлом','BT3 Web Modder status':'Стан BT3 Web Modder','Archive diagnostics':'Діагностика архіву','Search name or entry':'Шукати назву або елемент','Close':'Закрити','NAME / ENTRY                         TYPE / DETAILS':'НАЗВА / ЕЛЕМЕНТ                         ТИП / ДЕТАЛІ','Open AFS':'Відкрити AFS','Open PAK':'Відкрити PAK','Open selected':'Відкрити вибране','Back':'Назад','Extract selected':'Витягти вибране','Export ZIP':'Експортувати ZIP','Create AFS from ZIP':'Створити AFS із ZIP/RAR/7Z','No file selected.':'Файл не вибрано.','Selection cancelled.':'Вибір скасовано.'
      },
      ru: {
        'Waiting for an AFS or PAK archive.':'Ожидание архива AFS или PAK.','Load AFS archive':'Загрузить архив AFS','Load PAK archive':'Загрузить архив PAK','Open archive in selected entry':'Открыть архив в выбранной записи','Back to previous archive':'Вернуться к предыдущему архиву','Load AFL name index':'Загрузить индекс имён AFL','Open archive explorer':'Открыть обозреватель архива','Create new AFS from ZIP archive':'Создать AFS из ZIP/RAR/7Z','Extract file at index [INDEX]':'Извлечь файл с индексом [INDEX]','Search for file named [NAME]':'Найти файл с именем [NAME]','AFL name at index [INDEX]':'Имя AFL с индексом [INDEX]','File size at index [INDEX]':'Размер файла с индексом [INDEX]','Number of files in archive':'Количество файлов в архиве','Index of last search result':'Индекс последнего результата поиска','Complete file list as JSON':'Полный список файлов в JSON','Load AFS archive (legacy)':'Загрузить архив AFS (legacy)','Load AFL name index (legacy)':'Загрузить индекс AFL (legacy)','Number of AFS files':'Количество файлов AFS','File name at index [I]':'Имя файла с индексом [I]','File size at index [I]':'Размер файла с индексом [I]','File offset at index [I]':'Смещение файла с индексом [I]','Search for name containing [Q]':'Искать имя, содержащее [Q]','Search result index':'Индекс результата поиска','Export file at index [I]':'Экспортировать файл с индексом [I]','Export TXT index':'Экспортировать индекс TXT','Export CSV index':'Экспортировать индекс CSV','Export archive as ZIP':'Экспортировать архив в ZIP','Replace file at index [I] with local file':'Заменить файл с индексом [I] локальным файлом','BT3 Web Modder status':'Состояние BT3 Web Modder','Archive diagnostics':'Диагностика архива','Search name or entry':'Поиск имени или записи','Close':'Закрыть','NAME / ENTRY                         TYPE / DETAILS':'ИМЯ / ЗАПИСЬ                         ТИП / ДЕТАЛИ','Open AFS':'Открыть AFS','Open PAK':'Открыть PAK','Open selected':'Открыть выбранное','Back':'Назад','Extract selected':'Извлечь выбранное','Export ZIP':'Экспортировать ZIP','Create AFS from ZIP':'Создать AFS из ZIP/RAR/7Z','No file selected.':'Файл не выбран.','Selection cancelled.':'Выбор отменён.'
      }
    };
    t(key) { return (this.translations[this.lang] && this.translations[this.lang][key]) || (this.translations.en && this.translations.en[key]) || key; }
    setLanguage(lang) {
      if (!['it','es','pt','en','uk','ru'].includes(lang)) return;
      this.lang = lang;
      try { localStorage.setItem('bt3webmodder.language', lang); } catch (_) {}
      if (this.panel) { this.panel.remove(); this.panel = null; this.createPanel(); this.panel.style.display = 'flex'; this.render(); }
    }
    // BPE di BT3: header {rawSize, packSize}, poi blocchi con dizionario a 256 simboli.
    // La logica segue sys/bpe.c (Bpe_Decode) del decompilato statico.
    decodeBpeBytes(input) {
      const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
      if (bytes.length < 10) throw new Error('Blocco BPE troppo corto.');
      const head = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const rawSize = head.getUint32(0, true);
      const packSize = head.getUint32(4, true);
      if (!rawSize || rawSize > 512 * 1024 * 1024 || packSize < 2 || packSize > bytes.length - 8)
        throw new Error('Header BPE non valido o dimensioni fuori limite.');
      const inputEnd = 8 + packSize;
      const output = new Uint8Array(rawSize);
      let ip = 8, op = 0, blocks = 0;
      while (ip < inputEnd) {
        if (++blocks > 100000) throw new Error('Numero blocchi BPE non plausibile.');
        let count = bytes[ip++];
        const left = new Uint8Array(256);
        const right = new Uint8Array(256);
        for (let i = 0; i < 256; i++) left[i] = i;
        let c = 0;
        for (;;) {
          if (count > 127) { c += count - 127; count = 0; }
          if (c === 256) break;
          if (c > 256) throw new Error('Dizionario BPE fuori limite.');
          for (let i = 0; i <= count; i++, c++) {
            if (c >= 256 || ip >= inputEnd) throw new Error('Dizionario BPE troncato.');
            left[c] = bytes[ip++];
            if (c !== left[c]) {
              if (ip >= inputEnd) throw new Error('Dizionario BPE troncato.');
              right[c] = bytes[ip++];
            }
          }
          if (c === 256) break;
          if (ip >= inputEnd) throw new Error('Dizionario BPE incompleto.');
          count = bytes[ip++];
        }
        if (ip + 2 > inputEnd) throw new Error('Dimensione blocco BPE mancante.');
        const blockSize = (bytes[ip++] << 8) | bytes[ip++];
        let remaining = blockSize;
        const stack = new Uint16Array(256);
        let sp = 0;
        for (;;) {
          let code;
          if (sp) code = stack[--sp];
          else {
            if (remaining === 0) break;
            remaining--;
            if (ip >= inputEnd) throw new Error('Dati compressi BPE troncati.');
            code = bytes[ip++];
          }
          if (left[code] === code) {
            if (op >= rawSize) throw new Error('Il blocco BPE supera la dimensione dichiarata.');
            output[op++] = code;
          } else {
            if (sp + 2 > stack.length) throw new Error('Stack BPE oltre il limite del decoder originale.');
            stack[sp++] = right[code];
            stack[sp++] = left[code];
          }
        }
      }
      if (ip !== inputEnd || op !== rawSize) throw new Error(`BPE incompleto: ${op}/${rawSize} byte decodificati.`);
      return output;
    }
    encodeBpeBytes(input) {
      const raw = input instanceof Uint8Array ? input : new Uint8Array(input);
      if (raw.length > 0xffffffff) throw new Error('File troppo grande per l’header BPE.');
      const blockMax = 0x7fff; // blockSize è s16 nel decoder C originale.
      const blockCount = Math.max(1, Math.ceil(raw.length / blockMax));
      const packSize = raw.length + blockCount * 260;
      const out = new Uint8Array(8 + packSize);
      const dv = new DataView(out.buffer);
      dv.setUint32(0, raw.length, true);
      dv.setUint32(4, packSize, true);
      let ip = 8, offset = 0;
      for (let block = 0; block < blockCount; block++) {
        const length = Math.min(blockMax, raw.length - offset);
        // Dizionario identità: ogni simbolo si espande in sé stesso.
        out[ip++] = 127;
        for (let i = 0; i < 128; i++) out[ip++] = i;
        out[ip++] = 127;
        for (let i = 128; i < 256; i++) out[ip++] = i;
        out[ip++] = (length >>> 8) & 255;
        out[ip++] = length & 255;
        if (length) { out.set(raw.subarray(offset, offset + length), ip); ip += length; }
        offset += length;
      }
      if (ip !== out.length) throw new Error('Errore interno nella costruzione del blocco BPE.');
      return out;
    }
    isLikelyPakBytes(bytes) {
      if (!bytes || bytes.length < 8) return false;
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const n = dv.getUint32(0, true);
      if (!n || n > 100000 || 4 + (n + 1) * 4 > bytes.length) return false;
      const offsets = new Array(n + 1);
      for (let i = 0; i <= n; i++) offsets[i] = dv.getUint32(4 + i * 4, true);
      if (offsets[0] < 4 + (n + 1) * 4 || offsets[0] % 16) return false;
      for (let i = 0; i < offsets.length; i++) if (offsets[i] > bytes.length || (i && offsets[i] < offsets[i - 1])) return false;
      return offsets[n] <= bytes.length;
    }
    isLikelyArchiveBytes(bytes) {
      if (!bytes || bytes.length < 8) return false;
      if (bytes[0] === 65 && bytes[1] === 70 && bytes[2] === 83 && bytes[3] === 0) return true;
      return this.isLikelyPakBytes(bytes);
    }
    unwrapBpeBytes(input, maxDepth = 4) {
      let bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
      let depth = 0;
      while (depth < maxDepth) {
        let decoded;
        try { decoded = this.decodeBpeBytes(bytes); } catch (_) { break; }
        if (!this.isLikelyArchiveBytes(decoded)) break;
        bytes = decoded; depth++;
      }
      return { bytes, depth };
    }
    wrapBpeBytes(input, depth = 0) {
      let bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
      for (let i = 0; i < depth; i++) bytes = this.encodeBpeBytes(bytes);
      return bytes;
    }
    async rebuildArchiveBlob(type, sourceBlob, entries, index, entryBytes) {
      if (!sourceBlob || !entries[index]) throw new Error('Archivio o voce annidata non disponibili.');
      if (entries.some(e => !e.valid)) throw new Error('L’archivio contiene voci non valide: ricostruzione annullata.');
      const valid = entries.filter(e => e.valid).sort((a,b)=>a.offset-b.offset);
      let previousEnd = 0;
      for (const e of valid) {
        if (e.offset < previousEnd || e.size > sourceBlob.size - e.offset) throw new Error('Voci archivio sovrapposte o fuori dai limiti.');
        previousEnd = e.offset + e.size;
      }
      const n = entries.length;
      if (!n) throw new Error('Archivio vuoto.');
      const replacementBlob = entryBytes instanceof Blob ? entryBytes : new Blob([entryBytes], {type:'application/octet-stream'});
      // When the stored entry length is unchanged, patch only its byte range. This preserves
      // every original offset, alignment gap, embedded AFS metadata byte and total archive size.
      if (replacementBlob.size === entries[index].size) {
        return new Blob([
          sourceBlob.slice(0, entries[index].offset),
          replacementBlob,
          sourceBlob.slice(entries[index].offset + entries[index].size)
        ], {type:'application/octet-stream'});
      }
      if (type === 'PAK') {
        const tableEnd = 4 + (n + 1) * 4;
        let cursor = Math.ceil(tableEnd / 16) * 16;
        const offsets = new Array(n + 1), records = [];
        for (let i = 0; i < n; i++) {
          cursor = Math.ceil(cursor / 16) * 16;
          const size = i === index ? replacementBlob.size : entries[i].size;
          if (cursor > 0xffffffff || size > 0xffffffff || cursor + size > 0x100000000) throw new Error('Limite offset/dimensione PAK superato.');
          offsets[i] = cursor;
          records.push({ offset:cursor, size, data:i === index ? replacementBlob : sourceBlob.slice(entries[i].offset, entries[i].offset + entries[i].size) });
          cursor += size;
        }
        offsets[n] = cursor;
        const header = new Uint8Array(tableEnd), dv = new DataView(header.buffer);
        dv.setUint32(0, n, true);
        for (let i = 0; i <= n; i++) dv.setUint32(4 + i * 4, offsets[i], true);
        const parts = [header]; let out = tableEnd;
        for (const rec of records) { if (rec.offset > out) parts.push(new Uint8Array(rec.offset - out)); parts.push(rec.data); out = rec.offset + rec.size; }
        return new Blob(parts, { type:'application/octet-stream' });
      }
      if (type === 'AFS') {
        const tableEnd = 8 + (n + 1) * 8;
        let cursor = Math.ceil(tableEnd / 2048) * 2048;
        const header = new Uint8Array(tableEnd), dv = new DataView(header.buffer);
        header.set([65, 70, 83, 0]); dv.setUint32(4, n, true);
        const records = [];
        for (let i = 0; i < n; i++) {
          const size = i === index ? replacementBlob.size : entries[i].size;
          cursor = Math.ceil(cursor / 2048) * 2048;
          if (cursor > 0xffffffff || size > 0xffffffff || cursor + size > 0x100000000) throw new Error('Limite offset/dimensione AFS superato.');
          records.push({ offset:cursor, size, data:i === index ? replacementBlob : sourceBlob.slice(entries[i].offset, entries[i].offset + entries[i].size) });
          dv.setUint32(8 + i * 8, cursor, true); dv.setUint32(12 + i * 8, size, true);
          cursor += size;
        }
        const oldHeaderTail=await sourceBlob.slice(8+n*8,16+n*8).arrayBuffer();
        let oldMetadataOffset=0,oldMetadataSize=0;
        if(oldHeaderTail.byteLength===8) {
          const oldTailView=new DataView(oldHeaderTail);
          oldMetadataOffset=oldTailView.getUint32(0,true); oldMetadataSize=oldTailView.getUint32(4,true);
        } else if(oldHeaderTail.byteLength!==0) {
          throw new Error('Embedded AFS metadata pointer is truncated.');
        }
        let metadataBlob=null, metadataOffset=0;
        if (oldMetadataOffset || oldMetadataSize) {
          if (!oldMetadataOffset || !oldMetadataSize || oldMetadataOffset>sourceBlob.size || oldMetadataSize>sourceBlob.size-oldMetadataOffset)
            throw new Error('Embedded AFS metadata pointer is malformed; refusing to drop it during rebuild.');
          const overlaps=entries.some(e=>e.valid && e.offset<oldMetadataOffset+oldMetadataSize && e.offset+e.size>oldMetadataOffset);
          if (overlaps) throw new Error('Embedded AFS metadata overlaps an entry; refusing to discard or corrupt it.');
          const metadataBytes=new Uint8Array(await sourceBlob.slice(oldMetadataOffset,oldMetadataOffset+oldMetadataSize).arrayBuffer());
          // CRI AFS filename TOC records are 48 bytes: 32-byte name + 12-byte timestamp + 4-byte size.
          // Update the trailing size only when it agrees with the original entry size; other variants remain untouched.
          if (metadataBytes.length>=n*48) {
            const mdv=new DataView(metadataBytes.buffer,metadataBytes.byteOffset,metadataBytes.byteLength);
            for(let i=0;i<n;i++) {
              const sizeField=i*48+44;
              if(mdv.getUint32(sizeField,true)===entries[i].size)
                mdv.setUint32(sizeField,i===index?replacementBlob.size:entries[i].size,true);
            }
          }
          metadataBlob=new Blob([metadataBytes],{type:'application/octet-stream'});
          metadataOffset=cursor;
          if (metadataOffset>0xffffffff) throw new Error('AFS metadata offset exceeds 32-bit range.');
          dv.setUint32(8+n*8,metadataOffset,true); dv.setUint32(12+n*8,metadataBlob.size,true);
        } else {
          dv.setUint32(8+n*8,0,true); dv.setUint32(12+n*8,0,true);
        }
        const parts = [header]; let out = tableEnd;
        for (const rec of records) { if (rec.offset > out) parts.push(new Uint8Array(rec.offset - out)); parts.push(rec.data); out = rec.offset + rec.size; }
        if (metadataBlob) { if (metadataOffset > out) parts.push(new Uint8Array(metadataOffset-out)); parts.push(metadataBlob); }
        return new Blob(parts, { type:'application/octet-stream' });
      }
      throw new Error('Tipo archivio non supportato per la ricostruzione.');
    }
    getInfo() {
      return { id:'bt3webmodder', name:'BT3 Web Modder', color1:'#365b83', color2:'#294766', color3:'#1d344b',
        blocks:[
          {opcode:'chooseISO',blockType:Scratch.BlockType.COMMAND,text:this.t('Open ISO image')},
          {opcode:'chooseAFS',blockType:Scratch.BlockType.COMMAND,text:this.t('Load AFS archive')},
          {opcode:'choosePAK',blockType:Scratch.BlockType.COMMAND,text:this.t('Load PAK archive')},
          {opcode:'openNestedArchive',blockType:Scratch.BlockType.COMMAND,text:this.t('Open archive in selected entry')},
          {opcode:'backArchive',blockType:Scratch.BlockType.COMMAND,text:this.t('Back to previous archive')},
          {opcode:'chooseAFL',blockType:Scratch.BlockType.COMMAND,text:this.t('Load AFL name index')},
          {opcode:'openExplorer',blockType:Scratch.BlockType.COMMAND,text:this.t('Open archive explorer')},
          {opcode:'createAFSFromZIP',blockType:Scratch.BlockType.COMMAND,text:this.t('Create new AFS from ZIP archive')},
          {opcode:'extract',blockType:Scratch.BlockType.COMMAND,text:this.t('Extract file at index [INDEX]'),arguments:{INDEX:{type:Scratch.ArgumentType.NUMBER,defaultValue:0}}},
          {opcode:'searchExact',blockType:Scratch.BlockType.COMMAND,text:this.t('Search for file named [NAME]'),arguments:{NAME:{type:Scratch.ArgumentType.STRING,defaultValue:'resident_effect.pak'}}},
          {opcode:'getName',blockType:Scratch.BlockType.REPORTER,text:this.t('AFL name at index [INDEX]'),arguments:{INDEX:{type:Scratch.ArgumentType.NUMBER,defaultValue:0}}},
          {opcode:'getSize',blockType:Scratch.BlockType.REPORTER,text:this.t('File size at index [INDEX]'),arguments:{INDEX:{type:Scratch.ArgumentType.NUMBER,defaultValue:0}}},
          {opcode:'getCount',blockType:Scratch.BlockType.REPORTER,text:this.t('Number of files in archive')},
          {opcode:'getSearchResult',blockType:Scratch.BlockType.REPORTER,text:this.t('Index of last search result')},
          {opcode:'getList',blockType:Scratch.BlockType.REPORTER,text:this.t('Complete file list as JSON')},
          {opcode:'loadAFS',blockType:Scratch.BlockType.COMMAND,text:this.t('Load AFS archive (legacy)')},
          {opcode:'loadAFL',blockType:Scratch.BlockType.COMMAND,text:this.t('Load AFL name index (legacy)')},
          {opcode:'count',blockType:Scratch.BlockType.REPORTER,text:this.t('Number of AFS files')},
          {opcode:'name',blockType:Scratch.BlockType.REPORTER,text:this.t('File name at index [I]'),arguments:{I:{type:Scratch.ArgumentType.NUMBER,defaultValue:0}}},
          {opcode:'size',blockType:Scratch.BlockType.REPORTER,text:this.t('File size at index [I]'),arguments:{I:{type:Scratch.ArgumentType.NUMBER,defaultValue:0}}},
          {opcode:'offset',blockType:Scratch.BlockType.REPORTER,text:this.t('File offset at index [I]'),arguments:{I:{type:Scratch.ArgumentType.NUMBER,defaultValue:0}}},
          {opcode:'search',blockType:Scratch.BlockType.COMMAND,text:this.t('Search for name containing [Q]'),arguments:{Q:{type:Scratch.ArgumentType.STRING,defaultValue:'.pak'}}},
          {opcode:'result',blockType:Scratch.BlockType.REPORTER,text:this.t('Search result index')},
          {opcode:'exportOne',blockType:Scratch.BlockType.COMMAND,text:this.t('Export file at index [I]'),arguments:{I:{type:Scratch.ArgumentType.NUMBER,defaultValue:0}}},
          {opcode:'txt',blockType:Scratch.BlockType.COMMAND,text:this.t('Export TXT index')},
          {opcode:'csv',blockType:Scratch.BlockType.COMMAND,text:this.t('Export CSV index')},
          {opcode:'zip',blockType:Scratch.BlockType.COMMAND,text:this.t('Export archive as ZIP')},
          {opcode:'replace',blockType:Scratch.BlockType.COMMAND,text:this.t('Replace file at index [I] with local file'),arguments:{I:{type:Scratch.ArgumentType.NUMBER,defaultValue:0}}},
          {opcode:'replaceSelectedEntry',blockType:Scratch.BlockType.COMMAND,text:this.t('Replace selected AFS or PAK entry with a local file')},
          {opcode:'inspectTexFile',blockType:Scratch.BlockType.COMMAND,text:this.t('Analyze selected TexFile metadata')},
          {opcode:'getTexFileInfo',blockType:Scratch.BlockType.REPORTER,text:this.t('TexFile metadata as JSON')},
          {opcode:'scanModelVif',blockType:Scratch.BlockType.COMMAND,text:this.t('Scan selected model VIF stream')},
          {opcode:'getModelVifInfo',blockType:Scratch.BlockType.REPORTER,text:this.t('Model VIF scan as JSON')},
          {opcode:'rebaseModelVif',blockType:Scratch.BlockType.COMMAND,text:this.t('Rebase selected VIF TBP [TBP] CBP [CBP] TBP2 [TBP2] CBP2 [CBP2]'),arguments:{TBP:{type:Scratch.ArgumentType.NUMBER,defaultValue:0},CBP:{type:Scratch.ArgumentType.NUMBER,defaultValue:0},TBP2:{type:Scratch.ArgumentType.NUMBER,defaultValue:0},CBP2:{type:Scratch.ArgumentType.NUMBER,defaultValue:0}}},
          {opcode:'state',blockType:Scratch.BlockType.REPORTER,text:this.t('BT3 Web Modder status')}
        ]};
    }
    chooseISO(){return this.loadISO();}
    set(s){this.status=String(s);}
    pick(accept='*/*') {
      return new Promise((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = accept;
        Object.assign(input.style, {
          position: 'fixed',
          left: '8px',
          top: '8px',
          width: '2px',
          height: '2px',
          opacity: '0.02',
          zIndex: '2147483647'
        });
        document.body.appendChild(input);

        let completed = false;
        const finish = (callback, value) => {
          if (completed) return;
          completed = true;
          input.remove();
          callback(value);
        };

        input.addEventListener('change', () => {
          const file = input.files && input.files[0];
          if (file) finish(resolve, file);
          else finish(reject, new Error('Nessun file selezionato.'));
        }, { once: true });

        input.addEventListener('cancel', () => {
          finish(reject, new Error('Selezione annullata.'));
        }, { once: true });

        try {
          if (typeof input.showPicker === 'function') {
            input.showPicker();
          } else {
            input.click();
          }
        } catch (error) {
          try {
            input.click();
          } catch (secondError) {
            finish(reject, secondError);
          }
        }
      });
    }
    async readBlobChunk(blob, offset, length) {
      if (!blob || typeof blob.slice !== 'function') throw new TypeError('A Blob source is required.');
      if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) || offset < 0 || length < 0 || offset + length > blob.size)
        throw new RangeError('Requested byte range is outside the file.');
      return new Uint8Array(await blob.slice(offset, offset + length).arrayBuffer());
    }
    readIsoRecord(bytes, localOffset, absoluteOffset, sourceSize=this.afs?.size||0, allowRootIdentifier=false) {
      if (localOffset < 0 || localOffset >= bytes.length) return null;
      const recordLength=bytes[localOffset];
      if (!recordLength) return null;
      if (recordLength < 34 || localOffset + recordLength > bytes.length) throw new Error('Invalid ISO9660 directory record.');
      const r=bytes.subarray(localOffset,localOffset+recordLength);
      const v=new DataView(r.buffer,r.byteOffset,r.byteLength);
      const nameLength=r[32];
      if (33 + nameLength > recordLength) throw new Error('Truncated ISO9660 file identifier.');
      if (nameLength===1 && (r[33]===0 || r[33]===1)) {
        if (!(allowRootIdentifier && r[33]===0)) return null;
      }
      const rawName=(allowRootIdentifier && nameLength===1 && r[33]===0) ? '/' : new TextDecoder('ascii').decode(r.subarray(33,33+nameLength));
      const name=rawName.replace(/;\d+$/,'').replace(/\.$/,'').trim();
      if (!name) return null;
      const extAttrLength=r[1];
      const extentLE=v.getUint32(2,true), extentBE=v.getUint32(6,false);
      const sizeLE=v.getUint32(10,true), sizeBE=v.getUint32(14,false);
      if (extentLE!==extentBE || sizeLE!==sizeBE) throw new Error('ISO9660 dual-endian fields do not match.');
      const extentLba=extentLE+extAttrLength;
      const offset=extentLba*2048;
      const isDirectory=(r[25]&2)!==0;
      const interleaved=(r[26]!==0 || r[27]!==0);
      const multiExtent=(r[25]&0x80)!==0;
      return {name,offset,size:sizeLE,extentLba,recordExtentLba:extentLE,extAttrLength,flags:r[25],isDirectory,interleaved,multiExtent,
        directoryRecordOffset:absoluteOffset+localOffset,directoryRecordLength:recordLength,
        valid:Number.isSafeInteger(offset)&&offset<=sourceSize&&sizeLE<=sourceSize-offset&&!interleaved&&!multiExtent,
        allocationBytes:Math.ceil(sizeLE/2048)*2048};
    }
    async parseISOHeader(blob) {
      if (!blob || blob.size < 17*2048) throw new Error('The selected file is too small to be a PS2 ISO image.');
      let pvd=null, terminator=false;
      for (let sector=16;sector<80;sector++) {
        const b=await this.readBlobChunk(blob,sector*2048,2048);
        const id=String.fromCharCode(...b.subarray(1,6));
        if (id!=='CD001' || b[6]!==1) break;
        if (b[0]===1 && !pvd) pvd={sector,bytes:b};
        if (b[0]===255) {terminator=true;break;}
      }
      if (!pvd) throw new Error('ISO9660 Primary Volume Descriptor not found at sector 16+.');
      const root=this.readIsoRecord(pvd.bytes,156,pvd.sector*2048,blob.size,true);
      if (!root || !root.isDirectory || !root.valid) throw new Error('ISO9660 root directory record is invalid.');
      const pv=new DataView(pvd.bytes.buffer,pvd.bytes.byteOffset,pvd.bytes.byteLength);
      const volumeSectorsLE=pv.getUint32(80,true), volumeSectorsBE=pv.getUint32(84,false);
      if (volumeSectorsLE!==volumeSectorsBE) throw new Error('ISO9660 volume-size fields do not match.');
      if (!volumeSectorsLE || volumeSectorsLE*2048>blob.size) throw new Error('ISO9660 volume size exceeds the selected image.');
      let udfAnchorPresent=false;
      if (blob.size >= 257*2048) {
        const anchor=await this.readBlobChunk(blob,256*2048,2048);
        const anchorView=new DataView(anchor.buffer,anchor.byteOffset,anchor.byteLength);
        udfAnchorPresent=anchorView.getUint16(0,true)===2 && anchorView.getUint16(2,true)===2;
      }
      return {pvdSector:pvd.sector,pvdOffset:pvd.sector*2048,root,volumeSectors:volumeSectorsLE,
        udfAnchorPresent,descriptorTerminatorFound:terminator,sectorSize:2048};
    }
    async readISODirectory(dirEntry) {
      if (!dirEntry || !dirEntry.isDirectory || !dirEntry.valid) throw new Error('The selected ISO directory is invalid.');
      const out=[]; const chunkSize=64*1024; let pos=0;
      while (pos<dirEntry.size) {
        const take=Math.min(chunkSize,dirEntry.size-pos);
        const bytes=await this.readBlobChunk(this.afs,dirEntry.offset+pos,take);
        let p=0;
        while (p<bytes.length) {
          const recordLength=bytes[p];
          if (recordLength===0) {
            const absoluteInDirectory=pos+p;
            const nextSector=(Math.floor(absoluteInDirectory/2048)+1)*2048;
            p=Math.min(bytes.length,Math.max(p+1,nextSector-pos));
            continue;
          }
          if (p+recordLength>bytes.length) throw new Error('ISO9660 directory record crosses the read-window boundary.');
          if (((pos+p)%2048)+recordLength>2048) throw new Error('ISO9660 directory record crosses a sector boundary.');
          const entry=this.readIsoRecord(bytes,p,dirEntry.offset+pos,this.afs.size,false);
          if (entry) { entry.index=out.length; entry.parentDirectory=dirEntry.name||'/'; out.push(entry); }
          p+=recordLength;
        }
        pos+=take;
      }
      // Put directories first, then assign indices after sorting so names[] and entries[] stay aligned.
      out.sort((a,b)=>Number(b.isDirectory)-Number(a.isDirectory));
      return out.map((e,i)=>({...e,index:i}));
    }
    async loadISO() {
      try {
        let file=null, handle=null;
        if (typeof window.showOpenFilePicker==='function') {
          try {
            const handles=await window.showOpenFilePicker({multiple:false,types:[{description:'PlayStation 2 disc image',accept:{'application/octet-stream':['.iso']}}]});
            handle=handles&&handles[0]||null;
            if (handle) file=await handle.getFile();
          } catch (pickerError) {
            if (pickerError && pickerError.name==='AbortError') return;
            // Some embedded browsers expose the API but block it in frames; fall back to a File input.
          }
        }
        if (!file) file=await this.pick('.iso,application/octet-stream');
        const info=await this.parseISOHeader(file);
        info.fileName=file.name||'BT3.iso';
        this.afs=file; this.afl=null; this.isoInfo=info; this.isoNeedsDownload=false; this.isoFileHandle=handle; this.isoDirectoryStack=[];
        const root={...info.root,index:-1,name:'/',valid:true};
        this.entries=await this.readISODirectory(root);
        this.names=this.entries.map(e=>e.name);
        this.archiveType='ISO'; this.archiveName=file.name; this.archiveStack=[];
        this.selectedIndex=-1; this.searchResultIndex=-1; this.qrsCache.clear(); this.qrsPreview=null;
        this.set(`ISO opened: ${file.name} · ISO9660 · ${this.entries.length} root entries · ${info.udfAnchorPresent?'UDF anchor detected':'no UDF anchor detected'}.`);
        this.render();
      } catch(error) { this.set('ISO open failed: '+error.message); this.render(); }
    }
    async openSelectedISOEntry() {
      const entry=this.entries[this.selectedIndex];
      if (!entry || !entry.valid || !this.afs) { this.set('Select a valid ISO entry.'); this.render(); return; }
      if (entry.isDirectory) {
        this.isoDirectoryStack.push({entries:this.entries,names:this.names,archiveName:this.archiveName,selectedIndex:this.selectedIndex});
        this.entries=await this.readISODirectory(entry); this.names=this.entries.map(e=>e.name);
        this.archiveName=(this.archiveName==='/'?'':this.archiveName+'/')+entry.name;
        this.selectedIndex=-1; this.searchResultIndex=-1; this.qrsCache.clear(); this.qrsPreview=null;
        this.set(`ISO directory opened: ${entry.name} · ${this.entries.length} entries.`); this.render(); return;
      }
      const rawBlob=this.afs.slice(entry.offset,entry.offset+entry.size);
      let parsed=null, childBlob=rawBlob, compressionDepth=0, failure='';
      try { parsed=await this.parseAFSBlob(rawBlob,entry.name); } catch(error) { failure=error.message; }
      if (!parsed) { try { parsed=await this.parsePAKBlob(rawBlob,entry.name); } catch(error) { failure=error.message; } }
      if (!parsed) {
        if (rawBlob.size>256*1024*1024) throw new Error('Compressed ISO entry exceeds the 256 MiB safety limit for BPE decoding.');
        const stored=new Uint8Array(await rawBlob.arrayBuffer());
        const unwrapped=this.unwrapBpeBytes(stored); compressionDepth=unwrapped.depth;
        if (compressionDepth) {
          childBlob=new Blob([unwrapped.bytes],{type:'application/octet-stream'});
          try { parsed=await this.parseAFSBlob(childBlob,entry.name); } catch(error) { failure=error.message; }
          if (!parsed) { try { parsed=await this.parsePAKBlob(childBlob,entry.name); } catch(error) { failure=error.message; } }
        }
      }
      if (!parsed) throw new Error(`Selected ISO file is not a recognized AFS/PAK archive. ${failure}`);
      this.archiveStack.push({kind:'ISO_FILE',afs:this.afs,afl:this.afl,entries:this.entries,names:this.names,
        archiveType:'ISO',archiveName:this.archiveName,selectedIndex:this.selectedIndex,searchResultIndex:this.searchResultIndex,
        childIndex:this.selectedIndex,childCompressionDepth:compressionDepth,isoEntry:entry,isoInfo:this.isoInfo,
        isoDirectoryStack:this.isoDirectoryStack,isoFileHandle:this.isoFileHandle});
      this.afs=childBlob; this.afl=null; this.entries=parsed.entries; this.names=parsed.names;
      this.archiveType=parsed.type; this.archiveName=entry.name; this.selectedIndex=-1; this.searchResultIndex=-1;
      this.qrsCache.clear(); this.qrsPreview=null;
      this.set(`${parsed.type} opened from ISO: ${entry.name} · ${parsed.entries.length} entries${compressionDepth?` · BPE depth ${compressionDepth}`:''}.`);
      this.render();
    }
    async patchISOFile(sourceBlob, isoEntry, replacementBlob, isoInfo) {
      if (!isoInfo || !isoEntry || isoEntry.isDirectory || !isoEntry.valid) throw new Error('ISO file reference is not writable.');
      if (!Number.isSafeInteger(isoEntry.directoryRecordOffset) || !Number.isSafeInteger(isoEntry.directoryRecordLength) ||
          isoEntry.directoryRecordOffset+isoEntry.directoryRecordLength>sourceBlob.size) throw new Error('ISO directory record reference is invalid.');
      const record=await this.readBlobChunk(sourceBlob,isoEntry.directoryRecordOffset,isoEntry.directoryRecordLength);
      if (record.length<18 || record[0]!==record.length) throw new Error('ISO directory record could not be verified.');
      const view=new DataView(record.buffer,record.byteOffset,record.byteLength);
      const allocated=Math.ceil(isoEntry.size/2048)*2048;
      if (isoEntry.directoryRecordOffset < isoEntry.offset+allocated && isoEntry.directoryRecordOffset+isoEntry.directoryRecordLength > isoEntry.offset)
        throw new Error('ISO metadata record overlaps the file data allocation.');
      const inPlace=replacementBlob.size<=allocated && isoEntry.offset+allocated<=sourceBlob.size;
      this.isoNeedsDownload=!inPlace;
      let targetLba=isoEntry.extentLba;
      let appendOffset=null;
      if (!inPlace) {
        appendOffset=Math.ceil(sourceBlob.size/2048)*2048;
        targetLba=appendOffset/2048;
        if (targetLba>0xffffffff || replacementBlob.size>0xffffffff) throw new Error('ISO9660 32-bit extent/size limit exceeded.');
      }
      const recordExtentLba=targetLba-(isoEntry.extAttrLength||0);
      view.setUint32(2,recordExtentLba,true); view.setUint32(6,recordExtentLba,false);
      view.setUint32(10,replacementBlob.size,true); view.setUint32(14,replacementBlob.size,false);
      const patches=[{offset:isoEntry.directoryRecordOffset,bytes:record}];
      this.isoWritePatches=null;
      if (!inPlace) {
        const pvd=await this.readBlobChunk(sourceBlob,isoInfo.pvdOffset,2048);
        const newVolumeSectors=Math.ceil((appendOffset+replacementBlob.size)/2048);
        const pv=new DataView(pvd.buffer,pvd.byteOffset,pvd.byteLength);
        pv.setUint32(80,newVolumeSectors,true); pv.setUint32(84,newVolumeSectors,false);
        patches.push({offset:isoInfo.pvdOffset+80,bytes:pvd.slice(80,88)});
        if (isoInfo.udfAnchorPresent) patches.push({offset:256*2048,bytes:new Uint8Array(2048)});
      }
      patches.sort((a,b)=>a.offset-b.offset);
      const parts=[]; let cursor=0;
      for (const patch of patches) {
        if (patch.offset<cursor) throw new Error('ISO metadata patches overlap.');
        if (patch.offset>cursor) parts.push(sourceBlob.slice(cursor,patch.offset));
        parts.push(patch.bytes); cursor=patch.offset+patch.bytes.length;
      }
      if (cursor<sourceBlob.size) parts.push(sourceBlob.slice(cursor));
      if (inPlace) {
        const dataPadding=allocated-replacementBlob.size;
        // Replace the original sector allocation; untouched ISO ranges remain lazy Blob slices.
        const patchedMetadata=new Blob(parts,{type:'application/octet-stream'});
        // Metadata blob has the original length. Recompose it with the replacement at the original extent.
        const metaBefore=patchedMetadata.slice(0,isoEntry.offset);
        const metaAfter=patchedMetadata.slice(isoEntry.offset+allocated);
        const dataParts=[replacementBlob]; if(dataPadding) dataParts.push(new Uint8Array(dataPadding));
        const paddedReplacement=new Blob(dataParts,{type:'application/octet-stream'});
        this.isoWritePatches=[
          {offset:isoEntry.offset,data:paddedReplacement},
          {offset:isoEntry.directoryRecordOffset,data:new Blob([record],{type:'application/octet-stream'})}
        ];
        return new Blob([metaBefore,paddedReplacement,metaAfter],{type:'application/octet-stream'});
      }
      const gap=appendOffset-sourceBlob.size;
      const appendParts=[]; if(gap) appendParts.push(new Uint8Array(gap)); appendParts.push(replacementBlob);
      const tailPad=(2048-(replacementBlob.size%2048))%2048; if(tailPad) appendParts.push(new Uint8Array(tailPad));
      return new Blob([...parts,...appendParts],{type:'application/octet-stream'});
    }
    async writeOrDownloadISO(blob, filename, handle) {
      if (handle && !this.isoNeedsDownload && Array.isArray(this.isoWritePatches) && this.isoWritePatches.length && typeof handle.createWritable==='function') {
        let writable=null;
        try {
          let permission='granted';
          if (typeof handle.queryPermission==='function') permission=await handle.queryPermission({mode:'readwrite'});
          if (permission!=='granted' && typeof handle.requestPermission==='function') permission=await handle.requestPermission({mode:'readwrite'});
          if (permission==='granted') {
            writable=await handle.createWritable({keepExistingData:true});
            for (const patch of [...this.isoWritePatches].sort((a,b)=>a.offset-b.offset)) {
              await writable.write({type:'write',position:patch.offset,data:patch.data});
            }
            await writable.close();
            this.isoWritePatches=null;
            this.set(`ISO patched in place: ${filename} · only changed ranges were written.`); return true;
          }
        } catch(error) {
          if (writable && typeof writable.abort==='function') { try { await writable.abort(); } catch(_) {} }
          this.set(`Direct ISO patch unavailable: ${error.message}. A patched copy will be downloaded.`);
        }
      }
      this.download(blob,filename); this.isoWritePatches=null;
      this.set(`Patched ISO downloaded: ${filename} · ${blob.size.toLocaleString()} bytes.`); return false;
    }
    async loadAFS(){try{
      const f=await this.pick('.afs,application/octet-stream');
      const parsed=await this.parseAFSBlob(f,f.name);
      this.entries=parsed.entries; this.names=parsed.names;
      this.afs=f; this.afl=null; this.archiveType='AFS'; this.archiveName=f.name; this.archiveStack=[];
      this.emitPluginEvent('archive-loaded',{archiveType:'AFS',archiveName:f.name,entryCount:this.entries.length,size:f.size});
      this.isoInfo=null; this.isoDirectoryStack=[]; this.isoFileHandle=null; this.selectedIndex=-1;
      this.searchResultIndex=-1;this.qrsCache.clear();this.qrsPreview=null;this.set(`AFS loaded: ${parsed.entries.length} entries (${f.name}).`); this.render();
    }catch(e){this.set('AFS error: '+e.message);}}
    async parseAFSBlob(blob, label='archivio AFS') {
      const h = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
      if (h.length < 8 || h[0] !== 65 || h[1] !== 70 || h[2] !== 83 || h[3] !== 0) {
        throw Error('Firma AFS non valida.');
      }
      const n = new DataView(h.buffer).getUint32(4, true);
      if (!n || n > 65536) throw Error('AFS entry count is invalid.');
      const entriesEnd = 8 + n * 8;
      if (!Number.isSafeInteger(entriesEnd) || entriesEnd > blob.size) throw Error('AFS entry table is truncated.');
      const hasMetadataPair = entriesEnd + 8 <= blob.size;
      const tableBytes = new Uint8Array(await blob.slice(8, entriesEnd + (hasMetadataPair ? 8 : 0)).arrayBuffer());
      const d = new DataView(tableBytes.buffer, tableBytes.byteOffset, tableBytes.byteLength);
      let entries = null;
      try {
        const cInput = new Uint8Array(entriesEnd);
        cInput.set(h, 0);
        cInput.set(tableBytes.subarray(0, n * 8), 8);
        const cParsed = await this.wasmParseArchive('AFS', cInput, blob.size);
        if (cParsed && cParsed.entries.length === n) entries = cParsed.entries;
      } catch (error) { this.wasmCoreError = error && error.message ? error.message : String(error); }
      if (!entries) entries = Array.from({length:n}, (_, i) => {
        const offset = d.getUint32(i * 8, true), size = d.getUint32(i * 8 + 4, true);
        return {index:i, offset, size, valid:offset <= blob.size && size <= blob.size - offset};
      });
      let metadataOffset=0, metadataSize=0;
      if (hasMetadataPair) { metadataOffset=d.getUint32(n*8,true); metadataSize=d.getUint32(n*8+4,true); }
      const metadataValid = metadataOffset>0 && metadataSize>0 && metadataOffset<=blob.size && metadataSize<=blob.size-metadataOffset &&
        metadataOffset>=entriesEnd+8 && !entries.some(e=>e.valid && e.offset<metadataOffset+metadataSize && e.offset+e.size>metadataOffset);
      const names=entries.map((e,i)=>`file_${String(i).padStart(4,'0')}.bin`);
      if(metadataValid && metadataSize>=n*48) {
        const toc=new Uint8Array(await blob.slice(metadataOffset,metadataOffset+n*48).arrayBuffer());
        const decoder=new TextDecoder('ascii');
        for(let i=0;i<n;i++) {
          const nameBytes=toc.subarray(i*48,i*48+32);
          const end=nameBytes.indexOf(0);
          const name=decoder.decode(end<0?nameBytes:nameBytes.subarray(0,end)).trim();
          if(name) names[i]=name;
        }
      }
      // The trailing AFS pointer describes the filename/date TOC. Keep it byte-for-byte when rebuilding.
      return {type:'AFS', entries, names, label,
        metadataOffset:metadataValid?metadataOffset:0, metadataSize:metadataValid?metadataSize:0,
        hasMetadataPair};
    }
    async parsePAKBlob(blob, label='archivio PAK') {
      if (blob.size < 8) throw Error('File troppo corto per un PAK.');
      const h = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
      const n = new DataView(h.buffer).getUint32(0, true);
      if (!n || n > 1000000) throw Error('Numero di voci PAK non plausibile.');
      const tableEnd = 4 + (n + 1) * 4;
      if (!Number.isSafeInteger(tableEnd) || tableEnd > blob.size) throw Error('Tabella offset PAK incompleta.');
      const rawBytes = new Uint8Array(await blob.slice(4, tableEnd).arrayBuffer());
      const raw = new DataView(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);
      const cInput = new Uint8Array(tableEnd);
      cInput.set(h, 0); cInput.set(rawBytes, 4);
      try {
        const cParsed = await this.wasmParseArchive('PAK', cInput, blob.size);
        if (cParsed && cParsed.entries.length === n) {
          return {type:'PAK', entries:cParsed.entries, names:cParsed.entries.map((e,i)=>`elemento_${String(i).padStart(4,'0')}.bin`), label, parser:'C/WASM'};
        }
      } catch (error) { this.wasmCoreError = error && error.message ? error.message : String(error); }
      const offsets = Array.from({length:n+1}, (_,i)=>raw.getUint32(i*4, true));
      if (offsets[0] < tableEnd) throw Error('Il primo offset PAK precede la fine della tabella.');
      if (offsets[0] % 16 !== 0) throw Error('Allineamento iniziale PAK non riconosciuto (attesi multipli di 16).');
      for (let i=0;i<offsets.length;i++) {
        if (offsets[i] > blob.size) throw Error('Offset PAK fuori dal file.');
        if (i && offsets[i] < offsets[i-1]) throw Error('Tabella offset PAK non monotona.');
      }
      const entries = Array.from({length:n}, (_,i)=>({
        index:i, offset:offsets[i], size:offsets[i+1]-offsets[i], valid:true
      }));
      return {type:'PAK', entries, names:entries.map((e,i)=>`elemento_${String(i).padStart(4,'0')}.bin`), label};
    }
    // Mapping entry-by-entry from SpikeSoft ZS3/resources/txt/ZS3/paklist.txt (resident_battle_param, 213 entries).
    getResidentBattleParamNames() {
      return ["common_shader.dbt", "common_002_.dat", "common_animation_info.dat", "com_think.bin", "common_camera_info.dat", "common_audio_info.dat", "common_combo_info.dat", "common_character_info.dat", "common_009_.dat", "common_010_.dat", "common_011_.dat", "ginyu_body_data/camera_win.cma", "ginyu_body_data/animation_modifiers.dat", "ginyu_body_data/cv_lips_JP/cv_500_jp.lps", "ginyu_body_data/cv_lips_JP/cv_501_jp.lps", "ginyu_body_data/cv_lips_JP/cv_502_jp.lps", "ginyu_body_data/cv_lips_JP/cv_503_jp.lps", "ginyu_body_data/cv_lips_JP/cv_504_jp.lps", "ginyu_body_data/cv_lips_JP/cv_505_jp.lps", "ginyu_body_data/cv_lips_JP/cv_506_jp.lps", "ginyu_body_data/cv_lips_JP/cv_507_jp.lps", "ginyu_body_data/cv_lips_JP/cv_508_jp.lps", "ginyu_body_data/cv_lips_JP/cv_509_jp.lps", "ginyu_body_data/cv_lips_JP/cv_510_jp.lps", "ginyu_body_data/cv_lips_JP/cv_511_jp.lps", "ginyu_body_data/cv_lips_JP/cv_512_jp.lps", "ginyu_body_data/cv_lips_JP/cv_513_jp.lps", "ginyu_body_data/cv_lips_JP/cv_514_jp.lps", "ginyu_body_data/cv_lips_JP/cv_515_jp.lps", "ginyu_body_data/cv_lips_JP/cv_516_jp.lps", "ginyu_body_data/cv_lips_JP/cv_517_jp.lps", "ginyu_body_data/cv_lips_JP/cv_518_jp.lps", "ginyu_body_data/cv_lips_JP/cv_519_jp.lps", "ginyu_body_data/cv_lips_JP/cv_520_jp.lps", "ginyu_body_data/cv_lips_JP/cv_521_jp.lps", "ginyu_body_data/cv_lips_JP/cv_522_jp.lps", "ginyu_body_data/cv_lips_JP/cv_523_jp.lps", "ginyu_body_data/cv_lips_JP/cv_524_jp.lps", "ginyu_body_data/cv_lips_JP/cv_525_jp.lps", "ginyu_body_data/cv_lips_JP/cv_526_jp.lps", "ginyu_body_data/cv_lips_JP/cv_527_jp.lps", "ginyu_body_data/cv_lips_JP/cv_528_jp.lps", "ginyu_body_data/cv_lips_JP/cv_529_jp.lps", "ginyu_body_data/cv_lips_JP/cv_530_jp.lps", "ginyu_body_data/cv_lips_JP/cv_531_jp.lps", "ginyu_body_data/cv_lips_JP/cv_532_jp.lps", "ginyu_body_data/cv_lips_JP/cv_533_jp.lps", "ginyu_body_data/cv_lips_JP/cv_534_jp.lps", "ginyu_body_data/cv_lips_JP/cv_535_jp.lps", "ginyu_body_data/cv_lips_JP/cv_536_jp.lps", "ginyu_body_data/cv_lips_JP/cv_537_jp.lps", "ginyu_body_data/cv_lips_JP/cv_538_jp.lps", "ginyu_body_data/cv_lips_JP/cv_539_jp.lps", "ginyu_body_data/cv_lips_JP/cv_540_jp.lps", "ginyu_body_data/cv_lips_JP/cv_541_jp.lps", "ginyu_body_data/cv_lips_JP/cv_542_jp.lps", "ginyu_body_data/cv_lips_JP/cv_543_jp.lps", "ginyu_body_data/cv_lips_JP/cv_544_jp.lps", "ginyu_body_data/cv_lips_JP/cv_545_jp.lps", "ginyu_body_data/cv_lips_JP/cv_546_jp.lps", "ginyu_body_data/cv_lips_JP/cv_547_jp.lps", "ginyu_body_data/cv_lips_JP/cv_548_jp.lps", "ginyu_body_data/cv_lips_JP/cv_549_jp.lps", "ginyu_body_data/cv_lips_JP/cv_550_jp.lps", "ginyu_body_data/cv_lips_JP/cv_551_jp.lps", "ginyu_body_data/cv_lips_JP/cv_552_jp.lps", "ginyu_body_data/cv_lips_JP/cv_553_jp.lps", "ginyu_body_data/cv_lips_JP/cv_554_jp.lps", "ginyu_body_data/cv_lips_JP/cv_555_jp.lps", "ginyu_body_data/cv_lips_JP/cv_556_jp.lps", "ginyu_body_data/cv_lips_JP/cv_557_jp.lps", "ginyu_body_data/cv_lips_JP/cv_558_jp.lps", "ginyu_body_data/cv_lips_JP/cv_559_jp.lps", "ginyu_body_data/cv_lips_JP/cv_560_jp.lps", "ginyu_body_data/cv_lips_JP/cv_561_jp.lps", "ginyu_body_data/cv_lips_JP/cv_562_jp.lps", "ginyu_body_data/cv_lips_JP/cv_563_jp.lps", "ginyu_body_data/cv_lips_JP/cv_564_jp.lps", "ginyu_body_data/cv_lips_JP/cv_565_jp.lps", "ginyu_body_data/cv_lips_JP/cv_566_jp.lps", "ginyu_body_data/cv_lips_JP/cv_567_jp.lps", "ginyu_body_data/cv_lips_JP/cv_568_jp.lps", "ginyu_body_data/cv_lips_JP/cv_569_jp.lps", "ginyu_body_data/cv_lips_JP/cv_570_jp.lps", "ginyu_body_data/cv_lips_JP/cv_571_jp.lps", "ginyu_body_data/cv_lips_JP/cv_572_jp.lps", "ginyu_body_data/cv_lips_JP/cv_573_jp.lps", "ginyu_body_data/cv_lips_JP/cv_574_jp.lps", "ginyu_body_data/cv_lips_JP/cv_575_jp.lps", "ginyu_body_data/cv_lips_JP/cv_576_jp.lps", "ginyu_body_data/cv_lips_JP/cv_577_jp.lps", "ginyu_body_data/cv_lips_JP/cv_578_jp.lps", "ginyu_body_data/cv_lips_JP/cv_579_jp.lps", "ginyu_body_data/cv_lips_JP/cv_580_jp.lps", "ginyu_body_data/cv_lips_JP/cv_581_jp.lps", "ginyu_body_data/cv_lips_JP/cv_582_jp.lps", "ginyu_body_data/cv_lips_JP/cv_583_jp.lps", "ginyu_body_data/cv_lips_JP/cv_584_jp.lps", "ginyu_body_data/cv_lips_JP/cv_585_jp.lps", "ginyu_body_data/cv_lips_JP/cv_586_jp.lps", "ginyu_body_data/cv_lips_JP/cv_587_jp.lps", "ginyu_body_data/cv_lips_JP/cv_588_jp.lps", "ginyu_body_data/cv_lips_JP/cv_589_jp.lps", "ginyu_body_data/cv_lips_JP/cv_590_jp.lps", "ginyu_body_data/cv_lips_JP/cv_591_jp.lps", "ginyu_body_data/cv_lips_JP/cv_592_jp.lps", "ginyu_body_data/cv_lips_JP/cv_593_jp.lps", "ginyu_body_data/cv_lips_JP/cv_594_jp.lps", "ginyu_body_data/cv_lips_JP/cv_595_jp.lps", "ginyu_body_data/cv_lips_JP/cv_596_jp.lps", "ginyu_body_data/cv_lips_JP/cv_597_jp.lps", "ginyu_body_data/cv_lips_JP/cv_598_jp.lps", "ginyu_body_data/cv_lips_JP/cv_599_jp.lps", "ginyu_body_data/cv_lips_US/cv_500_us.lps", "ginyu_body_data/cv_lips_US/cv_501_us.lps", "ginyu_body_data/cv_lips_US/cv_502_us.lps", "ginyu_body_data/cv_lips_US/cv_503_us.lps", "ginyu_body_data/cv_lips_US/cv_504_us.lps", "ginyu_body_data/cv_lips_US/cv_505_us.lps", "ginyu_body_data/cv_lips_US/cv_506_us.lps", "ginyu_body_data/cv_lips_US/cv_507_us.lps", "ginyu_body_data/cv_lips_US/cv_508_us.lps", "ginyu_body_data/cv_lips_US/cv_509_us.lps", "ginyu_body_data/cv_lips_US/cv_510_us.lps", "ginyu_body_data/cv_lips_US/cv_511_us.lps", "ginyu_body_data/cv_lips_US/cv_512_us.lps", "ginyu_body_data/cv_lips_US/cv_513_us.lps", "ginyu_body_data/cv_lips_US/cv_514_us.lps", "ginyu_body_data/cv_lips_US/cv_515_us.lps", "ginyu_body_data/cv_lips_US/cv_516_us.lps", "ginyu_body_data/cv_lips_US/cv_517_us.lps", "ginyu_body_data/cv_lips_US/cv_518_us.lps", "ginyu_body_data/cv_lips_US/cv_519_us.lps", "ginyu_body_data/cv_lips_US/cv_520_us.lps", "ginyu_body_data/cv_lips_US/cv_521_us.lps", "ginyu_body_data/cv_lips_US/cv_522_us.lps", "ginyu_body_data/cv_lips_US/cv_523_us.lps", "ginyu_body_data/cv_lips_US/cv_524_us.lps", "ginyu_body_data/cv_lips_US/cv_525_us.lps", "ginyu_body_data/cv_lips_US/cv_526_us.lps", "ginyu_body_data/cv_lips_US/cv_527_us.lps", "ginyu_body_data/cv_lips_US/cv_528_us.lps", "ginyu_body_data/cv_lips_US/cv_529_us.lps", "ginyu_body_data/cv_lips_US/cv_530_us.lps", "ginyu_body_data/cv_lips_US/cv_531_us.lps", "ginyu_body_data/cv_lips_US/cv_532_us.lps", "ginyu_body_data/cv_lips_US/cv_533_us.lps", "ginyu_body_data/cv_lips_US/cv_534_us.lps", "ginyu_body_data/cv_lips_US/cv_535_us.lps", "ginyu_body_data/cv_lips_US/cv_536_us.lps", "ginyu_body_data/cv_lips_US/cv_537_us.lps", "ginyu_body_data/cv_lips_US/cv_538_us.lps", "ginyu_body_data/cv_lips_US/cv_539_us.lps", "ginyu_body_data/cv_lips_US/cv_540_us.lps", "ginyu_body_data/cv_lips_US/cv_541_us.lps", "ginyu_body_data/cv_lips_US/cv_542_us.lps", "ginyu_body_data/cv_lips_US/cv_543_us.lps", "ginyu_body_data/cv_lips_US/cv_544_us.lps", "ginyu_body_data/cv_lips_US/cv_545_us.lps", "ginyu_body_data/cv_lips_US/cv_546_us.lps", "ginyu_body_data/cv_lips_US/cv_547_us.lps", "ginyu_body_data/cv_lips_US/cv_548_us.lps", "ginyu_body_data/cv_lips_US/cv_549_us.lps", "ginyu_body_data/cv_lips_US/cv_550_us.lps", "ginyu_body_data/cv_lips_US/cv_551_us.lps", "ginyu_body_data/cv_lips_US/cv_552_us.lps", "ginyu_body_data/cv_lips_US/cv_553_us.lps", "ginyu_body_data/cv_lips_US/cv_554_us.lps", "ginyu_body_data/cv_lips_US/cv_555_us.lps", "ginyu_body_data/cv_lips_US/cv_556_us.lps", "ginyu_body_data/cv_lips_US/cv_557_us.lps", "ginyu_body_data/cv_lips_US/cv_558_us.lps", "ginyu_body_data/cv_lips_US/cv_559_us.lps", "ginyu_body_data/cv_lips_US/cv_560_us.lps", "ginyu_body_data/cv_lips_US/cv_561_us.lps", "ginyu_body_data/cv_lips_US/cv_562_us.lps", "ginyu_body_data/cv_lips_US/cv_563_us.lps", "ginyu_body_data/cv_lips_US/cv_564_us.lps", "ginyu_body_data/cv_lips_US/cv_565_us.lps", "ginyu_body_data/cv_lips_US/cv_566_us.lps", "ginyu_body_data/cv_lips_US/cv_567_us.lps", "ginyu_body_data/cv_lips_US/cv_568_us.lps", "ginyu_body_data/cv_lips_US/cv_569_us.lps", "ginyu_body_data/cv_lips_US/cv_570_us.lps", "ginyu_body_data/cv_lips_US/cv_571_us.lps", "ginyu_body_data/cv_lips_US/cv_572_us.lps", "ginyu_body_data/cv_lips_US/cv_573_us.lps", "ginyu_body_data/cv_lips_US/cv_574_us.lps", "ginyu_body_data/cv_lips_US/cv_575_us.lps", "ginyu_body_data/cv_lips_US/cv_576_us.lps", "ginyu_body_data/cv_lips_US/cv_577_us.lps", "ginyu_body_data/cv_lips_US/cv_578_us.lps", "ginyu_body_data/cv_lips_US/cv_579_us.lps", "ginyu_body_data/cv_lips_US/cv_580_us.lps", "ginyu_body_data/cv_lips_US/cv_581_us.lps", "ginyu_body_data/cv_lips_US/cv_582_us.lps", "ginyu_body_data/cv_lips_US/cv_583_us.lps", "ginyu_body_data/cv_lips_US/cv_584_us.lps", "ginyu_body_data/cv_lips_US/cv_585_us.lps", "ginyu_body_data/cv_lips_US/cv_586_us.lps", "ginyu_body_data/cv_lips_US/cv_587_us.lps", "ginyu_body_data/cv_lips_US/cv_588_us.lps", "ginyu_body_data/cv_lips_US/cv_589_us.lps", "ginyu_body_data/cv_lips_US/cv_590_us.lps", "ginyu_body_data/cv_lips_US/cv_591_us.lps", "ginyu_body_data/cv_lips_US/cv_592_us.lps", "ginyu_body_data/cv_lips_US/cv_593_us.lps", "ginyu_body_data/cv_lips_US/cv_594_us.lps", "ginyu_body_data/cv_lips_US/cv_595_us.lps", "ginyu_body_data/cv_lips_US/cv_596_us.lps", "ginyu_body_data/cv_lips_US/cv_597_us.lps", "ginyu_body_data/cv_lips_US/cv_598_us.lps", "ginyu_body_data/cv_lips_US/cv_599_us.lps"];
    }
    isCharacterInfoEntry(index=this.selectedIndex) {
      return this.archiveType==='PAK' && this.entries.length===213 && this.names[index]==='common_character_info.dat' && this.entries[index]?.size===2624;
    }
    async loadPAK() {
      try {
        const f = await this.pick('.pak,application/octet-stream');
        const parsed = await this.parsePAKBlob(f, f.name);
        this.afs = f; this.afl = null; this.entries = parsed.entries; this.names = parsed.names;
        this.archiveType = 'PAK'; this.archiveName = f.name; this.archiveStack = [];
        if (/resident_battle_param\.pak$/i.test(f.name) && parsed.entries.length===213) this.names = this.getResidentBattleParamNames();
        this.selectedIndex = -1; this.searchResultIndex = -1; this.qrsCache.clear(); this.qrsPreview = null;
        this.emitPluginEvent('archive-loaded', {archiveType:'PAK',archiveName:f.name,entryCount:this.entries.length,size:f.size});
        this.set(`PAK caricato: ${this.entries.length} voci (${f.name}).`); this.render();
      } catch(e) { this.set('Errore PAK: ' + e.message); this.render(); }
    }
    async openSelectedEntry() {
      if (this.archiveType==='ISO') return this.openSelectedISOEntry().catch(error=>{this.set('Could not open ISO entry: '+error.message);this.render();});
      const i = this.selectedIndex, e = this.entries[i];
      if (!e || !e.valid || !this.afs) { this.set('Seleziona una voce valida.'); this.render(); return; }
      try {
        const rawBlob = this.afs.slice(e.offset, e.offset + e.size);
        let childBlob = rawBlob, unwrapped = {depth:0,bytes:null};
        let parsed = null, failure = '';
        try { parsed = await this.parseAFSBlob(childBlob, this.names[i]); } catch(err) { failure = err.message; }
        if (!parsed) {
          try { parsed = await this.parsePAKBlob(childBlob, this.names[i]); } catch(err) { failure = err.message; }
        }
        if (!parsed) {
          if (rawBlob.size > 256*1024*1024) throw new Error('Compressed nested archive exceeds the 256 MiB BPE decode limit.');
          const rawBytes = new Uint8Array(await rawBlob.arrayBuffer());
          unwrapped = this.unwrapBpeBytes(rawBytes);
          if (unwrapped.depth) {
            childBlob = new Blob([unwrapped.bytes], {type:'application/octet-stream'});
            try { parsed = await this.parseAFSBlob(childBlob, this.names[i]); } catch(err) { failure = err.message; }
            if (!parsed) { try { parsed = await this.parsePAKBlob(childBlob, this.names[i]); } catch(err) { failure = err.message; } }
          }
        }
        if (!parsed) {
          this.set('La voce selezionata non è stata riconosciuta come AFS o PAK, nemmeno dopo il controllo BPE. ' + failure);
          this.render(); return;
        }
        this.archiveStack.push({
          kind:'ARCHIVE', afs:this.afs, afl:this.afl, entries:this.entries, names:this.names,
          archiveType:this.archiveType, archiveName:this.archiveName,
          selectedIndex:this.selectedIndex, searchResultIndex:this.searchResultIndex,
          childIndex:i, childCompressionDepth:unwrapped.depth
        });
        this.afs = childBlob; this.afl = null; this.entries = parsed.entries; this.names = parsed.names;
        this.archiveType = parsed.type; this.archiveName = parsed.label || this.names[i];
        this.selectedIndex = -1; this.searchResultIndex = -1; this.qrsCache.clear(); this.qrsPreview = null;
        this.set(`${parsed.type} annidato aperto: ${parsed.entries.length} voci (${this.archiveName}).${unwrapped.depth ? ` Decompressione BPE: ${unwrapped.depth} livello/i.` : ''}`);
        this.render();
      } catch(err) { this.set('Apertura annidata non riuscita: ' + err.message); this.render(); }
    }
    goBackArchive() {
      const prev = this.archiveStack.pop();
      if (prev) {
        this.afs=prev.afs; this.afl=prev.afl; this.entries=prev.entries; this.names=prev.names;
        this.archiveType=prev.archiveType; this.archiveName=prev.archiveName;
        this.selectedIndex=prev.selectedIndex; this.searchResultIndex=prev.searchResultIndex;
        if (prev.kind==='ISO_FILE') { this.isoInfo=prev.isoInfo; this.isoDirectoryStack=prev.isoDirectoryStack||[]; this.isoFileHandle=prev.isoFileHandle||null; }
        this.qrsCache.clear(); this.qrsPreview=null;
        this.set(`Returned to ${this.archiveType}: ${this.archiveName}.`); this.render(); return;
      }
      if (this.archiveType==='ISO' && this.isoDirectoryStack.length) {
        const folder=this.isoDirectoryStack.pop(); this.entries=folder.entries; this.names=folder.names;
        this.archiveName=folder.archiveName; this.selectedIndex=folder.selectedIndex;
        this.qrsCache.clear(); this.qrsPreview=null; this.set('Returned to parent ISO directory.'); this.render(); return;
      }
      this.set('Already at the top level.'); this.render();
    }
    async loadAFL(){try{
      if(!this.afs || this.archiveType !== 'AFS')throw Error('Carica prima un AFS.');
      const f=await this.pick('.afl,application/octet-stream'); if(f.size<16)throw Error('AFL troppo corto.');
      const h=new Uint8Array(await f.slice(0,16).arrayBuffer());
      if(h[0]!==65||h[1]!==70||h[2]!==76||h[3]!==0)throw Error('Header AFL non valido.');
      const n=new DataView(h.buffer).getUint32(12,true); if(16+n*32>f.size)throw Error('AFL incompleto.');
      const b=new Uint8Array(await f.slice(16,16+n*32).arrayBuffer()), dec=new TextDecoder();
      let names = null;
      try {
        const aflInput = new Uint8Array(16 + b.length); aflInput.set(h, 0); aflInput.set(b, 16);
        const cParsed = await this.wasmParseArchive('AFL', aflInput, f.size);
        if (cParsed && cParsed.names.length === n) names = cParsed.names;
      } catch (error) { this.wasmCoreError = error && error.message ? error.message : String(error); }
      if (!names) names=Array.from({length:n},(_,i)=>{const r=b.slice(i*32,(i+1)*32);let z=r.indexOf(0);if(z<0)z=32;return dec.decode(r.slice(0,z)).trim()||`file_${String(i).padStart(4,'0')}.bin`;});
      names = names.map((name,i)=>name||`file_${String(i).padStart(4,'0')}.bin`);
      this.afl=f;this.names=this.entries.map((e,i)=>names[i]||`file_${String(i).padStart(4,'0')}.bin`);this.set(`AFL caricato: ${n} nomi.`); this.render();
    }catch(e){this.set('Errore AFL: '+e.message);}}
    // Decoder QRS 4/8-bit ricostruito: applica palette, swizzle e mapper 0x404780.
    async inspectQRS(index) {
      const e = this.entries[index];
      if (!this.afs || !e || !e.valid) return null;
      if (this.qrsCache.has(index)) return this.qrsCache.get(index);
      const pending = (async () => {
        const storedBytes = new Uint8Array(await this.afs.slice(e.offset, e.offset + e.size).arrayBuffer());
        const unwrapped = this.unwrapBpeBytes(storedBytes);
        const payloadBytes = unwrapped.bytes;
        const decoder = globalThis.BT3_WEB_MODDER_QRS_STAGE2_4_8BIT_IDPAIRS;
        if (!decoder) throw new Error('Modulo decoder QRS non inizializzato.');

        // Un elemento BPE di BT3 contiene normalmente un PAK interno. Se è così,
        // decodifichiamo il PAK intero per mantenere entryIndex e offset reali.
        // Altrimenti usiamo il wrapper PAK sintetico per una singola entry QRS.
        const payloadBlob = new Blob([payloadBytes], {type:'application/octet-stream'});
        let innerPak = null;
        try { innerPak = await this.parsePAKBlob(payloadBlob, this.names[index] + ' (decompresso)'); } catch (_) {}
        let decodeBytes = payloadBytes;
        let dataOffset = 0;
        let nestedPak = !!innerPak;
        if (!nestedPak) {
          dataOffset = 16;
          const fakePak = new Uint8Array(dataOffset + payloadBytes.length);
          const fakeView = new DataView(fakePak.buffer);
          fakeView.setUint32(0, 1, true);
          fakeView.setUint32(4, dataOffset, true);
          fakeView.setUint32(8, dataOffset + payloadBytes.length, true);
          fakePak.set(payloadBytes, dataOffset);
          decodeBytes = fakePak;
        }
        const result = decoder.decodeAllQrsTexturesPaired(decodeBytes);
        const previews = [];
        let totalPixels = 0;
        for (const d of result.decoded) {
          const pixels = d.width * d.height;
          if (previews.length >= 48 || totalPixels + pixels > 1048576) break;
          const qrsEntry = result.pak.entries[d.entryIndex];
          if (!qrsEntry) continue;
          const containerStart = qrsEntry.start;
          const paletteRecord=qrsEntry.records.find(r=>r.isPalette && r.offset===d.paletteOffset);
          const paletteRGBA=paletteRecord?decoder.paletteBytesToRgba(decodeBytes,paletteRecord,{paletteStorageMode:'auto'}):null;
          previews.push({
            index,
            nestedPakIndex: nestedPak ? d.entryIndex : null,
            compressionDepth: unwrapped.depth,
            textureOffset: d.recordOffset - containerStart,
            paletteOffset: d.paletteOffset - containerStart,
            paletteLinkReason: d.paletteLinkReason,
            width: d.width, height: d.height,
            baseWidth: d.baseWidth, baseHeight: d.baseHeight,
            bpp: d.bpp, paletteColors: d.paletteCount,
            sourceByteLength: d.sourceBytes,
            passCount: d.passCount || 1,
            decoderMode: d.decoderMode || 'QRS decoder',
            fallbackReason: d.fallbackReason || null,
            diagnostic: d.diagnostic || null,
            rgba: new Uint8ClampedArray(d.rgba),
            paletteRGBA: paletteRGBA ? new Uint8Array(paletteRGBA) : null,
            indices: d.indices,
            decoder: d.bpp + '-bit indexed + mapper 0x404780',
            layoutStatus: d.bpp === 8
              ? 'swizzle texture + CLUT CT32 CSM1 (bit 3/4 scambiati); palette associata tramite sequenza descriptor + famiglia ID'
              : 'swizzle texture + CLUT 16 colori lineare; palette associata tramite sequenza descriptor + famiglia ID'
          });
          totalPixels += pixels;
        }
        const totalCandidates = result.decoded.length;
        const totalSkipped = result.skipped.length;
        const largeItems = [...result.decoded, ...result.skipped].filter(d => (d.width || d.baseWidth * 2) > 512 || (d.height || d.baseHeight * (d.bpp === 4 ? 4 : 2)) > 512);
        const largeSummary = largeItems.length
          ? ` Dimensioni oltre 512 rilevate: ${largeItems.slice(0, 5).map(d => `${d.width || d.baseWidth * 2}×${d.height || d.baseHeight * (d.bpp === 4 ? 4 : 2)}`).join(', ')}${largeItems.length > 5 ? ', …' : ''}.`
          : '';
        this.set(`QRS: ${totalCandidates} texture decodificate, ${totalSkipped} saltate; anteprime mostrate ${previews.length}.${unwrapped.depth ? ` BPE: ${unwrapped.depth} livello/i decompressi.` : ''}${nestedPak ? ` PAK interno: ${innerPak.entries.length} voci.` : ''}${largeSummary}`);
        return previews.length ? previews : null;
      })();
      this.qrsCache.set(index, pending);
      try {
        const result = await pending;
        this.qrsCache.set(index, result);
        return result;
      } catch (error) {
        // Remove only this failed request; do not erase a newer concurrent retry.
        if (this.qrsCache.get(index) === pending) this.qrsCache.delete(index);
        throw error;
      }
    }
    showQRSPreview(container, infos) {
      if (!infos) return;
      const list = Array.isArray(infos) ? infos : [infos];
      for (const info of list) {
        const wrap = document.createElement('div');
        wrap.dataset.qrsPreview='1';
        Object.assign(wrap.style, {
          gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '10px',
          padding: '8px', background: '#172838', border: '1px solid #496987',
          borderRadius: '8px', flexWrap: 'wrap'
        });
        const canvas = document.createElement('canvas');
        canvas.width = info.width; canvas.height = info.height;
        const scale = Math.max(1, Math.min(4, Math.floor(256 / info.width)));
        canvas.style.width = Math.min(256, info.width * scale) + 'px';
        canvas.style.height = Math.max(16, Math.round(parseInt(canvas.style.width, 10) * info.height / info.width)) + 'px';
        canvas.style.imageRendering = 'pixelated'; canvas.style.background = '#101820';
        const ctx = canvas.getContext('2d');
        const draw = () => {
          const image = ctx.createImageData(info.width, info.height);
          image.data.set(info.rgba);
          ctx.putImageData(image, 0, 0);
          details.textContent = `${info.decoder} · ${info.width}×${info.height} · ${info.paletteColors} colori · ` +
            `texture +0x${info.textureOffset.toString(16).toUpperCase()} · palette +0x${info.paletteOffset.toString(16).toUpperCase()} · ` +
            `${info.passCount} passaggi · ${info.decoderMode} · ${info.diagnostic || (info.width > 512 || info.height > 512 ? 'dimensione oltre 512 rilevata automaticamente' : 'dimensioni standard')} · ${info.layoutStatus}`;
          if (info.fallbackReason) details.textContent += ` · fallback: ${info.fallbackReason}`;
          meta.textContent = `QRS base ${info.baseWidth}×${info.baseHeight} · sorgente ${info.sourceByteLength.toLocaleString()} byte · ` +
            `bpp ${info.bpp} · indici ${info.indices.length.toLocaleString()}`;
        };
        const details = document.createElement('small');
        details.style.color = '#c5d7e7';
        const meta = document.createElement('small');
        Object.assign(meta.style, { color: '#9db4c8', width: '100%', fontFamily: 'monospace', fontSize: '10px' });
        const controls = document.createElement('div');
        Object.assign(controls.style, { display: 'flex', gap: '6px', flexWrap: 'wrap' });
        controls.appendChild(this.btn('Export PNG', () => this.exportQRSPreview(info)));
        const bppSelect = document.createElement('select');
        bppSelect.style.cssText = 'padding:7px;border-radius:6px;background:#20364b;color:white;border:1px solid #789';
        for (const value of [info.bpp]) {
          const option=document.createElement('option'); option.value=String(value); option.textContent=value+' bit';
          if (value===info.bpp) option.selected=true;
          bppSelect.appendChild(option);
        }
        bppSelect.disabled=true;
        controls.appendChild(bppSelect);
        const paletteLabel=document.createElement('label');
        Object.assign(paletteLabel.style,{display:'inline-flex',alignItems:'center',gap:'6px',color:'#d7e5f1',fontSize:'12px',padding:'4px'});
        const paletteToggle=document.createElement('input'); paletteToggle.type='checkbox'; paletteToggle.checked=true;
        paletteToggle.title='ON: conserva la CLUT originale. OFF: crea una nuova CLUT dai colori del PNG indicizzato.';
        const paletteText=document.createElement('span'); paletteText.textContent='Conserva palette originale';
        paletteLabel.append(paletteToggle,paletteText); controls.appendChild(paletteLabel);
        const importButton=this.btn('Import indexed PNG',()=>this.replaceQrsTexture(info,Number(bppSelect.value),paletteToggle.checked));
        controls.appendChild(importButton);
        wrap.addEventListener('click',event=>event.stopPropagation());
        wrap.append(canvas, details, meta, controls);
        container.appendChild(wrap);
        draw();
      }
    }
    async exportQRSPreview(info) {
      try {
        if(!info.paletteRGBA || !info.indices) throw new Error('Original indexed palette data is unavailable.');
        const blob=await this.createIndexedPNG(info.indices,info.width,info.height,info.paletteRGBA,info.bpp);
        const name=this.clean(this.names[info.index]||`qrs_${info.index}`).replace(/\.[^.]+$/,'')+
          `_QRS_${info.textureOffset.toString(16).toUpperCase()}.png`;
        this.download(blob,name); this.set(`Indexed PNG exported with the original ${info.paletteColors}-color palette.`);
      } catch(error) { this.set('Indexed PNG export failed: '+error.message); }
      this.render();
    }
    async createIndexedPNG(indices,width,height,paletteRGBA,bpp) {
      const bitDepth=bpp===4?4:8, paletteCount=paletteRGBA.length/4;
      if(!paletteCount || paletteCount>(bitDepth===4?16:256)) throw new Error('Original palette does not fit the QRS bit depth.');
      const rowBytes=bitDepth===4?Math.ceil(width/2):width;
      const raw=new Uint8Array(height*(rowBytes+1));
      for(let y=0;y<height;y++) {
        const rowStart=y*(rowBytes+1); raw[rowStart]=0;
        if(bitDepth===8) {
          for(let x=0;x<width;x++) {
            const value=Number(indices[y*width+x]);
            if(!Number.isInteger(value)||value<0||value>=paletteCount)
              throw new Error('Indice PNG fuori dalla palette in ('+x+','+y+').');
            raw[rowStart+1+x]=value;
          }
        } else for(let x=0;x<width;x++) {
          const value=Number(indices[y*width+x]);
          if(!Number.isInteger(value)||value<0||value>15||value>=paletteCount)
            throw new Error('Indice PNG fuori dalla palette 4-bit in ('+x+','+y+').');
          const at=rowStart+1+(x>>>1);
          if((x&1)===0) raw[at]=value<<4; else raw[at]|=value;
        }
      }
      const stream=new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'));
      const compressed=new Uint8Array(await new Response(stream).arrayBuffer());
      const be32=v=>new Uint8Array([(v>>>24)&255,(v>>>16)&255,(v>>>8)&255,v&255]);
      const crc32=bytes=>{let c=0xffffffff;for(const b of bytes){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
      const chunk=(type,data)=>{const t=new TextEncoder().encode(type),body=new Uint8Array(t.length+data.length);body.set(t);body.set(data,t.length);
        return new Uint8Array([...be32(data.length),...body,...be32(crc32(body))]);};
      const ihdr=new Uint8Array(13); ihdr.set(be32(width),0); ihdr.set(be32(height),4); ihdr[8]=bitDepth; ihdr[9]=3;
      const plte=new Uint8Array(paletteCount*3),alpha=new Uint8Array(paletteCount); let hasAlpha=false;
      for(let i=0;i<paletteCount;i++){plte[i*3]=paletteRGBA[i*4];plte[i*3+1]=paletteRGBA[i*4+1];plte[i*3+2]=paletteRGBA[i*4+2];alpha[i]=paletteRGBA[i*4+3];if(alpha[i]!==255)hasAlpha=true;}
      const parts=[new Uint8Array([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('PLTE',plte)];
      if(hasAlpha){let trim=alpha.length;while(trim>0&&alpha[trim-1]===255)trim--;parts.push(chunk('tRNS',alpha.slice(0,trim)));}
      parts.push(chunk('IDAT',compressed),chunk('IEND',new Uint8Array(0)));
      return new Blob(parts,{type:'image/png'});
    }
    async parseIndexedPNG(buffer, expectedWidth, expectedHeight) {
      const bytes = new Uint8Array(buffer);
      const signature = [137,80,78,71,13,10,26,10];
      if (bytes.length < 33 || !signature.every((v,i) => bytes[i] === v))
        throw new Error('Il file selezionato non è un PNG valido.');
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const read32 = (p) => view.getUint32(p, false);
      const crc32 = (data) => {
        let crc = 0xffffffff;
        for (const byte of data) {
          crc ^= byte;
          for (let bit = 0; bit < 8; bit++)
            crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
        }
        return (crc ^ 0xffffffff) >>> 0;
      };
      let pos = 8, width = 0, height = 0, bitDepth = 0, colorType = -1, interlace = -1;
      let palette = null, transparency = null, sawHeader = false, sawEnd = false;
      const idat = [];
      let idatLength = 0;
      while (pos + 12 <= bytes.length) {
        const length = read32(pos);
        if (length > bytes.length - pos - 12) throw new Error('Chunk PNG troncato o con lunghezza non valida.');
        const type = String.fromCharCode(bytes[pos+4],bytes[pos+5],bytes[pos+6],bytes[pos+7]);
        const start = pos + 8, end = start + length;
        if (crc32(bytes.subarray(pos + 4, end)) !== read32(end))
          throw new Error('CRC non valido nel chunk PNG ' + type + '.');
        if (type === 'IHDR') {
          if (sawHeader || length !== 13) throw new Error('Header IHDR PNG non valido.');
          width = read32(start); height = read32(start+4);
          bitDepth = bytes[start+8]; colorType = bytes[start+9];
          if (bytes[start+10] !== 0 || bytes[start+11] !== 0) throw new Error('Metodo di compressione o filtro PNG non supportato.');
          interlace = bytes[start+12]; sawHeader = true;
          if (!width || !height || width > 16384 || height > 16384 || width * height > 16777216)
            throw new Error('Dimensioni PNG non valide o troppo grandi.');
          if (width !== expectedWidth || height !== expectedHeight)
            throw new Error(`Dimensioni PNG ${width}×${height}: la texture richiede esattamente ${expectedWidth}×${expectedHeight}.`);
          if (colorType !== 3) throw new Error('PNG senza palette indicizzata: è richiesto il formato colore indicizzato (PNG color type 3).');
          if (![1,2,4,8].includes(bitDepth)) throw new Error('Profondità PNG indicizzata non supportata: usare 1, 2, 4 o 8 bit.');
          if (interlace !== 0) throw new Error('PNG interlacciato non supportato: esportarlo senza interlacciamento.');
        } else if (type === 'PLTE') {
          if (!sawHeader || length === 0 || length % 3 !== 0 || length > 768) throw new Error('Palette PLTE PNG non valida: sono ammessi da 1 a 256 colori.');
          palette = bytes.slice(start, end);
        } else if (type === 'tRNS') {
          transparency = bytes.slice(start, end);
        } else if (type === 'IDAT') {
          if (!sawHeader) throw new Error('Il PNG non contiene un IHDR valido.');
          idat.push(bytes.slice(start, end)); idatLength += length;
        } else if (type === 'IEND') {
          if (length !== 0) throw new Error('Chunk IEND PNG non valido.');
          sawEnd = true; pos = end + 4; break;
        }
        pos = end + 4; // CRC verificato prima di interpretare il chunk
      }
      if (!sawHeader || !sawEnd) throw new Error('Struttura PNG incompleta (IHDR/IEND mancanti).');
      if (!palette) throw new Error('PNG senza palette PLTE: la sostituzione richiede una palette indicizzata.');
      const paletteCount = palette.length / 3;
      if (!paletteCount || paletteCount > 256 || paletteCount > (1 << bitDepth))
        throw new Error('Il PNG contiene una palette non valida o con più colori di quelli rappresentabili dalla profondità dichiarata.');
      if (transparency && transparency.length > paletteCount) throw new Error('Chunk tRNS più lungo della palette PNG.');
      if (!idatLength) throw new Error('Il PNG non contiene dati immagine IDAT.');
      if (typeof DecompressionStream !== 'function')
        throw new Error('Questo browser non supporta la decompressione PNG richiesta dall’importatore.');
      const rowBytes = Math.ceil(width * bitDepth / 8);
      const expectedLength = height * (rowBytes + 1);
      const compressed = new Uint8Array(idatLength);
      let compressedOffset = 0;
      for (const part of idat) { compressed.set(part, compressedOffset); compressedOffset += part.length; }
      let inflated;
      try {
        const reader = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
        const chunks = []; let total = 0;
        while (true) {
          const result = await reader.read();
          if (result.done) break;
          total += result.value.length;
          if (total > expectedLength) { await reader.cancel(); throw new Error('Dati decompressi oltre la dimensione dichiarata nell’IHDR.'); }
          chunks.push(result.value);
        }
        if (total !== expectedLength) throw new Error('Dimensione dei dati PNG decompressi incoerente.');
        inflated = new Uint8Array(total);
        let offset = 0;
        for (const chunk of chunks) { inflated.set(chunk, offset); offset += chunk.length; }
      } catch (error) {
        throw new Error('Dati PNG compressi non leggibili: ' + error.message);
      }
      const raw = new Uint8Array(height * rowBytes);
      const bytesPerPixel = 1;
      const paeth = (a,b,c) => {
        const p = a + b - c, pa = Math.abs(p-a), pb = Math.abs(p-b), pc = Math.abs(p-c);
        return pa <= pb && pa <= pc ? a : (pb <= pc ? b : c);
      };
      for (let y = 0; y < height; y++) {
        const filter = inflated[y * (rowBytes + 1)];
        if (filter > 4) throw new Error('Filtro PNG non valido alla riga ' + y + '.');
        const src = y * (rowBytes + 1) + 1, dst = y * rowBytes, prev = dst - rowBytes;
        for (let x = 0; x < rowBytes; x++) {
          const value = inflated[src + x];
          const left = x >= bytesPerPixel ? raw[dst + x - bytesPerPixel] : 0;
          const up = y > 0 ? raw[prev + x] : 0;
          const upLeft = (y > 0 && x >= bytesPerPixel) ? raw[prev + x - bytesPerPixel] : 0;
          let predictor = 0;
          if (filter === 1) predictor = left;
          else if (filter === 2) predictor = up;
          else if (filter === 3) predictor = Math.floor((left + up) / 2);
          else if (filter === 4) predictor = paeth(left, up, upLeft);
          raw[dst + x] = (value + predictor) & 255;
        }
      }
      const indices = new Uint8Array(width * height);
      const mask = (1 << bitDepth) - 1;
      for (let y = 0; y < height; y++) {
        const row = y * rowBytes;
        for (let x = 0; x < width; x++) {
          const bit = x * bitDepth;
          const shift = 8 - bitDepth - (bit & 7);
          const value = (raw[row + (bit >>> 3)] >>> shift) & mask;
          if (value >= paletteCount) throw new Error(`Indice PNG ${value} fuori dalla palette alla coordinata ${x},${y}.`);
          indices[y * width + x] = value;
        }
      }
      const rgbaPalette = new Uint8Array(paletteCount * 4);
      for (let i = 0; i < paletteCount; i++) {
        rgbaPalette[i*4] = palette[i*3];
        rgbaPalette[i*4+1] = palette[i*3+1];
        rgbaPalette[i*4+2] = palette[i*3+2];
        rgbaPalette[i*4+3] = transparency && i < transparency.length ? transparency[i] : 255;
      }
      return { width, height, bitDepth, paletteCount, palette: rgbaPalette, indices };
    }
    askPaletteConversion() {
      return new Promise(resolve=>{
        const overlay=document.createElement('div');
        Object.assign(overlay.style,{position:'fixed',inset:'0',zIndex:'2147483647',background:'#000b',display:'flex',alignItems:'center',justifyContent:'center',padding:'18px'});
        const dialog=document.createElement('div');
        Object.assign(dialog.style,{width:'min(480px,100%)',background:'#162536',color:'#eef5fb',border:'1px solid #6b8cab',borderRadius:'12px',padding:'18px',fontFamily:'Arial,sans-serif',boxShadow:'0 16px 50px #0009'});
        const heading=document.createElement('h3'); heading.textContent=this.t('Palette mismatch');
        const message=document.createElement('p'); message.textContent=this.t('The imported PNG palette differs from the original game palette. Continue by mapping its colors to the original palette? The original palette will not be changed.');
        message.style.lineHeight='1.5';
        const actions=document.createElement('div'); Object.assign(actions.style,{display:'flex',justifyContent:'flex-end',gap:'8px',marginTop:'16px'});
        const cancel=this.btn(this.t('Cancel'),()=>finish(false));
        const proceed=this.btn(this.t('Continue with original palette'),()=>finish(true));
        const finish=value=>{overlay.remove();resolve(value);};
        actions.append(cancel,proceed); dialog.append(heading,message,actions); overlay.appendChild(dialog); document.body.appendChild(overlay);
      });
    }
    mapPNGToOriginalPalette(png, originalPalette) {
      const count=originalPalette.length/4;
      if (!count || count>256) throw new Error('Original game palette size is invalid.');
      let identical=png.paletteCount===count;
      if (identical) for(let i=0;i<count*4;i++) if(png.palette[i]!==originalPalette[i]) {identical=false;break;}
      const colorMap=new Uint8Array(png.paletteCount); let worstDistance=0;
      for(let i=0;i<png.paletteCount;i++) {
        const p=i*4; let best=Infinity,bestIndex=0;
        for(let j=0;j<count;j++) {
          const q=j*4,dr=png.palette[p]-originalPalette[q],dg=png.palette[p+1]-originalPalette[q+1],
            db=png.palette[p+2]-originalPalette[q+2],da=png.palette[p+3]-originalPalette[q+3];
          const distance=dr*dr*0.30+dg*dg*0.59+db*db*0.11+da*da*0.35;
          if(distance<best){best=distance;bestIndex=j;}
        }
        colorMap[i]=bestIndex; if(best>worstDistance) worstDistance=best;
      }
      const indices=new Uint8Array(png.indices.length);
      for(let i=0;i<indices.length;i++) {
        const sourceIndex=png.indices[i];
        if(sourceIndex>=colorMap.length) throw new Error(`PNG palette index ${sourceIndex} is out of range.`);
        indices[i]=colorMap[sourceIndex];
      }
      return {identical,indices,worstDistance,colorMap};
    }
    makeQrsPalettePayload(png, paletteRecord, decoder) {
      if (png.paletteCount !== paletteRecord.paletteCount) throw new Error(`La nuova palette deve avere esattamente ${paletteRecord.paletteCount} colori.`);
      const mode=decoder.resolveQrsPaletteStorageMode(paletteRecord,{paletteStorageMode:'auto'});
      const payload=new Uint8Array(png.paletteCount*4);
      const logicalRgba=new Uint8Array(png.paletteCount*4);
      for(let i=0;i<png.paletteCount;i++) {
        const source=i*4;
        const storageIndex=mode==='csm1'?decoder.csm1PaletteIndex(i):i;
        const destination=storageIndex*4;
        const alpha8=png.palette[source+3];
        const gsAlpha=alpha8===255?128:Math.max(0,Math.min(128,Math.round(alpha8/2)));
        payload[destination]=png.palette[source];
        payload[destination+1]=png.palette[source+1];
        payload[destination+2]=png.palette[source+2];
        payload[destination+3]=gsAlpha;
        logicalRgba[source]=png.palette[source];
        logicalRgba[source+1]=png.palette[source+1];
        logicalRgba[source+2]=png.palette[source+2];
        logicalRgba[source+3]=Math.min(255,gsAlpha*2);
      }
      return {payload,logicalRgba,storageMode:mode};
    }
    makeQrsRecordWithPayload(entryBytes, record, payload, changes) {
      const relative = record.offset - 16;
      const oldRecord = entryBytes.subarray(relative, relative + record.recordSize);
      if (relative < 0 || oldRecord.length !== record.recordSize || record.recordSize !== 0x80 + record.payloadBytes)
        throw new Error('Record QRS originale incompleto: sostituzione annullata.');
      const out = new Uint8Array(0x80 + payload.length);
      out.set(oldRecord.subarray(0, 0x60), 0);
      out.set(payload, 0x60);
      // Gli ultimi 0x20 byte sono la coda del record, separata dal payload.
      out.set(oldRecord.subarray(0x60 + record.payloadBytes), 0x60 + payload.length);
      const dv = new DataView(out.buffer);
      if (changes && changes.recordId != null) dv.setUint32(0x0c, changes.recordId >>> 0, true);
      if (changes && changes.baseWidth != null) dv.setUint32(0x30, changes.baseWidth >>> 0, true);
      if (changes && changes.baseHeight != null) dv.setUint32(0x34, changes.baseHeight >>> 0, true);
      return out;
    }
    async buildQrsEntryReplacement(originalBytes, targetRecord, newTexture) {
      const targetOffset=targetRecord.offset-16;
      const targetEnd=targetOffset+targetRecord.recordSize;
      if(targetOffset<0 || targetEnd>originalBytes.length || newTexture.length!==targetRecord.recordSize)
        throw new Error('Texture payload would change the QRS record size; import cancelled.');
      const out=originalBytes.slice(); out.set(newTexture,targetOffset); return out;
    }
    async rebuildCurrentArchiveWithEntry(index, entryBytes) {
      if (!this.afs || !this.entries[index]) throw new Error('Archivio o voce selezionata non disponibili.');
      return this.rebuildArchiveBlob(this.archiveType, this.afs, this.entries, index, entryBytes);
    }
    async replaceQrsTexture(info, requestedBpp, preserveOriginalPalette=true) {
      try {
        this.isoNeedsDownload=false;
        if (!this.afs || !info || this.selectedIndex !== info.index) throw new Error('Seleziona prima la voce archivio contenente la texture.');
        const pngFile = await this.pick('.png,image/png');
        if (pngFile.size > 64 * 1024 * 1024) throw new Error('PNG troppo grande: il limite di importazione è 64 MiB.');
        const png = await this.parseIndexedPNG(await pngFile.arrayBuffer(), info.width, info.height);
        if (png.paletteCount > 256) throw new Error('The imported PNG has more than 256 palette colors.');
        const bpp = Number(info.bpp)===8 ? 8 : 4; // QRS bit depth is fixed by the original CLUT; do not promote or replace it.
        if ((info.width & 1) || (bpp === 4 && (info.height & 3)) || (bpp === 8 && (info.height & 1)))
          throw new Error('PNG dimensions do not match the original QRS texture geometry.');
        const decoder = globalThis.BT3_WEB_MODDER_QRS_STAGE2_4_8BIT_IDPAIRS;
        if (!decoder || typeof decoder.encodeQrs4Texture !== 'function' || typeof decoder.encodeQrs8Texture !== 'function')
          throw new Error('QRS encoder is not initialized.');
        const archiveEntry = this.entries[info.index];
        if (!archiveEntry || !archiveEntry.valid) throw new Error('Voce archivio QRS non valida.');
        const storedEntryBytes = new Uint8Array(await this.afs.slice(archiveEntry.offset,archiveEntry.offset+archiveEntry.size).arrayBuffer());
        const unwrappedEntry = this.unwrapBpeBytes(storedEntryBytes);
        let workingPayload = unwrappedEntry.bytes;
        let nestedPak = null;
        let originalBytes = workingPayload;
        if (info.nestedPakIndex != null) {
          const nestedBlob = new Blob([workingPayload], {type:'application/octet-stream'});
          nestedPak = await this.parsePAKBlob(nestedBlob, this.names[info.index] + ' (decompresso)');
          const nestedEntry = nestedPak.entries[info.nestedPakIndex];
          if (!nestedEntry || !nestedEntry.valid) throw new Error('La voce QRS nel PAK interno non è più valida.');
          originalBytes = new Uint8Array(await nestedBlob.slice(nestedEntry.offset, nestedEntry.offset + nestedEntry.size).arrayBuffer());
        }
        const dataOffset = 16;
        const fakePak = new Uint8Array(dataOffset + originalBytes.length);
        const fakeView = new DataView(fakePak.buffer);
        fakeView.setUint32(0,1,true); fakeView.setUint32(4,dataOffset,true); fakeView.setUint32(8,dataOffset+originalBytes.length,true);
        fakePak.set(originalBytes,dataOffset);
        const before = decoder.decodeAllQrsTexturesPaired(fakePak);
        const parsedEntry = before.pak.entries[0];
        const target = parsedEntry.records.find(r=>!r.isPalette && r.offset-dataOffset===info.textureOffset);
        if (!target || !target.palette) throw new Error('La texture selezionata o la sua palette non è più riconoscibile nel record QRS.');
        if (target.baseWidth * 2 !== png.width) throw new Error('La larghezza PNG non coincide con la geometria QRS originale.');
        const allTextures = parsedEntry.records.filter(r=>!r.isPalette);
        const targetOrdinal = allTextures.indexOf(target);
        if (targetOrdinal < 0) throw new Error('QRS texture record order is invalid.');
        const paletteRecord = parsedEntry.records.find(r=>r.isPalette && r.offset===target.palette.offset);
        if (!paletteRecord) throw new Error('Original palette record is not available.');
        const originalPalette=decoder.paletteBytesToRgba(fakePak,target.palette,{paletteStorageMode:'auto'});
        let expectedPalette=originalPalette;
        let mapped=null;
        let newPaletteRecordBytes=null;
        const originalPaletteRecordBytes=originalBytes.slice(paletteRecord.offset-16,paletteRecord.offset-16+paletteRecord.recordSize);
        if (preserveOriginalPalette) {
          mapped=this.mapPNGToOriginalPalette(png,originalPalette);
          if (!mapped.identical) {
            const proceed=await this.askPaletteConversion();
            if (!proceed) throw new Error('Import cancelled: original palette was preserved.');
          }
        } else {
          const paletteUsers=allTextures.filter(record=>record.palette && record.palette.offset===paletteRecord.offset);
          if (paletteUsers.length>1) throw new Error('Questa CLUT è condivisa da più texture: per evitare di alterare le altre immagini, la nuova palette è consentita solo quando la CLUT appartiene a una sola texture.');
          const paletteBuild=this.makeQrsPalettePayload(png,target.palette,decoder);
          newPaletteRecordBytes=this.makeQrsRecordWithPayload(originalBytes,paletteRecord,paletteBuild.payload);
          expectedPalette=paletteBuild.logicalRgba;
          mapped={identical:false,indices:png.indices,worstDistance:0,colorMap:null};
        }
        const encodedTexture = bpp===4
          ? decoder.encodeQrs4Texture(mapped.indices,png.width,png.height)
          : decoder.encodeQrs8Texture(mapped.indices,png.width,png.height);
        const newBaseHeight = bpp === 4 ? png.height / 4 : png.height / 2;
        const textureRecordBytes = this.makeQrsRecordWithPayload(originalBytes,target,encodedTexture,{baseHeight:newBaseHeight});
        const rebuiltQrsEntry = await this.buildQrsEntryReplacement(originalBytes,target,textureRecordBytes);
        if (newPaletteRecordBytes) rebuiltQrsEntry.set(newPaletteRecordBytes,paletteRecord.offset-16);
        const verifyFake = new Uint8Array(dataOffset + rebuiltQrsEntry.length);
        const verifyView = new DataView(verifyFake.buffer);
        verifyView.setUint32(0,1,true); verifyView.setUint32(4,dataOffset,true); verifyView.setUint32(8,dataOffset+rebuiltQrsEntry.length,true);
        verifyFake.set(rebuiltQrsEntry,dataOffset);
        const after = decoder.decodeAllQrsTexturesPaired(verifyFake);
        const afterRecords = after.pak.entries[0].records.filter(r=>!r.isPalette);
        if (afterRecords.length !== allTextures.length) throw new Error('La ricostruzione cambierebbe il numero di record texture QRS.');
        const newTarget = afterRecords[targetOrdinal];
        const targetDecoded = after.decoded.find(d=>d.recordOffset===newTarget.offset);
        if (!targetDecoded || targetDecoded.width!==png.width || targetDecoded.height!==png.height || targetDecoded.bpp!==bpp)
          throw new Error('Verifica QRS fallita: il decoder non riconosce la texture sostituita nel formato previsto.');
        for (let i=0;i<mapped.indices.length;i++) {
          if (targetDecoded.indices[i]!==mapped.indices[i]) throw new Error('QRS verification failed: mapped texture indices changed during encoding.');
          const pi=mapped.indices[i], p=pi*4, q=i*4;
          if (targetDecoded.rgba[q]!==expectedPalette[p] || targetDecoded.rgba[q+1]!==expectedPalette[p+1] ||
              targetDecoded.rgba[q+2]!==expectedPalette[p+2] || targetDecoded.rgba[q+3]!==expectedPalette[p+3])
            throw new Error(preserveOriginalPalette ? 'QRS verification failed: imported pixels are not using the original game palette.' : 'QRS verification failed: the generated palette does not match the imported PNG.');
        }
        const paletteAfter=afterRecords.flatMap(r=>r.palette?[r.palette]:[]).find(r=>r.offset===newTarget.palette.offset);
        if (!paletteAfter) throw new Error('Original palette record disappeared during texture replacement.');
        const paletteAfterBytes=rebuiltQrsEntry.slice(paletteAfter.offset-16,paletteAfter.offset-16+paletteAfter.recordSize);
        const expectedPaletteRecordBytes=newPaletteRecordBytes||originalPaletteRecordBytes;
        if (paletteAfterBytes.length!==expectedPaletteRecordBytes.length || paletteAfterBytes.some((v,i)=>v!==expectedPaletteRecordBytes[i]))
          throw new Error(preserveOriginalPalette ? 'Original palette bytes changed; replacement cancelled.' : 'New palette record verification failed.');
        const beforeByOffset=new Map(before.decoded.map(d=>[d.recordOffset,d]));
        const afterByOffset=new Map(after.decoded.map(d=>[d.recordOffset,d]));
        for (let i=0;i<allTextures.length;i++) {
          if (i===targetOrdinal) continue;
          const oldTexture=beforeByOffset.get(allTextures[i].offset);
          const newTexture=afterByOffset.get(afterRecords[i].offset);
          if (oldTexture && !newTexture) throw new Error('Verifica interrotta: una texture vicina non sarebbe più decodificabile.');
          if (oldTexture && newTexture) {
            if (oldTexture.width!==newTexture.width || oldTexture.height!==newTexture.height || oldTexture.bpp!==newTexture.bpp ||
                oldTexture.rgba.length!==newTexture.rgba.length)
              throw new Error('Verifica interrotta: la sostituzione altererebbe la geometria di un’altra texture.');
            for (let j=0;j<oldTexture.rgba.length;j++) if (oldTexture.rgba[j]!==newTexture.rgba[j])
              throw new Error('Verifica interrotta: la palette o i pixel di un’altra texture cambierebbero.');
          }
        }
        let rebuiltPayload = new Blob([rebuiltQrsEntry],{type:'application/octet-stream'});
        if (nestedPak) {
          const nestedBlob = new Blob([workingPayload], {type:'application/octet-stream'});
          const rebuiltNestedPak = await this.rebuildArchiveBlob('PAK', nestedBlob, nestedPak.entries, info.nestedPakIndex, rebuiltQrsEntry);
          rebuiltPayload = rebuiltNestedPak;
          const nestedCheck = await this.parsePAKBlob(rebuiltNestedPak, 'nested PAK verification');
          if (nestedCheck.entries.length !== nestedPak.entries.length || nestedCheck.entries.some(x => !x.valid))
            throw new Error('Nested PAK verification failed after replacement.');
        }
        let rebuiltStoredEntry=rebuiltPayload;
        if (unwrappedEntry.depth) {
          const payloadBytes=new Uint8Array(await rebuiltPayload.arrayBuffer());
          const wrappedBytes=this.wrapBpeBytes(payloadBytes,unwrappedEntry.depth);
          rebuiltStoredEntry=new Blob([wrappedBytes],{type:'application/octet-stream'});
          const wrapperCheck=this.unwrapBpeBytes(wrappedBytes);
          if(wrapperCheck.depth!==unwrappedEntry.depth || wrapperCheck.bytes.length!==payloadBytes.length)
            throw new Error('BPE recompression verification failed.');
          for(let i=0;i<payloadBytes.length;i++) if(wrapperCheck.bytes[i]!==payloadBytes[i])
            throw new Error('BPE recompression did not preserve the decoded payload.');
        }

        let archiveBlob = await this.rebuildCurrentArchiveWithEntry(info.index, rebuiltStoredEntry);
        let outputType = this.archiveType;
        let outputName = this.archiveName;
        // Se l'editor si trova dentro uno o più archivi annidati, ricostruisce
        // ogni livello risalendo lo stack e ricomprime gli elementi BPE originali.
        for (let level = this.archiveStack.length - 1; level >= 0; level--) {
          const parent = this.archiveStack[level];
          let childBlob=archiveBlob;
          const compressionDepth=parent.childCompressionDepth||0;
          if (compressionDepth) {
            const childBytes=new Uint8Array(await archiveBlob.arrayBuffer());
            childBlob=new Blob([this.wrapBpeBytes(childBytes,compressionDepth)],{type:'application/octet-stream'});
          }
          if (parent.kind==='ISO_FILE') {
            archiveBlob=await this.patchISOFile(parent.afs,parent.isoEntry,childBlob,parent.isoInfo);
            outputType='ISO'; outputName=parent.isoInfo?.fileName||parent.archiveName;
          } else {
            archiveBlob = await this.rebuildArchiveBlob(parent.archiveType, parent.afs, parent.entries, parent.childIndex, childBlob);
          }
        }
        if (this.archiveStack.length) {
          const rootFrame=this.archiveStack[0];
          outputType = rootFrame.archiveType;
          outputName = rootFrame.kind==='ISO_FILE' ? (rootFrame.isoInfo?.fileName || 'BT3.iso') : rootFrame.archiveName;
        }
        let filename='';
        if (outputType==='ISO') {
          const isoCheck=await this.parseISOHeader(archiveBlob);
          if (!isoCheck.root || !isoCheck.root.valid) throw new Error('Final ISO validation failed.');
          isoCheck.fileName=outputName||filename||'BT3.iso';
          const base=this.clean(outputName||'BT3.iso').replace(/\.iso$/i,'');
          filename=base+'_texture_sostituita.iso';
          const handle=this.isoNeedsDownload?null:(this.archiveStack[0]?.isoFileHandle||this.isoFileHandle);
          const directSaved=await this.writeOrDownloadISO(archiveBlob,filename,handle);
          this.afs=archiveBlob; this.afl=null; this.isoInfo=isoCheck; this.isoFileHandle=directSaved?handle:null;
          this.archiveType='ISO'; this.archiveName=outputName||filename; this.archiveStack=[]; this.isoDirectoryStack=[];
          this.entries=await this.readISODirectory(isoCheck.root); this.names=this.entries.map(e=>e.name);
          this.selectedIndex=-1; this.searchResultIndex=-1; this.qrsCache.clear(); this.qrsPreview=null;
        } else {
          const parsedArchive = outputType === 'AFS'
            ? await this.parseAFSBlob(archiveBlob, 'final AFS validation')
            : await this.parsePAKBlob(archiveBlob, 'final PAK validation');
          if (!parsedArchive.entries.length || parsedArchive.entries.some(x => !x.valid))
            throw new Error('Final archive validation failed: invalid entries were found.');
          const ext=outputType.toLowerCase();
          const base=this.clean(outputName||('archive.'+ext)).replace(/\.(afs|pak)$/i,'');
          filename=base+'_texture_sostituita.'+ext;
          this.download(archiveBlob,filename);
        }
        const paletteMessage=!preserveOriginalPalette
          ? 'A new QRS CLUT was generated from the indexed PNG and verified.'
          : (mapped.identical
            ? 'Imported palette matched the original game palette; original CLUT bytes were preserved.'
            : `Imported palette was mapped to the original game palette (maximum color distance ${Math.round(mapped.worstDistance)}); original CLUT bytes were preserved.`);
        this.set(`PNG verified: ${png.width}×${png.height}, original ${bpp}-bit format. ${paletteMessage}${unwrappedEntry.depth ? ` BPE container recompressed (${unwrappedEntry.depth} level(s)).` : ''}${nestedPak ? ' Nested PAK rebuilt.' : ''} Output: ${filename}.`);
      } catch (error) {
        this.set('Sostituzione PNG annullata: ' + error.message);
      }
      this.render();
    }
    idx(v){const n=Math.floor(Number(v));return Number.isFinite(n)?n:-1;}
    count(){return this.entries.length;}
    name(a){const i=this.idx(a.I);return this.names[i]||'';}
    size(a){const i=this.idx(a.I);return this.entries[i]?.size||0;}
    offset(a){const i=this.idx(a.I);return this.entries[i]?.offset||0;}
    search(a){const q=String(a.Q||'').toLowerCase();this.searchResultIndex=this.names.findIndex(n=>n.toLowerCase().includes(q));this.set(this.searchResultIndex<0?'Nessun risultato.':`Risultato: indice ${this.searchResultIndex}.`);}
    result(){return this.searchResultIndex;}
    downloadNow(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}
    download(blob,name){
      if(this.batchDownloads){
        this.pendingDownloads.push({blob,name:this.clean(name)});
        this.updateBatchControls();
        this.set(`File aggiunto alla raccolta: ${this.clean(name)} · ${this.pendingDownloads.length} file in attesa.`);
        return;
      }
      this.downloadNow(blob,name);
    }
    updateBatchControls(){
      if(!this.panel)return;
      const button=this.panel.querySelector('[data-batch-download]');
      const check=this.panel.querySelector('[data-batch-mode]');
      if(button){button.textContent=this.t('Download collected files')+` (${this.pendingDownloads.length})`;button.disabled=this.pendingDownloads.length===0;}
      if(check)check.checked=this.batchDownloads;
    }
    async downloadPending(){
      if(!this.pendingDownloads.length){this.set('La raccolta è vuota.');return;}
      try{
        const items=this.pendingDownloads.slice();
        this.set(`Preparazione ZIP: ${items.length} file · ${items.reduce((n,x)=>n+x.blob.size,0).toLocaleString()} byte.`);
        const Z=await this.loadZip(),zip=new Z(),used=new Map();
        for(const item of items){
          const original=this.clean(item.name);
          const dot=original.lastIndexOf('.');
          const stem=dot>0?original.slice(0,dot):original;
          const ext=dot>0?original.slice(dot):'';
          const count=used.get(original)||0;
          used.set(original,count+1);
          const unique=count===0?original:`${stem}_${count+1}${ext}`;
          zip.file(unique,item.blob);
        }
        const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:4}},m=>this.set(`Creazione raccolta ZIP: ${Math.floor(m.percent)}%`));
        this.downloadNow(blob,'BT3_Web_Modder_0.3.1_file_raccolti.zip');
        this.pendingDownloads.splice(0,items.length);
        this.updateBatchControls();
        this.set(`Raccolta scaricata: ${items.length} file · ZIP ${blob.size.toLocaleString()} byte.`);
      }catch(error){this.set('Download raccolta non riuscito: '+error.message);}
    }
    clean(n){return String(n||'file.bin').replace(/[\\/:*?"<>|]/g,'_');}
    async exportOne(a){const i=this.idx(a.I),e=this.entries[i];if(!this.afs||!e||!e.valid||e.isDirectory)return this.set('Invalid file index.');this.download(this.afs.slice(e.offset,e.offset+e.size),this.clean(this.names[i]));this.set('Export started.');}
    indexText(csv){const q=csv?',':'\t',quote=s=>csv?'"'+String(s).replace(/"/g,'""')+'"':s;return ['indice'+q+'nome'+q+'offset'+q+'dimensione'+q+'validita',...this.entries.map((e,i)=>[e.index,quote(this.names[i]),e.offset,e.size,e.valid?'OK':'FUORI ARCHIVIO'].join(q))].join('\n');}
    txt(){this.download(new Blob([this.indexText(false)],{type:'text/plain;charset=utf-8'}),'BT3_Web_Modder_indice.txt');this.set('TXT esportato.');}
    csv(){this.download(new Blob([this.indexText(true)],{type:'text/csv;charset=utf-8'}),'BT3_Web_Modder_indice.csv');this.set('CSV esportato.');}
    loadZip(){
      if(window.JSZip)return Promise.resolve(window.JSZip);
      if(this.zipPromise)return this.zipPromise;
      const pending=new Promise((ok,no)=>{
        const s=document.createElement('script');
        s.src=CDN;
        s.onload=()=>window.JSZip?ok(window.JSZip):no(Error('JSZip non disponibile.'));
        s.onerror=()=>no(Error('CDN JSZip non raggiungibile.'));
        document.head.appendChild(s);
      });
      const guarded=pending.catch(error=>{
        if(this.zipPromise===guarded)this.zipPromise=null;
        throw error;
      });
      this.zipPromise=guarded;
      return guarded;
    }
    async zip(){try{
      if(!this.afs || this.archiveType==='ISO')throw Error('Open an AFS or PAK archive before exporting its entries as ZIP.');const total=this.entries.reduce((a,e)=>a+(e.valid?e.size:0),0);
      this.set(`Caricamento JSZip… (${total.toLocaleString()} byte da preparare)`);const Z=await this.loadZip(),z=new Z();
      this.entries.forEach((e,i)=>{if(e.valid)z.file(this.clean(this.names[i]),this.afs.slice(e.offset,e.offset+e.size),{binary:true,compression:'STORE'});});
      const blob=await z.generateAsync({type:'blob',compression:'STORE'},m=>this.set(`Creazione ZIP: ${Math.floor(m.percent)}%`));
      this.download(blob,'BT3_Web_Modder_estratto.zip');this.set(`ZIP pronto: ${blob.size} byte.`);
    }catch(e){this.set('Errore ZIP: '+e.message);}}
    async loadLibArchive() {
      if (this.libArchivePromise) return this.libArchivePromise;
      this.libArchivePromise = (async () => {
        // libarchive.js è MIT e viene caricato solo quando si importa un RAR/7Z.
        // Il bundle worker contiene il motore WebAssembly; non viene incorporato nel progetto.
        const moduleUrl = 'https://cdn.jsdelivr.net/npm/libarchive.js@2.0.2/+esm';
        const workerUrl = 'https://cdn.jsdelivr.net/npm/libarchive.js@2.0.2/dist/worker-bundle.js';
        const mod = await import(moduleUrl);
        const Archive = mod.Archive || (mod.default && mod.default.Archive) || mod.default;
        if (!Archive || typeof Archive.open !== 'function' || typeof Archive.init !== 'function') {
          throw new Error('API libarchive.js non disponibile (Archive.open/init).');
        }
        Archive.init({ workerUrl });
        return Archive;
      })().catch(error => {
        this.libArchivePromise = null;
        throw error;
      });
      return this.libArchivePromise;
    }

    flattenArchiveFiles(tree) {
      const result = [];
      const isFileLike = value => value && typeof value.arrayBuffer === 'function' &&
        typeof value.size === 'number' && Number.isFinite(value.size);
      const walk = (node, prefix) => {
        if (!node || typeof node !== 'object') return;
        for (const [name, value] of Object.entries(node)) {
          if (!value) continue;
          const safeName = String(name).replace(/\\/g, '/').replace(/^\/+/, '');
          if (!safeName || safeName === '.' || safeName === '..') continue;
          if (isFileLike(value)) {
            const fullName = (prefix + safeName).replace(/\/+/g, '/');
            if (fullName.split('/').some(part => part === '..')) {
              throw new Error('Percorso interno non sicuro nell’archivio: ' + fullName);
            }
            result.push({ name: fullName, file: value });
          } else if (typeof value === 'object') {
            walk(value, prefix + safeName + '/');
          }
        }
      };
      walk(tree, '');
      return result;
    }

    async createAFSFromZIP() {
      let sourceFile = null;
      try {
        sourceFile = await this.pick('.zip,.rar,.7z,application/zip,application/x-rar-compressed,application/vnd.rar,application/x-7z-compressed,application/octet-stream');
        const extension = (sourceFile.name.match(/\.([^.]+)$/) || [,''])[1].toLowerCase();
        if (!['zip', 'rar', '7z'].includes(extension)) {
          throw new Error('Formato non supportato. Seleziona un file ZIP, RAR o 7Z.');
        }

        let files = [];
        if (extension === 'zip') {
          this.set('Caricamento archivio ZIP…');
          const Z = await this.loadZip();
          const archive = await Z.loadAsync(sourceFile);
          files = Object.keys(archive.files)
            .map(name => archive.files[name])
            .filter(entry => !entry.dir)
            .map(entry => ({ name: entry.name, read: () => entry.async('uint8array') }));
        } else {
          this.set(`Caricamento motore ${extension.toUpperCase()} (WebAssembly)…`);
          const Archive = await this.loadLibArchive();
          const archive = await Archive.open(sourceFile);
          const encrypted = await archive.hasEncryptedData();
          if (encrypted === true) {
            throw new Error('L’archivio è protetto da password. Questa versione non gestisce ancora archivi cifrati.');
          }
          this.set(`Estrazione ${extension.toUpperCase()}…`);
          const tree = await archive.extractFiles();
          files = this.flattenArchiveFiles(tree).map(item => ({
            name: item.name,
            read: async () => new Uint8Array(await item.file.arrayBuffer())
          }));
        }

        if (!files.length) throw new Error('L’archivio non contiene file estraibili.');
        if (files.length > 0xffffffff) throw new Error('Numero di file non supportato dal formato AFS.');

        // Gli archivi AFS usano offset/dimensioni a 32 bit e allineamento a 2048 byte.
        const n = files.length;
        const tableEnd = 8 + (n + 1) * 8;
        let cursor = Math.ceil(tableEnd / ALIGN) * ALIGN;
        const records = [];
        for (let i = 0; i < files.length; i++) {
          this.set(`Lettura ${extension.toUpperCase()}: ${i + 1}/${n} — ${files[i].name}`);
          let data = await files[i].read();
          if (!(data instanceof Uint8Array)) data = new Uint8Array(data);
          if (data.byteLength > 0xffffffff || cursor + data.byteLength > 0x100000000) {
            throw new Error('Il formato AFS a 32 bit non può superare 4 GiB di offset/dimensione.');
          }
          records.push({ name: files[i].name, data, offset: cursor, size: data.byteLength });
          cursor = Math.ceil((cursor + data.byteLength) / ALIGN) * ALIGN;
        }

        const header = new Uint8Array(tableEnd);
        header.set([65, 70, 83, 0]);
        const view = new DataView(header.buffer);
        view.setUint32(4, n, true);
        for (let i = 0; i < n; i++) {
          view.setUint32(8 + i * 8, records[i].offset, true);
          view.setUint32(12 + i * 8, records[i].size, true);
        }
        view.setUint32(8 + n * 8, 0, true);
        view.setUint32(12 + n * 8, 0, true);

        const parts = [header];
        let position = tableEnd;
        for (let i = 0; i < records.length; i++) {
          const rec = records[i];
          if (rec.offset > position) parts.push(new Uint8Array(rec.offset - position));
          parts.push(rec.data);
          position = rec.offset + rec.size;
          this.set(`Assemblaggio AFS: ${i + 1}/${n}`);
        }

        const blob = new Blob(parts, { type: 'application/octet-stream' });
        const baseName = sourceFile.name.replace(/\.(zip|rar|7z)$/i, '');
        this.download(blob, this.clean(baseName) + '.afs');
        this.set(`Nuovo AFS creato da ${extension.toUpperCase()}: ${n} file, ${blob.size.toLocaleString()} byte. I nomi restano nell’archivio originale, non nella tabella AFS.`);
      } catch (e) {
        if (e && /Selezione annullata|Nessun file selezionato/.test(e.message)) {
          this.set('Importazione annullata.');
        } else {
          this.set('Creazione AFS da ZIP/RAR/7Z non riuscita: ' + (e && e.message ? e.message : String(e)));
        }
      }
      this.render();
    }
    async createAFSFromArchive() { return this.createAFSFromZIP(); }

    async replaceSelectedEntry() {
      try {
        if (!this.afs || !['AFS','PAK'].includes(this.archiveType)) throw new Error('Apri prima un archivio AFS o PAK.');
        const index=this.selectedIndex, entry=this.entries[index];
        if (!entry || !entry.valid) throw new Error('Seleziona una voce valida da sostituire.');
        const file=await this.pick('*/*');
        await this.pluginReplaceEntry(index,file);
        const ext=this.archiveType.toLowerCase();
        const base=(this.archiveName||('archive.'+ext)).replace(/\.(afs|pak)$/i,'');
        const filename=this.clean(base+'_entry_'+index+'_replaced.'+ext);
        this.pluginDownloadArchive(filename);
        this.set(`Voce ${index} sostituita e archivio ${this.archiveType} ricostruito e verificato: ${filename}`);
      } catch(error) {
        if (error?.message!=='Selezione annullata.') this.set('Sostituzione singola: '+error.message);
      }
      this.render();
    }
    async replace(a){try{
      if(!this.afs || this.archiveType !== 'AFS')throw Error('La sostituzione è disponibile solo per AFS.');const i=this.idx(a.I),old=this.entries[i];if(!old||!old.valid)throw Error('Indice non valido.');
      const f=await this.pick('*/*'),sorted=[...this.entries].sort((x,y)=>x.offset-y.offset);let prev=0;
      for(const e of sorted){if(!e.valid||e.offset<prev)throw Error('Voci sovrapposte o incomplete: ricostruzione annullata.');prev=e.offset+e.size;}
      if(f.size<=old.size){
        const parts=[];let cur=0;
        for(const e of sorted){if(e.offset>cur)parts.push(this.afs.slice(cur,e.offset));if(e.index===i){parts.push(f);if(old.size>f.size)parts.push(new Uint8Array(old.size-f.size));}else parts.push(this.afs.slice(e.offset,e.offset+e.size));cur=e.offset+e.size;}
        if(cur<this.afs.size)parts.push(this.afs.slice(cur));this.download(new Blob(parts),'BT3_Web_Modder_sostituito.afs');
        this.set('Sostituzione completata: dimensione originale mantenuta con padding zero.');return;
      }
      const rebuilt=await this.rebuildArchiveBlob('AFS',this.afs,this.entries,i,f);
      const checked=await this.parseAFSBlob(rebuilt,'rebuilt AFS');
      if(checked.entries.length!==this.entries.length||checked.entries.some(x=>!x.valid))throw Error('AFS rebuild verification failed.');
      this.download(rebuilt,'BT3_Web_Modder_rebuilt.afs');this.set('AFS rebuilt: offsets, sizes and embedded metadata were preserved/updated.');
    }catch(e){this.set('Sostituzione annullata: '+e.message);}}

    chooseAFS() { return this.loadAFS(); }
    choosePAK() { return this.loadPAK(); }
    openNestedArchive() { return this.openSelectedEntry(); }
    backArchive() { return this.goBackArchive(); }
    chooseAFL() { return this.loadAFL(); }
    extract(args) { return this.exportOne({I: args.INDEX}); }
    exportZIP() { return this.zip(); }
    getName(args) { return this.name({I: args.INDEX}); }
    getSize(args) { return this.size({I: args.INDEX}); }
    getCount() { return this.count(); }
    getSearchResult() { return this.result(); }
    getList() {
      return JSON.stringify(this.entries.map((e,i)=>({
        indice:e.index, nomeAFL:this.names[i] || '', nomeOriginalAFS:null,
        offset:e.offset, dimensione:e.size, valido:e.valid
      })));
    }
    searchExact(args) {
      const q = String(args.NAME || '').toLowerCase();
      this.searchResultIndex = this.names.findIndex(n => String(n).toLowerCase() === q);
      this.set(this.searchResultIndex >= 0 ? 'Trovato indice ' + this.searchResultIndex : 'File non trovato');
      if (this.panel) {
        const input = this.panel.querySelector('[data-q]');
        if (input) { input.value = args.NAME || ''; this.render(); }
      }
    }
    btn(label, fn) {
      const b=document.createElement('button'); b.textContent=label;
      Object.assign(b.style,{padding:'8px',borderRadius:'6px',background:'#294967',color:'white',border:'1px solid #789'});
      b.onclick=fn; return b;
    }
    openExplorer() {
      if (!this.panel) this.createPanel();
      this.panel.style.display='flex'; this.render();
    }
    createPanel() {
      const p=document.createElement('div'); this.panel=p;
      Object.assign(p.style,{position:'fixed',inset:'5%',zIndex:'2147483646',display:'flex',flexDirection:'column',background:'#101923',color:'#edf4fb',border:'1px solid #496987',borderRadius:'12px',padding:'12px',fontFamily:'Arial,sans-serif',boxShadow:'0 12px 40px #0008'});
      const top=document.createElement('div');
      Object.assign(top.style,{display:'flex',gap:'8px',alignItems:'center',marginBottom:'8px',flexWrap:'wrap'});
      const title=document.createElement('b'); title.textContent='BT3 Web Modder — '+this.t('Archive diagnostics'); title.style.flex='1';
      const q=document.createElement('input'); q.type='search'; q.placeholder=this.t('Search name or entry'); q.setAttribute('data-q','1');
      const language=document.createElement('select'); language.setAttribute('aria-label','Interface language');
      [['it','Italiano'],['es','Español'],['pt','Português'],['en','English'],['uk','Українська'],['ru','Русский']].forEach(([code,label])=>{const o=document.createElement('option');o.value=code;o.textContent=label;language.appendChild(o);}); language.value=this.lang; language.onchange=()=>this.setLanguage(language.value);
      const batchLabel=document.createElement('label');
      Object.assign(batchLabel.style,{display:'inline-flex',alignItems:'center',gap:'5px',fontSize:'12px',whiteSpace:'nowrap',cursor:'pointer'});
      const batchCheck=document.createElement('input');batchCheck.type='checkbox';batchCheck.checked=this.batchDownloads;batchCheck.setAttribute('data-batch-mode','1');
      batchCheck.addEventListener('change',()=>{this.batchDownloads=batchCheck.checked;this.set(this.batchDownloads?'Download differiti: i file verranno raccolti in memoria fino al download ZIP finale.':'Download immediati attivati.');});
      const batchText=document.createElement('span');batchText.textContent=this.t('Download each file immediately');
      batchLabel.append(batchCheck,batchText);
      const batchButton=this.btn(this.t('Download collected files')+` (${this.pendingDownloads.length})`,()=>this.downloadPending());
      batchButton.setAttribute('data-batch-download','1');batchButton.disabled=this.pendingDownloads.length===0;
      const close=this.btn(this.t('Close'),()=>p.style.display='none'); top.append(title,language,q,batchLabel,batchButton,close);
      const heads=document.createElement('div'); heads.textContent=this.t('NAME / ENTRY                         TYPE / DETAILS');
      Object.assign(heads.style,{display:'grid',gridTemplateColumns:'1fr 1fr',padding:'9px',background:'#20364b',fontWeight:'bold',gap:'8px'});
      const list=document.createElement('div'); list.setAttribute('data-list','1');
      Object.assign(list.style,{overflowY:'auto',flex:'1',minHeight:'80px',border:'1px solid #354b60'});
      const foot=document.createElement('div');
      Object.assign(foot.style,{display:'flex',gap:'6px',flexWrap:'wrap',marginTop:'8px'});
      const pluginActions=document.createElement('div'); pluginActions.setAttribute('data-plugin-actions','1');
      Object.assign(pluginActions.style,{display:'contents'});
      foot.append(this.btn(this.t('Open ISO image'),()=>this.loadISO()),
        this.btn(this.t('Open AFS'),()=>this.loadAFS()),
        this.btn(this.t('Open PAK'),()=>this.loadPAK()),
        this.btn(this.t('Open selected'),()=>this.openSelectedEntry()),
        this.btn(this.t('Back'),()=>this.goBackArchive()),
        this.btn(this.t('Extract selected'),()=>this.extractSelected()),
        this.btn(this.t('Replace selected AFS or PAK entry with a local file'),()=>this.replaceSelectedEntry()),
        this.btn(this.t('Export ZIP'),()=>this.exportZIP()),
        this.btn(this.t('Create AFS from ZIP'),()=>this.createAFSFromArchive()),
        this.btn('Editor parametri personaggi',()=>this.openCharacterInfoEditor()), pluginActions);
      const license=document.createElement('small');
      license.textContent='BT3 C core 0.4.0 · GPL-3.0 · software senza garanzia · licenza completa inclusa nel pacchetto.';
      license.style.cssText='color:#91a8bc;font-size:10px;margin-top:5px';
      const st=document.createElement('small'); st.setAttribute('data-status','1'); st.style.marginTop='7px';
      p.append(top,heads,list,foot,license,st); document.body.appendChild(p);
      q.addEventListener('input',()=>this.render());
      this.updateBatchControls();
    }
    render() {
      if(!this.panel) return;
      const list=this.panel.querySelector('[data-list]'), q=this.panel.querySelector('[data-q]'),
        st=this.panel.querySelector('[data-status]'), term=q?q.value.toLowerCase().trim():'';
      const title=this.panel.querySelector('b');
      if(title) title.textContent=`BT3 Web Modder — ${this.archiveType}: ${this.archiveName || 'nessun archivio'}`;
      list.replaceChildren();
      this.entries.filter(e=>!term||String(this.names[e.index]||'').toLowerCase().includes(term)).forEach(e=>{
        const r=document.createElement('div');
        Object.assign(r.style,{display:'grid',gridTemplateColumns:'1fr auto',gap:'8px',padding:'9px',borderBottom:'1px solid #2b4053',cursor:'pointer'});
        const l=document.createElement('div'); l.textContent=this.names[e.index]||`elemento_${String(e.index).padStart(4,'0')}.bin`;
        const right=document.createElement('div'); right.textContent=this.archiveType==='ISO'?(e.isDirectory?'Folder':'ISO file'):(this.archiveType==='PAK'?'PAK entry':'AFS entry');
        Object.assign(right.style,{color:'#aab8c5',fontStyle:'italic'});
        const meta=document.createElement('small');
        meta.textContent=(this.archiveType==='ISO'?'LBA '+(e.extentLba??'-')+' · ':'')+'Index '+e.index+' · '+e.size.toLocaleString()+' bytes · offset '+e.offset.toLocaleString();
        Object.assign(meta.style,{gridColumn:'1 / -1',color:'#8fa8bf'});
        r.append(l,right,meta);
        if(this.selectedIndex===e.index) {
          r.style.background='#294967';
          const cached=this.archiveType==='ISO'||e.isDirectory?null:this.qrsCache.get(e.index);
          if(cached && typeof cached.then !== 'function' && cached) this.showQRSPreview(r,cached);
          else if(cached === null) {
            const no=document.createElement('small'); no.textContent='Nessun candidato QRS trovato'; no.style.color='#9aabba'; no.style.gridColumn='1 / -1'; r.appendChild(no);
          } else if(this.archiveType!=='ISO' && !e.isDirectory && (!cached || (cached && typeof cached.then === 'function'))) {
            const wait=document.createElement('small'); wait.textContent='Controllo anteprima QRS…'; wait.style.color='#9aabba'; wait.style.gridColumn='1 / -1'; r.appendChild(wait);
          }
        }
        r.onclick=()=>{
          this.selectedIndex=e.index;
          this.emitPluginEvent('entry-selected',{index:e.index,name:this.names[e.index],archiveType:this.archiveType,size:e.size});
          // Update the row in place: re-rendering on the first click detaches
          // it and can prevent the browser from dispatching the dblclick event.
          for (const row of list.children) {
            row.style.background=row===r?'#294967':'';
            row.querySelectorAll('[data-qrs-preview],[data-qrs-wait],[data-qrs-none]').forEach(node=>node.remove());
          }
          if(this.archiveType!=='ISO' && !e.isDirectory) {
            const wait=document.createElement('small'); wait.dataset.qrsWait='1'; wait.textContent='Controllo anteprima QRS…';
            wait.style.cssText='color:#9aabba;grid-column:1 / -1'; r.appendChild(wait);
            this.inspectQRS(e.index).then(info=>{
              if(this.selectedIndex!==e.index || !r.isConnected) return;
              r.querySelectorAll('[data-qrs-wait]').forEach(node=>node.remove());
              this.qrsPreview=info;
              if(info) this.showQRSPreview(r,info);
              else { const no=document.createElement('small'); no.dataset.qrsNone='1'; no.textContent='Nessun candidato QRS trovato'; no.style.cssText='color:#9aabba;grid-column:1 / -1'; r.appendChild(no); }
            }).catch(err=>{
              this.qrsCache.set(e.index,null);
              if(this.selectedIndex===e.index && r.isConnected){r.querySelectorAll('[data-qrs-wait]').forEach(node=>node.remove());this.set('QRS inspection failed: '+err.message);}
            });
          }
          if(st) st.textContent=this.status+' | '+list.children.length+'/'+this.entries.length+' voci | livelli annidati: '+this.archiveStack.length;
        };
        r.ondblclick=()=>{
          this.selectedIndex=e.index;
          if (this.archiveType==='PAK' && this.names[e.index]==='common_character_info.dat') this.openCharacterInfoEditor();
          else this.openSelectedEntry();
        };
        list.appendChild(r);
      });
      const pluginActions=this.panel.querySelector('[data-plugin-actions]');
      if(pluginActions){pluginActions.replaceChildren();const context=this.getPluginContext();
        for(const plugin of this.plugins.values()){let supported=false;try{supported=!!plugin.supports(context);}catch(error){console.error('[BT3 Web Modder plugin supports]',plugin.id,error);}
          if(supported)pluginActions.appendChild(this.btn(plugin.name,()=>this.runPlugin(plugin.id)));}}
      if(st) st.textContent=this.status+' | '+list.children.length+'/'+this.entries.length+' voci | livelli annidati: '+this.archiveStack.length;
    }
    async extractSelected() {
      if(this.selectedIndex<0){this.set('Seleziona prima una riga');this.render();return;}
      await this.exportOne({I:this.selectedIndex}); this.render();
    }
    async exportAll() {
      if(!this.afs){this.set('Carica prima un AFS');return;}
      let ok=0,skip=0;
      for(let i=0;i<this.entries.length;i++){
        const e=this.entries[i];
        if(!e.valid){skip++;continue;}
        this.download(this.afs.slice(e.offset,e.offset+e.size),this.clean(this.names[i]));
        ok++; await new Promise(r=>setTimeout(r,250));
      }
      this.set('Download avviati: '+ok+'; saltati: '+skip+'. Il browser potrebbe chiedere di consentire download multipli.');
    }

    async openCharacterInfoEditor() {
      try {
        let blob, source={kind:'standalone',index:-1};
        if (this.archiveType==='PAK' && this.names[this.selectedIndex]==='common_character_info.dat' && this.entries[this.selectedIndex]?.valid) {
          source={kind:'archive',index:this.selectedIndex};
          blob=await this.getPluginEntryBlob(this.selectedIndex);
        } else {
          const file=await this.pick('.dat,application/octet-stream');
          blob=file; source={kind:'standalone',index:-1,name:file.name};
        }
        if (blob.size===0 || blob.size%16!==0) throw new Error('Il DAT deve contenere record da 16 byte (4 interi a 32 bit).');
        if (blob.size/16>10000) throw new Error('Numero di record non plausibile.');
        const buffer=await blob.arrayBuffer(), view=new DataView(buffer), records=[];
        for(let i=0;i<buffer.byteLength/16;i++) records.push({hp:view.getInt32(i*16,true),ki:view.getInt32(i*16+4,true),maxKi:view.getInt32(i*16+8,true),blast:view.getInt32(i*16+12,true)});
        this.characterInfoEditor={records,originalRecords:records.map(r=>({...r})),source,dirty:false,originalSize:blob.size};
        this.renderCharacterInfoEditor();
        this.set(`Editor parametri aperto: ${records.length} record.`); this.render();
      } catch(error) { if(error?.message!=='Selezione annullata.') this.set('Editor DAT: '+error.message); this.render(); }
    }
    renderCharacterInfoEditor() {
      const state=this.characterInfoEditor; if(!state)return;
      if(!this.characterInfoPanel){
        const p=document.createElement('div'); this.characterInfoPanel=p;
        Object.assign(p.style,{position:'fixed',inset:'3%',zIndex:'2147483647',display:'flex',flexDirection:'column',gap:'8px',background:'#111b26',color:'#edf4fb',border:'1px solid #6685a2',borderRadius:'12px',padding:'12px',fontFamily:'Arial,sans-serif',boxShadow:'0 12px 40px #000b'});
        const top=document.createElement('div'); Object.assign(top.style,{display:'flex',gap:'8px',alignItems:'center',flexWrap:'wrap'});
        const title=document.createElement('b'); title.textContent='Editor common_character_info.dat'; title.style.flex='1';
        const search=document.createElement('input'); search.type='search'; search.placeholder='Filtra per indice'; search.dataset.charSearch='1';
        const close=this.btn('Chiudi',()=>{p.remove();this.characterInfoPanel=null;this.characterInfoEditor=null;});
        top.append(title,search,close);
        const note=document.createElement('small'); note.textContent='Record da 16 byte · little-endian · Initial_HP, Initial_KI, Max_Ki, Max_Blast_Units';
        const wrap=document.createElement('div'); wrap.dataset.charTable='1'; Object.assign(wrap.style,{overflow:'auto',flex:'1',border:'1px solid #34495d',minHeight:'100px'});
        const foot=document.createElement('div'); Object.assign(foot.style,{display:'flex',gap:'8px',flexWrap:'wrap'});
        foot.append(this.btn('Importa DAT',()=>this.importCharacterInfoDAT()),this.btn('Esporta DAT',()=>this.exportCharacterInfoDAT()),this.btn('Applica al PAK',()=>this.saveCharacterInfoToArchive()),this.btn('Esporta PAK modificato',()=>this.exportCharacterInfoPAK()),this.btn('Ripristina valori iniziali',()=>this.resetCharacterInfoEditor()));
        const status=document.createElement('small'); status.dataset.charStatus='1';
        p.append(top,note,wrap,foot,status); document.body.appendChild(p);
        search.addEventListener('input',()=>this.renderCharacterInfoRows());
        wrap.addEventListener('change',ev=>{const input=ev.target.closest('input[data-field]');if(!input)return;const row=Number(input.dataset.row),field=input.dataset.field,value=Number(input.value);if(!Number.isSafeInteger(value)||value<0||value>2147483647){input.setCustomValidity('Inserire un intero tra 0 e 2147483647');input.reportValidity();return;}input.setCustomValidity('');state.records[row][field]=value;state.dirty=true;this.updateCharacterInfoStatus();});
      }
      this.renderCharacterInfoRows(); this.updateCharacterInfoStatus();
    }
    renderCharacterInfoRows(){
      const p=this.characterInfoPanel,state=this.characterInfoEditor;if(!p||!state)return;
      const wrap=p.querySelector('[data-char-table]'),term=p.querySelector('[data-char-search]').value.trim();
      const table=document.createElement('table');Object.assign(table.style,{width:'100%',borderCollapse:'collapse',fontSize:'13px'});
      const head=document.createElement('thead'),hr=document.createElement('tr');
      ['Indice','Initial_HP','Initial_KI','Max_Ki','Max_Blast_Units'].forEach(t=>{const th=document.createElement('th');th.textContent=t;Object.assign(th.style,{position:'sticky',top:'0',background:'#263d52',padding:'8px',textAlign:'left'});hr.appendChild(th);});head.appendChild(hr);table.appendChild(head);
      const body=document.createElement('tbody');
      state.records.forEach((rec,i)=>{if(term&&!String(i).includes(term))return;const tr=document.createElement('tr');tr.style.borderBottom='1px solid #2b4053';const ix=document.createElement('td');ix.textContent=String(i);ix.style.padding='5px 8px';tr.appendChild(ix);
        [['hp','hp'],['ki','ki'],['maxKi','maxKi'],['blast','blast']].forEach(([field])=>{const td=document.createElement('td'),input=document.createElement('input');input.type='number';input.step='1';input.min='0';input.max='2147483647';input.value=String(rec[field]);input.dataset.row=String(i);input.dataset.field=field;Object.assign(input.style,{width:'100%',minWidth:'76px',boxSizing:'border-box',padding:'5px',background:'#172635',color:'#fff',border:'1px solid #526b82',borderRadius:'4px'});td.style.padding='3px';td.appendChild(input);tr.appendChild(td);});body.appendChild(tr);});
      table.appendChild(body);wrap.replaceChildren(table);
    }
    updateCharacterInfoStatus(){const p=this.characterInfoPanel,s=this.characterInfoEditor;if(!p||!s)return;const el=p.querySelector('[data-char-status]');el.textContent=`${s.records.length} record · ${s.dirty?'Modifiche non salvate':'Nessuna modifica'} · sorgente: ${s.source.kind==='archive'?'PAK, entry '+s.source.index:(s.source.name||'DAT esterno')}`;}
    characterInfoBlob(){const s=this.characterInfoEditor;if(!s)throw new Error('Editor non aperto.');const buffer=new ArrayBuffer(s.records.length*16),view=new DataView(buffer);s.records.forEach((r,i)=>{[['hp','hp'],['ki','ki'],['maxKi','maxKi'],['blast','blast']].forEach(([f])=>{const v=Number(r[f]);if(!Number.isInteger(v)||v<0||v>2147483647)throw new Error(`Valore non valido nel record ${i}, campo ${f}.`);view.setInt32(i*16+({hp:0,ki:4,maxKi:8,blast:12}[f]),v,true);});});return new Blob([buffer],{type:'application/octet-stream'});}
    async exportCharacterInfoDAT(){try{const blob=this.characterInfoBlob();this.download(blob,'common_character_info_edited.dat');this.set('DAT esportato.');this.updateCharacterInfoStatus();}catch(e){this.set('Esportazione DAT: '+e.message);}}
    async importCharacterInfoDAT(){try{const f=await this.pick('.dat,application/octet-stream');if(f.size%16!==0||!f.size)throw new Error('Il DAT deve essere divisibile per 16 byte.');const v=new DataView(await f.arrayBuffer()),records=[];for(let i=0;i<f.size/16;i++)records.push({hp:v.getInt32(i*16,true),ki:v.getInt32(i*16+4,true),maxKi:v.getInt32(i*16+8,true),blast:v.getInt32(i*16+12,true)});const prior=this.characterInfoEditor.source,priorCount=this.characterInfoEditor.records.length;this.characterInfoEditor.records=records;this.characterInfoEditor.originalRecords=records.map(r=>({...r}));this.characterInfoEditor.source=(prior.kind==='archive'&&records.length===priorCount)?prior:{kind:'standalone',index:-1,name:f.name};this.characterInfoEditor.dirty=this.characterInfoEditor.source.kind==='archive';this.renderCharacterInfoRows();this.updateCharacterInfoStatus();this.set(`Importati ${records.length} record da ${f.name}.`);}catch(e){if(e?.message!=='Selezione annullata.')this.set('Importazione DAT: '+e.message);}}
    resetCharacterInfoEditor(){const s=this.characterInfoEditor;if(!s)return;s.records=s.originalRecords.map(r=>({...r}));s.dirty=false;this.renderCharacterInfoRows();this.updateCharacterInfoStatus();}
    async saveCharacterInfoToArchive(){try{const s=this.characterInfoEditor;if(!s||s.source.kind!=='archive')throw new Error('Apri common_character_info.dat direttamente dal PAK per applicare le modifiche all’archivio.');const blob=this.characterInfoBlob();await this.pluginReplaceEntry(s.source.index,blob);this.names=this.getResidentBattleParamNames();s.dirty=false;this.set('common_character_info.dat aggiornato nel PAK in memoria.');this.render();this.updateCharacterInfoStatus();}catch(e){this.set('Salvataggio nel PAK: '+e.message);}}
    exportCharacterInfoPAK(){try{if(this.characterInfoEditor?.source.kind!=='archive')throw new Error('Questa sessione non è collegata a un PAK.');this.pluginDownloadArchive((this.archiveName||'resident_battle_param.pak').replace(/\.pak$/i,'')+'_edited.pak');}catch(e){this.set('Esportazione PAK: '+e.message);}}
    async inspectTexFile() {
      try {
        if (this.selectedIndex < 0) throw new Error('Seleziona prima una voce TexFile.');
        const blob = await this.getPluginEntryBlob(this.selectedIndex);
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const info = await this.wasmInspectTexFile(bytes);
        this.lastTexFileInfo = { archive: this.archiveName, entryIndex: this.selectedIndex, ...info };
        this.set(`TexFile C/WASM: ${info.entryCount} entry, tabella a 0x${info.entriesOffset.toString(16).toUpperCase()}.`);
      } catch (error) { this.set('Analisi TexFile: ' + error.message); }
      this.render();
    }
    getTexFileInfo() { return this.lastTexFileInfo ? JSON.stringify(this.lastTexFileInfo) : ''; }
    async scanModelVif() {
      try {
        if (this.selectedIndex < 0) throw new Error('Seleziona prima uno stream VIF.');
        const blob = await this.getPluginEntryBlob(this.selectedIndex);
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const info = await this.wasmScanModelVif(bytes);
        this.lastModelVifInfo = { archive: this.archiveName, entryIndex: this.selectedIndex, ...info };
        this.set(`VIF C/WASM: ${info.referenceCount} riferimenti TEX0 · min TBP ${info.minTBP} · min CBP ${info.minCBP}.`);
      } catch (error) { this.set('Analisi VIF: ' + error.message); }
      this.render();
    }
    getModelVifInfo() { return this.lastModelVifInfo ? JSON.stringify(this.lastModelVifInfo) : ''; }
    async rebaseModelVif(args) {
      try {
        if (this.selectedIndex < 0) throw new Error('Seleziona prima uno stream VIF.');
        if (!['AFS','PAK'].includes(this.archiveType)) throw new Error('La modifica VIF richiede una voce AFS o PAK.');
        const params = {};
        for (const key of ['TBP','CBP','TBP2','CBP2']) {
          const value = Number(args[key]);
          if (!Number.isInteger(value) || value < 0 || value > 0x3FFF) throw new Error(key + ' deve essere compreso tra 0 e 16383.');
          params[key.toLowerCase()] = value;
        }
        const index = this.selectedIndex;
        const blob = await this.getPluginEntryBlob(index);
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const result = await this.wasmRebaseModelVif(bytes, params);
        await this.pluginReplaceEntry(index, new Blob([result.bytes], {type:'application/octet-stream'}));
        this.lastModelVifInfo = { archive: this.archiveName, entryIndex: index, referenceCount: result.referenceCount, minTBP: result.minTBP, minCBP: result.minCBP, source: result.source, rebased: true };
        this.set(`VIF aggiornato con il core C/WASM: entry ${index}. Esporta l’archivio per salvare il risultato.`);
      } catch (error) { this.set('Ricalcolo VIF: ' + error.message); }
      this.render();
    }
    state(){return this.status;}
  }
  Scratch.extensions.register(new BT3WebModder());
})(Scratch);