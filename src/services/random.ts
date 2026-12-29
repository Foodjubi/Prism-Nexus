import * as Crypto from "expo-crypto";
import type { RandomProvider } from "../engine/types.ts";
export function secureRandom(): RandomProvider {
  let bytes: Uint8Array<ArrayBufferLike> = new Uint8Array(0),
    i = 0;
  return {
    next() {
      if (i + 4 > bytes.length) {
        bytes = Crypto.getRandomBytes(256);
        i = 0;
      }
      const n = new DataView(bytes.buffer, bytes.byteOffset + i, 4).getUint32(
        0,
      );
      i += 4;
      return n / 4294967296;
    },
  };
}
export const uniqueId = () => Crypto.randomUUID();
