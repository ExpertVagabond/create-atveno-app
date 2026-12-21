# __APP_NAME__

An Atveno Testnet project: Foundry for contracts, viem and ethers v6 for scripts, and the Atveno MCP server so Claude can read the chain and deploy for you.

## Start

```bash
npm install
npm run wallet          # makes a testnet wallet in .env and prints its address
                        # claim 1 ATV at https://faucet.atveno.ai/
npm run check           # chain ID, head, balance, and an ethers v6 block read
npm test                # forge test, no network
npm run deploy          # forge build, then deploys HelloAtveno with viem
npm run hello -- "gm"   # sets and reads the message with ethers v6
```

Foundry works the same way:

```bash
source .env
cast block latest --rpc-url atveno
forge create src/HelloAtveno.sol:HelloAtveno --rpc-url atveno --private-key $ATVENO_PRIVATE_KEY \
  --broadcast --constructor-args "Hello from Foundry"
```

## With Claude Code

`.mcp.json` registers the `atveno` MCP server for this folder. Open Claude Code here and ask things like
"what's the latest Atveno block?" or "simulate a call to my HelloAtveno contract".
To let Claude send transactions too, start it with the testnet key exported:

```bash
export $(grep ATVENO_PRIVATE_KEY .env) && claude
```

## RPC

`ATVENO_RPC_URL` is Atveno's official RPC, `https://rpc-testnet.atveno.ai`. Since 2026-12-21 its blocks carry
`difficulty`, `nonce` and `mixHash`, so viem, ethers v6 (automatic fees included), forge and cast all work against it
directly. Until then ethers and Foundry needed a compat endpoint that filled those fields in; if `npm run check`
ever reports that ethers can't read blocks, point `ATVENO_RPC_URL` at
`https://atveno-rpc.purplesquirrelnetworks.workers.dev`, which adds them only when they are missing.

Limits measured 2026-12-21: JSON-RPC batches up to 20 calls; `eth_getLogs` up to 9,999 blocks and 20,000 results per query.

## Chain

| | |
|---|---|
| Name | Atveno Testnet |
| Chain ID | 20261117 |
| Token | ATV (18 decimals) |
| RPC | https://rpc-testnet.atveno.ai |
| Faucet | https://faucet.atveno.ai/ |
| EVM | london (no PUSH0) |
