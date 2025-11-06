import protobufjs from "protobufjs";

const { Reader } = protobufjs;

export function decodePagination(data: Uint8Array) {
  const reader = Reader.create(data);
  const pagination: any = {
    next_key: null,
    total: "0",
  };

  while (reader.pos < reader.len) {
    const [fieldNumber, wireType] = decodeTag(reader);

    if (fieldNumber === 1 && wireType === 2) {
      // next_key (bytes)
      const keyLength = reader.uint32();
      const keyBytes = data.slice(reader.pos, reader.pos + keyLength);
      reader.pos += keyLength;
      // Convert to base64 for JSON serialization
      pagination.next_key = btoa(String.fromCharCode(...keyBytes));
    } else if (fieldNumber === 2 && wireType === 0) {
      // total (varint)
      pagination.total = reader.uint64().toString();
    } else {
      reader.skipType(wireType);
    }
  }

  return pagination;
}

export function decodeTag(reader: any): [number, number] {
  const tag = reader.uint32();
  return [tag >> 3, tag & 7];
}
