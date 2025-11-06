# Node Prov Client (WIP)

This is the beginning of a Node.js provenance client. Initially, it only sums the FIGR_HELOC token amounts, similar to dprime-oracle.

Long term, we will try to add the rest of the Provenance protos, and use grpc-js to support the full suite of Provenance actions.

## To use

1. Install `yarn` or `npm install`
2. Run the sum script with `yarn sum` or `npm run sum`

## To Test

This will most likely run up against rate limits. To avoid this and just look at one output, change the below code in the `index.ts` file:

```jsx
const accountValue = await sumBalances[(accounts[0]], provenanceClient, useFetch);
```

## Fetch vs. RPC Node

The main function can support fetch or RPC Node queries. To change this, supply the `main()` execution in `index.ts` with `true` (uses fetch) or `false` (uses RPC node)
