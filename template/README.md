# __APP_NAME__

An Atveno Testnet project: Foundry for contracts, viem and ethers v6 for scripts, and an MCP server so Claude can read the chain and deploy for you.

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

## Verify the source

Atveno's explorer, https://scan.atveno.ai, is a Blockscout, so forge can verify against it. No API key is needed.
Take the address from `deployments.json`, and pass the same message you deployed with:

```bash
forge verify-contract <address> src/HelloAtveno.sol:HelloAtveno --chain 20261117 \
  --verifier blockscout --verifier-url https://scan.atveno.ai/api/ \
  --constructor-args $(cast abi-encode "constructor(string)" "Hello, Atveno") --watch
```

Keep the slash at the end of the API URL. The result is at `https://scan.atveno.ai/address/<address>`.

## With Claude Code

`.mcp.json` registers `@purplesquirrel/atveno-mcp` as `atveno` for this folder. It is an independent community
server, not Atveno's. Atveno runs its own, which needs no key and never signs:
`claude mcp add --transport http atveno-official https://mcp.atveno.ai/mcp`.

Open Claude Code here and ask things like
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

Limits measured 2026-12-21/22: JSON-RPC batches up to 20 calls and 12 budget units (12 `eth_getBalance` or 6 `eth_call`); `eth_getLogs` up to 9,999 blocks and 20,000 results per query.

## Chain

| | |
|---|---|
| Name | Atveno Testnet |
| Chain ID | 20261117 |
| Token | ATV (18 decimals) |
| RPC | https://rpc-testnet.atveno.ai |
| Faucet | https://faucet.atveno.ai/ |
| Explorer | https://scan.atveno.ai |
| EVM | london (no PUSH0) |
| Block time | about 10.6 seconds (target) |
| Multicall3 | `0xcA11bde05977b3631167028862bE2a173976CA11` |
| CREATE2 deployer | `0x4e59b44847b379578588920cA78FbF26c0B4956C` |
| CreateX | `0xba5Ed099633D3B313e4D5F7bdc1305d3c28ba5Ed` |
| Safe Singleton Factory | `0x914d7Fec6aaC8cd542e72Bca78B30650d45643d7` |
