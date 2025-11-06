export function encodeVarint(num: number): Uint8Array {
  const bytes: number[] = [];
  while (num > 0x7f) {
    bytes.push((num & 0x7f) | 0x80);
    num >>>= 7;
  }
  bytes.push(num & 0x7f);
  return new Uint8Array(bytes);
}

// Simple protobuf encoder for string fields
export function encodeString(fieldNumber: number, value: string): Uint8Array {
  const encoded = new TextEncoder().encode(value);
  const tag = (fieldNumber << 3) | 2; // wire type 2 = length-delimited
  const tagBytes = encodeVarint(tag);
  const lengthBytes = encodeVarint(encoded.length);
  return new Uint8Array([...tagBytes, ...lengthBytes, ...encoded]);
}
