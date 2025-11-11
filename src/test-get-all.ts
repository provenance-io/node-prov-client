import { GasPrice } from "@cosmjs/stargate";
import { ProvenanceRPCClient } from "./provenance-client.ts";

const provenanceClient = new ProvenanceRPCClient({
  rpcEndpoint: "http://localhost:26657",
  chainId: "pio-mainnet-1",
  gasPrice: GasPrice.fromString("1nhash"),
  prefix: "pb",
});

const separator = "-----------------------------------------------";

async function testGetAll() {
  console.log("Testing pb1xy3fulhj95m4awlrcsp320ae8pry4zdxq0mtkv");
  const allBalances = await provenanceClient.getAllBalances(
    "pb1xy3fulhj95m4awlrcsp320ae8pry4zdxq0mtkv"
  );
  console.log("all balances");
  console.dir(allBalances, { depth: null });
  console.log("Total: ", allBalances.balances.length);
}

testGetAll();
