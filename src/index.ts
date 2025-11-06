import { GasPrice } from "@cosmjs/stargate";
import { ProvenanceRPCClient } from "./provenance-client.ts";
import { sumBalances } from "../utils/sum-balances.ts";

const provenanceClient = new ProvenanceRPCClient({
  rpcEndpoint: "https://rpc.provenance.io:443",
  chainId: "pio-mainnet-1",
  gasPrice: GasPrice.fromString("1nhash"),
  prefix: "pb",
});

const separator = "-----------------------------------------------";

async function main(useFetch = false) {
  //----------------------------------------------------------
  // Query for accounts with attribute asset.connect.figure.pb
  //----------------------------------------------------------
  console.log('Querying accounts for attribute "asset.connect.figure.pb"...');
  const assetQuery = useFetch
    ? await provenanceClient.getFirstAccountsByAttributeWithFetch(
        "asset.connect.figure.pb"
      )
    : await provenanceClient.getFirstAttributeAccountsWithCustomModuleRPCQuery(
        "asset.connect.figure.pb"
      );
  const accountsTotal = assetQuery.pagination.total;
  console.log(`Found ${accountsTotal} accounts. Continuing with the first 100`);
  const accounts = assetQuery.accounts;
  console.log(separator);

  //----------------------------------------------------------
  // Query for accounts with attribute asset.connect.figure.pb
  //----------------------------------------------------------
  console.log('Querying accounts for attribute "account.connect.figure.pb"...');
  const assetAccountsQuery = useFetch
    ? await provenanceClient.getFirstAccountsByAttributeWithFetch(
        "account.connect.figure.pb"
      )
    : await provenanceClient.getFirstAttributeAccountsWithCustomModuleRPCQuery(
        "account.connect.figure.pb"
      );
  const assetAccountsTotal = assetAccountsQuery.pagination.total;
  console.log(
    `Found ${assetAccountsTotal} accounts. Continuing with ${
      Number(assetAccountsTotal) > 100
        ? "the first 100"
        : assetAccountsQuery.pagination.total
    }`
  );

  //----------------------------------------------------------
  // Concat the returned addresses
  //----------------------------------------------------------
  accounts.push(...assetAccountsQuery.accounts);
  const expectedTotal = Number(accountsTotal) + Number(assetAccountsTotal);
  if (accounts.length !== expectedTotal) {
    console.warn(
      `Expected total is: ${expectedTotal}. We are continuing with only ${accounts.length}`
    );
  }
  console.log(separator);

  //----------------------------------------------------------
  // For each address, fetch the balances
  //----------------------------------------------------------
  const accountValue = await sumBalances(
    [accounts[0]],
    provenanceClient,
    useFetch
  );
  console.log(
    `Total Value: ${new Intl.NumberFormat("en", {
      style: "currency",
      currency: "USD",
      minimumSignificantDigits: 2,
      maximumSignificantDigits: 2,
    }).format(
      Number(accountValue.total.amount)
    )} ${accountValue.total.denom.toUpperCase()}`
  );
  console.log(`Total NFTs: ${accountValue.nfts.length}`);
}

main(false);
