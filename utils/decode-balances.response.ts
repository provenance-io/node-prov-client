import protobufjs from "protobufjs";
import { decodeTag, decodePagination } from "./decode-functions.ts";

const { Reader } = protobufjs;

// Decode individual Coin
function decodeCoin(data: Uint8Array) {
  const reader = Reader.create(data);
  const coin: any = {
    denom: "",
    amount: "",
  };

  while (reader.pos < reader.len) {
    const [fieldNumber, wireType] = decodeTag(reader);

    if (fieldNumber === 1 && wireType === 2) {
      // Field 1 = denom (string)
      coin.denom = reader.string();
    } else if (fieldNumber === 2 && wireType === 2) {
      // Field 2 = amount (string)
      coin.amount = reader.string();
    } else {
      reader.skipType(wireType);
    }
  }

  return coin;
}

export function decodeAllBalancesResponse(data: Uint8Array) {
  const reader = Reader.create(data);
  const response: any = {
    balances: [],
    pagination: {
      next_key: null,
      total: "0",
    },
  };

  while (reader.pos < reader.len) {
    const [fieldNumber, wireType] = decodeTag(reader);

    if (fieldNumber === 1 && wireType === 2) {
      // Field 1 = balances (repeated Coin)
      const length = reader.uint32();
      const endPos = reader.pos + length;
      const coinData = data.slice(reader.pos, endPos);
      reader.pos = endPos;
      response.balances.push(decodeCoin(coinData));
    } else if (fieldNumber === 2 && wireType === 2) {
      // Field 2 = pagination (PageResponse)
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
