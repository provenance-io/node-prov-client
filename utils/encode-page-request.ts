import { encodeVarint } from "./encode-string.ts";

// Helper function to safely concat Uint8Arrays
export function concatUint8Arrays(arrays: Uint8Array[]): Uint8Array {
  const totalLength = arrays.reduce((sum, arr) => sum + arr.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;

  for (const arr of arrays) {
    result.set(arr, offset);
    offset += arr.length;
  }

  return result;
}

// Encode PageRequest with next_key
export function encodePageRequest(nextKeyBytes: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = [];

  // Field 1 = next_key (bytes)
  if (nextKeyBytes && nextKeyBytes.length > 0) {
    const tag = (1 << 3) | 2; // field 1, wire type 2
    const tagBytes = encodeVarint(tag);
    const lengthBytes = encodeVarint(nextKeyBytes.length);
    parts.push(tagBytes, lengthBytes, nextKeyBytes);
  }

  // Combine all parts
  const combined = concatUint8Arrays(parts);

  // Wrap in field 99 (pagination field in the request)
  const tag99 = (99 << 3) | 2; // field 99, wire type 2
  const tag99Bytes = encodeVarint(tag99);
  const lengthBytes = encodeVarint(combined.length);

  return concatUint8Arrays([tag99Bytes, lengthBytes, combined]);
}
