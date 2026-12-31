# create-atveno-app

Start an Atveno Testnet project that works on day one with the tools developers already use: Foundry, viem, ethers v6, and a community Atveno MCP server for Claude.

```bash
npx create-atveno-app my-app        # uses https://rpc-testnet.atveno.ai
cd my-app && npm install
npm run wallet && npm run check && npm run deploy
```

## The three parts

| Folder | What it is |
|---|---|
| `worker/` | **Compat endpoint (optional)**: a Cloudflare Worker that forwards JSON-RPC to `https://rpc-testnet.atveno.ai` and fills in `difficulty`, `nonce` and `mixHash` only when a block lacks them. Atveno's RPC has returned those fields itself since 2026-12-21, so today it is a plain passthrough; it stays as a fallback. |
| `template/` | **Starter project**: HelloAtveno + test, foundry.toml for london (no PUSH0), viem chain definition, scripts (`wallet`, `check`, `deploy`, `hello`), `.mcp.json` for the `atveno` MCP server, and a CLAUDE.md with the chain facts. |
| `bin/` | **`create-atveno-app`**: copies the template, names it and writes the RPC URL into `.env`, `.env.example` and `.mcp.json`. |

## Verified 2026-12-21: Atveno's own RPC, no proxy

Atveno's RPC now returns `difficulty`, `nonce`, `mixHash` and `totalDifficulty` on every block, old ones included.
Scaffolded with `--rpc https://rpc-testnet.atveno.ai`: `forge build` and `npm run check` pass (ethers reads blocks),
`npm run deploy` deployed HelloAtveno at `0xde3d131c816b454b656a3ff331b461b934a5fbd5` (block 244274), and
`npm run hello` wrote with ethers v6 automatic fees (tx `0x35f8820f…c7f695`, block 244276, status 1), read back with `cast call`.
`cast block` and `cast age` work directly too.

## Verified 2026-12-17, before the fix (Worker running locally under `wrangler dev`)

- Atveno's RPC directly: ethers `getBlock` fails (`value.difficulty` null), `cast age` fails (`missing field difficulty`).
- Through the Worker: ethers reads blocks, `cast block`/`cast age` work, the MCP server's `get_block` works.
- `forge test`: 2/2 pass. `npm run deploy` deployed HelloAtveno at `0xbf8d570fcdb42df058ed319f1a3b19e10b79fb83` (block 210203).
  `npm run hello` set the message with ethers v6 automatic fees (tx `0x41f643fb…b621`, block 210206, status 1), confirmed with `cast call` against Atveno's own RPC.

Live Worker, 2026-12-17 (version `9cb40550`): ethers reads blocks (3/3), batches 30/30, and `npm run hello`
wrote through it (tx `0x3b7b65bd…1eb20`, block 210427, status 1; message read back from Atveno's own RPC).

## Run the Worker (optional)

Live at **https://atveno-rpc.purplesquirrelnetworks.workers.dev** (free tier, account pinned in `wrangler.toml`).

```bash
cd worker
wrangler dev --ip 127.0.0.1 --port 8787     # local
wrangler deploy                             # redeploy the live one
```

Right after a first deploy, a few requests can return Cloudflare `1042`/`1104` while the workers.dev route spreads; it settled within a minute.
