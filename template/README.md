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

## Why the compat endpoint

Atveno's block JSON leaves out `difficulty`, `nonce` and `mixHash`. viem and web3.py don't mind, but ethers v6
(`getBlock`, `getFeeData`, automatic fees) and Foundry (`cast block`, `cast age`) fail without them.
`ATVENO_RPC_URL` points at an endpoint that forwards to `https://rpc-testnet.atveno.ai` and fills those fields in:
the real `difficulty` (read with the DIFFICULTY opcode at that block) and zeroed `nonce`/`mixHash`.
Once Atveno's RPC returns the fields itself, point `ATVENO_RPC_URL` straight at it; nothing else changes.

## Chain

| | |
|---|---|
| Name | Atveno Testnet |
| Chain ID | 20261117 |
| Token | ATV (18 decimals) |
| RPC | https://rpc-testnet.atveno.ai |
| Faucet | https://faucet.atveno.ai/ |
| EVM | london (no PUSH0) |
