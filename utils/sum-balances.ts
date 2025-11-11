import type { Coin } from "@cosmjs/proto-signing";
import type { ProvenanceRPCClient } from "../src/provenance-client.ts";
import type { AccountValue } from "../src/types.ts";

export async function sumBalances(
  accounts: string[],
  provenanceClient: ProvenanceRPCClient,
  useFetch: boolean
) {
  const accountValue: AccountValue = {
    address: "",
    total: { denom: "usd", amount: "0" },
    nfts: [],
  };
  for (const a of accounts) {
    const balances = await provenanceClient.getAllBalances(a);
    if (balances.length > 0) {
      for (const balance of balances) {
        if (balance.denom && balance.denom.startsWith("nft")) {
          const parts = balance.denom.split("/");
          if (parts.length === 2) {
            const scopeId = parts[1];
            // Get the scope NAV
            if (scopeId) {
              try {
                const navResponse = useFetch
                  ? await provenanceClient.getNavByFetch(scopeId)
                  : await provenanceClient.getNAVWithCustomModuleRPCQuery(
                      scopeId
                    );
                const nav =
                  Number(navResponse.net_asset_values?.length) > 0
                    ? navResponse.net_asset_values[0]
                    : undefined;
                if (nav && nav.price && nav.price.denom === "usd") {
                  accountValue.nfts.push({
                    denom: scopeId,
                    nav: nav.price,
                    updatedBlockHeight: nav.updated_block_height || "0",
                  });
                  console.log(
                    `Adding value for ${scopeId}: ${nav.price.amount} ${nav.price.denom}`
                  );
                  // Add to total
                  accountValue.total.amount = (
                    BigInt(accountValue.total.amount) +
                    BigInt(nav.price.amount) / BigInt(1000)
                  ).toString();
                }
              } catch (e) {
                console.warn(
                  `Encountered an error checking nav: ${(
                    e as Error
                  ).toString()}`
                );
              }
            }
          }
        }
      }
    }
  }
  return accountValue;
}
