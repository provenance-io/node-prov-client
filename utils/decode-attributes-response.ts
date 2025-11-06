import protobufjs from "protobufjs";
import { decodeTag, decodePagination } from "./decode-functions.ts";

const { Reader } = protobufjs;

export function decodeAttributesResponse(data: Uint8Array) {
  const reader = Reader.create(data);
  const response: any = {
    accounts: [],
    pagination: {
      next_key: null,
      total: "0",
    },
  };

  while (reader.pos < reader.len) {
    const [fieldNumber, wireType] = decodeTag(reader);

    if (fieldNumber === 1 && wireType === 2) {
      // Field 1 = accounts (repeated string)
      response.accounts.push(reader.string());
    } else if (fieldNumber === 99 && wireType === 2) {
      // Field 99 = pagination
      const length = reader.uint32();
      const endPos = reader.pos + length;
      const paginationData = data.slice(reader.pos, endPos);
      reader.pos = endPos;
      response.pagination = decodePagination(paginationData);
    } else {
      reader.skipType(wireType);
    }
  }

  return response;
}
