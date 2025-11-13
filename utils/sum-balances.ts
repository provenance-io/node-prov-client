import type { Coin } from "@cosmjs/proto-signing";
import type { ProvenanceRPCClient } from "../src/provenance-client.ts";
import type { AccountValue } from "../src/types.ts";

export type NAVResponse = {
  net_asset_values: {
    price: { denom: string; amount: string };
    updated_block_height: string;
    volume: string;
  }[];
};

type BalancesResponse = {
  balances: Coin[];
  total: number;
};

type NAVResult = {
  scopeId: string;
  navResponse: NAVResponse;
} | null;

/**
 * Helper function to limit concurrency with worker pool pattern
 * Prevents overwhelming the RPC node and stays within memory limits
 */
async function pLimit<T>(
  concurrency: number,
  tasks: Array<() => Promise<T>>
): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let index = 0;

  async function executeTask(): Promise<void> {
    while (index < tasks.length) {
      const taskIndex = index++;
      const task = tasks[taskIndex];
      if (!task) {
        results[taskIndex] = null as unknown as T;
        continue;
      }
      try {
        results[taskIndex] = await task();
      } catch (error) {
        results[taskIndex] = error as unknown as T;
      }
    }
  }

  // Create worker pool
  const workers = Array(Math.min(concurrency, tasks.length))
    .fill(null)
    .map(() => executeTask());

  await Promise.all(workers);
  return results;
}

export async function sumBalances(
  accounts: string[],
  provenanceClient: ProvenanceRPCClient,
  useFetch: boolean,
  balancesConcurrency: number = 40,
  navConcurrency: number = 40
): Promise<AccountValue> {
  const accountValue: AccountValue = {
    address: "",
    total: { denom: "usd", amount: "0" },
    nfts: [],
  };

  // Fetch account balances with concurrency limit
  const balancesTasks: Array<() => Promise<BalancesResponse>> = accounts.map(
    (account) => async () => {
      return (
        useFetch
          ? provenanceClient.getAllAccountBalancesWithFetch(account)
          : provenanceClient.getAllBalancesWithCustomModuleRPCQuery(account)
      )
        .then((result) => {
          console.log(
            `[BALANCE] Fetched ${result.balances.length} balances for ${account}`
          );
          return result;
        })
        .catch((e) => {
          console.warn(
            `[BALANCE] Error fetching balances for ${account}: ${(
              e as Error
            ).toString()}`
          );
          return { balances: [], total: 0 };
        });
    }
  );

  console.log(
    `[BALANCE] Fetching balances for ${accounts.length} accounts with concurrency=${balancesConcurrency}`
  );
  const balancesResults = await pLimit<BalancesResponse>(
    balancesConcurrency,
    balancesTasks
  );
  console.log(`[BALANCE] Completed fetching balances for all accounts`);

  // Collect all NAV tasks to run with concurrency limit
  const navTasks: Array<() => Promise<NAVResult>> = [];

  for (const balancesResult of balancesResults) {
    if (balancesResult instanceof Error || !balancesResult) continue;

    const balances = balancesResult.balances;
    if (balances && balances.length > 0) {
      for (const balance of balances) {
        if (balance.denom && balance.denom.startsWith("nft")) {
          const parts = balance.denom.split("/");
          if (parts.length === 2) {
            const scopeId = parts[1];

            if (scopeId) {
              // Create task function for NAV fetch
              const navTask: () => Promise<NAVResult> = () => {
                return (
                  useFetch
                    ? provenanceClient.getNavByFetch(scopeId)
                    : provenanceClient.getNAVWithCustomModuleRPCQuery(scopeId)
                )
                  .then((navResponse: NAVResponse) => {
                    console.log(
                      `[NAV] Fetched NAV for ${scopeId}: ${
                        navResponse.net_asset_values
                          ? navResponse.net_asset_values[0]?.price?.amount ??
                            "0"
                          : "0"
                      } values`
                    );
                    return {
                      scopeId,
                      navResponse,
                    };
                  })
                  .catch((e) => {
                    console.warn(
                      `[NAV] Error checking nav for ${scopeId}: ${(
                        e as Error
                      ).toString()}`
                    );
                    return null;
                  });
              };

              navTasks.push(navTask);
            }
          }
        }
      }
    }
  }

  console.log(
    `[NAV] Processing ${navTasks.length} NAV requests with concurrency=${navConcurrency}`
  );

  // Wait for all NAV requests with concurrency limit
  const navResults = await pLimit<NAVResult>(navConcurrency, navTasks);
  console.log(`[NAV] Completed fetching NAV for all ${navTasks.length} scopes`);

  // Process results
  let processed = 0;
  let added = 0;
  for (const result of navResults) {
    processed++;
    if (processed % 10000 === 0) {
      console.log(
        `[NAV] Processed ${processed}/${navResults.length} NAV results`
      );
    }

    if (result === null || result instanceof Error) {
      console.log(
        `[NAV] Skipping result ${processed}/${navResults.length} - null or error`
      );
      continue;
    }

    const { scopeId, navResponse } = result;

    const nav =
      navResponse.net_asset_values && navResponse.net_asset_values.length > 0
        ? navResponse.net_asset_values[0]
        : undefined;

    if (nav && nav.price && nav.price.denom === "usd") {
      added++;
      accountValue.nfts.push({
        denom: scopeId,
        nav: nav.price,
        updatedBlockHeight: nav.updated_block_height || "0",
      });

      console.log(
        `[NAV] Added NFT ${added}: ${scopeId} with value ${nav.price.amount} ${nav.price.denom}`
      );

      // Add to total
      accountValue.total.amount = (
        BigInt(accountValue.total.amount) +
        BigInt(nav.price.amount) / BigInt(1000)
      ).toString();
    }
  }

  console.log(
    `Completed processing. Found ${accountValue.nfts.length} NFTs with total value ${accountValue.total.amount}`
  );

  return accountValue;
}
