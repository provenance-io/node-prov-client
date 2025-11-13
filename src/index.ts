import { GasPrice } from "@cosmjs/stargate";
import { ProvenanceRPCClient } from "./provenance-client.ts";
import { sumBalances } from "../utils/sum-balances.ts";

const provenanceClient = new ProvenanceRPCClient({
  // Note: Change to the RPC endpoint of your choice. If running provenance locally,
  // you can use this value.
  rpcEndpoint: "http://localhost:26657",
  chainId: "pio-mainnet-1",
  gasPrice: GasPrice.fromString("1nhash"),
  prefix: "pb",
});

const separator = "-----------------------------------------------";

async function main(useFetch = false) {
  console.time("Sum execution timer");
  //----------------------------------------------------------
  // Query for accounts with attribute asset.connect.figure.pb
  //----------------------------------------------------------
  console.log('Querying accounts for attribute "asset.connect.figure.pb"...');
  const assetQuery = useFetch
    ? await provenanceClient.getAllAccountsByAttributeWithFetch(
        "asset.connect.figure.pb"
      )
    : await provenanceClient.getAllAttributeAccountsWithCustomModuleRPCQuery(
        "asset.connect.figure.pb"
      );
  const accountsTotal = assetQuery.total;
  console.log(`Found ${accountsTotal} accounts.`);
  const accounts = assetQuery.accounts;
  console.log(separator);

  //----------------------------------------------------------
  // Query for accounts with attribute asset.connect.figure.pb
  //----------------------------------------------------------
  console.log('Querying accounts for attribute "account.connect.figure.pb"...');
  const assetAccountsQuery = useFetch
    ? await provenanceClient.getAllAccountsByAttributeWithFetch(
        "account.connect.figure.pb"
      )
    : await provenanceClient.getAllAttributeAccountsWithCustomModuleRPCQuery(
        "account.connect.figure.pb"
      );
  const assetAccountsTotal = assetAccountsQuery.total;
  console.log(`Found ${assetAccountsTotal} accounts.`);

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
  console.log(
    `Summing balances for ${accounts.length}. This will take a few minutes. Please be patient.`
  );
  const accountValue = await sumBalances(accounts, provenanceClient, useFetch);
  console.log(`Total nfts Queried: ${accountValue.nfts.length}`);
  console.log(
    `Total Value: $${
      accountValue.total.amount
    } ${accountValue.total.denom.toUpperCase()}`
  );
  console.log(`Total NFTs: ${accountValue.nfts.length}`);
  console.timeEnd("Sum execution timer");
}

// Note: Set to true to use fetch instead of RPC. This has not been fully tested. If there are
// any issues, please reach out to the Provenance team.
main(false);
