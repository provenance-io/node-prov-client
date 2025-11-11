import { concatUint8Arrays, encodePageRequest } from "./encode-page-request.ts";
import { encodeString } from "./encode-string.ts";

export function encodeAllBalancesRequest(
  address: string,
  nextKey?: Uint8Array
): Uint8Array {
  const parts: Uint8Array[] = [];

  // Field 1 = address (string)
  parts.push(encodeString(1, address));

  // Field 2 = pagination (PageRequest message)

  if (nextKey) {
    parts.push(encodePageRequest(nextKey, undefined, 2));
  }

  return concatUint8Arrays(parts);
}
