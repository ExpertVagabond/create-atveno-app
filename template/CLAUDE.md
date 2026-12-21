# Atveno Testnet project

- Chain: Atveno Testnet, chain ID 20261117, native token ATV, faucet https://faucet.atveno.ai/ (1 ATV per claim).
- RPC: `ATVENO_RPC_URL` in `.env` (default `https://rpc-testnet.atveno.ai`). ethers v6, viem, forge and cast all work against it directly. Batches max 20 calls; `eth_getLogs` max 9,999 blocks / 20,000 results.
- Compile for `evm_version = "london"` (already set in foundry.toml). Atveno's EVM has no PUSH0, so Shanghai or later bytecode fails to deploy.
- The `atveno` MCP server (`.mcp.json`) reads chain state, simulates and decodes. Its wallet tools appear only when `ATVENO_PRIVATE_KEY` is exported in the shell that starts Claude Code.
- Commands: `npm run wallet`, `npm run check`, `npm test`, `npm run deploy`, `npm run hello -- "text"`.
- `.env` holds a testnet key in plain text. Never commit it and never use that key on a real network.
