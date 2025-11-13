import type { Coin } from "@cosmjs/proto-signing";

export type Pagination = {
  next_key?: string;
  total: string;
};

export type AccountsResponse = {
  accounts: string[];
  pagination: Pagination;
};

export type BalancesResponse = {
  balances: Coin[];
  pagination: Pagination;
};

export type NAVResponse = {
  net_asset_values: {
    price: { denom: string; amount: string };
    updated_block_height: string;
    volume: string;
  }[];
};

export type AccountValue = {
  address: string;
  total: { denom: "usd"; amount: string };
  nfts: {
    denom: string;
    nav: {
      denom: string;
      amount: string;
    };
    updatedBlockHeight: string;
  }[];
};
