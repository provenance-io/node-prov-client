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

export function encodePageRequest(
  nextKeyBytes?: Uint8Array,
  limit?: number,
  wrapInField?: number // Optional: wrap in a specific field (e.g., 99 or 2)
): Uint8Array {
  const parts: Uint8Array[] = [];

  // Field 1 = key (bytes) - only if we have a nextKey for pagination
  if (nextKeyBytes && nextKeyBytes.length > 0) {
    const tag = (1 << 3) | 2; // field 1, wire type 2
    const tagBytes = encodeVarint(tag);
    const lengthBytes = encodeVarint(nextKeyBytes.length);
    parts.push(tagBytes, lengthBytes, nextKeyBytes);
  }

  // Field 2 = limit (uint64) - page size
  if (limit !== undefined && limit > 0) {
    const tag = (2 << 3) | 0; // field 2, wire type 0 (varint)
    const tagBytes = encodeVarint(tag);
    const limitBytes = encodeVarint(limit);
    parts.push(tagBytes, limitBytes);
  }

  // Field 3 = count_total (bool) - usually false for queries
  // We skip this as it defaults to false

  if (parts.length === 0) {
    return new Uint8Array(); // Empty pagination
  }

  const combined = concatUint8Arrays(parts);

  // If wrapInField is specified, wrap the PageRequest in that field
  if (wrapInField !== undefined) {
    const wrapTag = (wrapInField << 3) | 2; // wire type 2 for length-delimited
    const wrapTagBytes = encodeVarint(wrapTag);
    const lengthBytes = encodeVarint(combined.length);
    return concatUint8Arrays([wrapTagBytes, lengthBytes, combined]);
  }

  // Otherwise return the raw PageRequest (for use in field 2 of QueryAllBalancesRequest)
  return combined;
}

// Encode PageRequest with next_key
// export function encodePageRequest(nextKeyBytes: Uint8Array): Uint8Array {
//   const parts: Uint8Array[] = [];

//   // Field 1 = next_key (bytes)
//   if (nextKeyBytes && nextKeyBytes.length > 0) {
//     const tag = (1 << 3) | 2; // field 1, wire type 2
//     const tagBytes = encodeVarint(tag);
//     const lengthBytes = encodeVarint(nextKeyBytes.length);
//     parts.push(tagBytes, lengthBytes, nextKeyBytes);
//   }

//   // Combine all parts
//   const combined = concatUint8Arrays(parts);

//   // Wrap in field 99 (pagination field in the request)
//   const tag99 = (99 << 3) | 2; // field 99, wire type 2
//   const tag99Bytes = encodeVarint(tag99);
//   const lengthBytes = encodeVarint(combined.length);

//   return concatUint8Arrays([tag99Bytes, lengthBytes, combined]);
// }
