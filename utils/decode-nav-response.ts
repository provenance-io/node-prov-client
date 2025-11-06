import protobufjs from "protobufjs";
import { decodeTag } from "./decode-functions.ts";

const { Reader } = protobufjs;

// Query path
const path = "/provenance.metadata.v1.Query/ScopeNetAssetValues";

// Decoding function
export function decodeNavResponse(data: Uint8Array) {
  const reader = Reader.create(data);
  const response: any = {
    net_asset_values: [],
  };

  while (reader.pos < reader.len) {
    const [fieldNumber, wireType] = decodeTag(reader);

    if (fieldNumber === 1 && wireType === 2) {
      // Field 1 = net_asset_values (repeated NetAssetValue)
      const length = reader.uint32();
      const endPos = reader.pos + length;
      const navData = data.slice(reader.pos, endPos);
      reader.pos = endPos;
      response.net_asset_values.push(decodeNetAssetValue(navData));
    } else {
      reader.skipType(wireType);
    }
  }

  return response;
}

// Decode individual NetAssetValue
function decodeNetAssetValue(data: Uint8Array) {
  const reader = Reader.create(data);
  const nav: any = {
    price: {
      denom: "",
      amount: "",
    },
    updated_block_height: "0",
    volume: "0",
  };

  while (reader.pos < reader.len) {
    const [fieldNumber, wireType] = decodeTag(reader);

    if (fieldNumber === 1 && wireType === 2) {
      // Field 1 = price (Coin message)
      const length = reader.uint32();
      const endPos = reader.pos + length;
      const coinData = data.slice(reader.pos, endPos);
      reader.pos = endPos;
      nav.price = decodeCoin(coinData);
    } else if (fieldNumber === 2 && wireType === 0) {
      // Field 2 = updated_block_height (uint64)
      nav.updated_block_height = reader.uint64().toString();
    } else if (fieldNumber === 3 && wireType === 0) {
      // Field 3 = volume (uint64)
      nav.volume = reader.uint64().toString();
    } else {
      reader.skipType(wireType);
    }
  }

  return nav;
}

// Decode Coin message (denom + amount)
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
