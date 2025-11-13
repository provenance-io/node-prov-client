import { StargateClient, GasPrice } from "@cosmjs/stargate";
import { type Coin } from "@cosmjs/proto-signing";
import {
  Tendermint37Client,
  type AbciQueryResponse,
} from "@cosmjs/tendermint-rpc";
import type {
  AccountsResponse,
  BalancesResponse,
  NAVResponse,
} from "./types.ts";
import { encodeString } from "../utils/encode-string.ts";
import { decodeAttributesResponse } from "../utils/decode-attributes-response.ts";
import { decodeNavResponse } from "../utils/decode-nav-response.ts";
import {
  encodePageRequest,
  concatUint8Arrays,
} from "../utils/encode-page-request.ts";
import { decodeAllBalancesResponse } from "../utils/decode-balances.response.ts";
import { encodeAllBalancesRequest } from "../utils/encode-all-balances-request.ts";

interface ProvenanceClientConfig {
  rpcEndpoint: string;
  chainId: string;
  gasPrice?: GasPrice;
  prefix?: string; // Address prefix (default: "pb" for provenance)
}

// Note: Change to the fetch endpoint of your choice. If running provenance locally,
// you can use this value.
const fetchBaseUrl = "http://localhost:1317";

export class ProvenanceRPCClient {
  private rpcEndpoint: string;

  constructor(config: ProvenanceClientConfig) {
    this.rpcEndpoint = config.rpcEndpoint;
  }

  /**
   * Get a read-only client for querying blockchain state
   */
  async getQueryClient(): Promise<StargateClient> {
    return StargateClient.connect(this.rpcEndpoint);
  }

  /**
   * Query account balance
   */
  async getBalance(address: string, denom: string = "nhash"): Promise<string> {
    const client = await this.getQueryClient();
    const balance = await client.getBalance(address, denom);
    client.disconnect();
    return balance.amount;
  }

  /**
   * Query all account balances. The Stargate client will only
   * return 100, it doesn't actually loop through all existing
   * balances. Hence, we created our own custom query
   */
  // async getAllBalances(address: string): Promise<readonly Coin[]> {
  //   const client = await this.getQueryClient();
  //   const balances = await client.getAllBalances(address);
  //   client.disconnect();
  //   return balances;
  // }

  /**
   * Query account details
   */
  async getAccount(address: string) {
    const client = await this.getQueryClient();
    const account = await client.getAccount(address);
    client.disconnect();
    return account;
  }

  /**
   * Query transaction by hash
   */
  async getTx(txHash: string) {
    const client = await this.getQueryClient();
    const tx = await client.getTx(txHash);
    client.disconnect();
    return tx;
  }

  /**
   * Search transactions by criteria
   */
  async searchTx(query: string) {
    const client = await this.getQueryClient();
    const results = await client.searchTx(query);
    client.disconnect();
    return results;
  }

  /**
   * Query custom module data (example for Provenance attributes)
   */
  async queryCustomModule(
    path: string,
    key: Uint8Array
  ): Promise<AbciQueryResponse> {
    const tmClient = await Tendermint37Client.connect(this.rpcEndpoint);
    const result = await tmClient.abciQuery({
      path,
      data: key,
    });
    tmClient.disconnect();
    return result;
  }

  /**
   * Query all account balances with a custom query. Stargate relies on
   * an RPC that can't handle the amount of calls we are making
   */
  async getAllBalancesWithCustomModuleRPCQuery(
    address: string
  ): Promise<{ balances: Coin[]; total: number }> {
    const allBalances: Coin[] = [];
    let nextKey: Uint8Array | undefined = undefined;
    let hasMore = true;

    while (hasMore) {
      let result;
      // Field 1 = attribute_name (string)
      const nameBytes = encodeString(1, address);
      // Field 2 = pagination (PageRequest message)
      const requestData = encodeAllBalancesRequest(address, nextKey);

      result = await this.queryCustomModule(
        "/cosmos.bank.v1beta1.Query/AllBalances",
        requestData
      );

      const decoded = decodeAllBalancesResponse(result!.value);
      allBalances.push(...(decoded.balances as Coin[]));

      // Check if there are more results
      if (decoded.pagination && decoded.pagination.next_key) {
        // Decode base64 back to bytes
        nextKey = new Uint8Array(
          atob(decoded.pagination.next_key)
            .split("")
            .map((c) => c.charCodeAt(0))
        );
        hasMore = true;
      } else {
        hasMore = false;
      }
    }
    return { balances: allBalances, total: allBalances.length };
  }

  /**
   * Get raw client for advanced queries
   */
  async getRawClient() {
    return Tendermint37Client.connect(this.rpcEndpoint);
  }

  /**
   * Get Accounts by custom module query
   */
  async getFirstAttributeAccountsWithCustomModuleRPCQuery(attribute: string) {
    const rawResponse = await this.queryCustomModule(
      "/provenance.attribute.v1.Query/AttributeAccounts",
      encodeString(1, attribute)
    );
    return decodeAttributesResponse(rawResponse.value) as AccountsResponse;
  }

  async getAllAttributeAccountsWithCustomModuleRPCQuery(attribute: string) {
    const allAccounts: string[] = [];
    let nextKey: Uint8Array | null = null;
    let hasMore = true;

    while (hasMore) {
      let result;
      // Field 1 = attribute_name (string)
      const nameBytes = encodeString(1, attribute);
      // Field 99 = pagination (PageRequest message)
      let paginationBytes: Uint8Array = new Uint8Array();
      if (nextKey) {
        paginationBytes = encodePageRequest(nextKey, undefined, 99);
      }
      const requestData = concatUint8Arrays([nameBytes, paginationBytes]);

      result = await this.queryCustomModule(
        "/provenance.attribute.v1.Query/AttributeAccounts",
        requestData
      );

      const decoded = decodeAttributesResponse(result!.value);
      allAccounts.push(...decoded.accounts);

      console.log(
        `Fetched ${decoded.accounts.length} accounts. Total so far: ${allAccounts.length}`
      );

      // Check if there are more results
      if (decoded.pagination && decoded.pagination.next_key) {
        // Decode base64 back to bytes
        nextKey = new Uint8Array(
          atob(decoded.pagination.next_key)
            .split("")
            .map((c) => c.charCodeAt(0))
        );
        hasMore = true;
      } else {
        hasMore = false;
      }
    }
    return { accounts: allAccounts, total: allAccounts.length };
  }

  /**
   * Get Accounts by custom module query
   */
  async getNAVWithCustomModuleRPCQuery(scopeID: string) {
    const rawResponse = await this.queryCustomModule(
      "/provenance.metadata.v1.Query/ScopeNetAssetValues",
      encodeString(1, scopeID)
    );
    return decodeNavResponse(rawResponse.value) as NAVResponse;
  }

  /**
   * Get all Account Balances with fetch
   */
  async getAllAccountBalancesWithFetch(address: string) {
    const getAccountBalances = async (url: URL) => {
      const response = await fetch(url);
      return (await response.json()) as BalancesResponse;
    };
    const url = new URL(
      `${fetchBaseUrl}/cosmos/bank/v1beta1/balances/${address}`
    );
    const response = await getAccountBalances(url);
    let key = response.pagination.next_key;
    const total = Number(response.pagination.total);
    const balances = response.balances;
    while (key) {
      const nextUrl = url;
      nextUrl.searchParams.set("pagination.key", key);
      const next = await getAccountBalances(nextUrl);
      balances.concat(next.balances);
      key = next.pagination.next_key;
    }
    return {
      balances,
      total,
    };
  }

  /**
   * Get Accounts By Attribute with fetch
   */
  async getAllAccountsByAttributeWithFetch(attribute: string) {
    const getAccounts = async (url: URL) => {
      const response = await fetch(url);
      return (await response.json()) as AccountsResponse;
    };
    const url = new URL(
      `${fetchBaseUrl}/provenance/attribute/v1/accounts/${attribute}`
    );
    const response = await getAccounts(url);
    let key = response.pagination.next_key;
    const total = response.pagination.total;
    const accounts = response.accounts;
    while (key) {
      const nextUrl = url;
      nextUrl.searchParams.set("pagination.key", key);
      const next = await getAccounts(nextUrl);
      accounts.concat(next.accounts);
      key = next.pagination.next_key;
    }
    return {
      accounts,
      total,
    };
  }

  async getFirstAccountsByAttributeWithFetch(attribute: string) {
    const getAccounts = async (url: URL) => {
      const response = await fetch(url);
      return (await response.json()) as AccountsResponse;
    };
    const url = new URL(
      `${fetchBaseUrl}/provenance/attribute/v1/accounts/${attribute}`
    );
    const response = await getAccounts(url);
    return response;
  }

  /**
   * Get NAV by fetch
   */
  async getNavByFetch(scopeID: string) {
    const response = await fetch(
      `${fetchBaseUrl}/provenance/metadata/v1/netassetvalues/${scopeID}`
    );
    return (await response.json()) as NAVResponse;
  }
}
