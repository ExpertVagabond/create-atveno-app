# STATUS

## Done (2026-12-31)
- Template matched to Atveno's published values: currency name `ATV`, explorer scan.atveno.ai, `forge verify-contract` command, block time, genesis contracts.
- The `.mcp.json` server is labelled as ours; the README also gives Atveno's official one (https://mcp.atveno.ai/mcp).
- `npm run wallet` makes `.env` owner-only (0600).

## Done (2026-12-21)
- Atveno's RPC now returns block `difficulty`/`nonce`/`mixHash`, so `DEFAULT_RPC` is back to
  https://rpc-testnet.atveno.ai and the docs call the Worker optional. Verified end to end with no proxy
  (deploy block 244274, ethers auto-fee write block 244276, status 1). The Worker stays deployed as a passthrough.

## Done (2026-12-17)
- Worker, template and `create-atveno-app` CLI built and tested (see README "Verified").
- Worker DEPLOYED: https://atveno-rpc.purplesquirrelnetworks.workers.dev (version 9cb40550), verified with
  ethers, cast, batches and a live write. `DEFAULT_RPC` now points at it.
- Pushed 2026-12-21 to github.com/ExpertVagabond/create-atveno-app (public). Not yet on npm.

## Next (each needs Matthew's go-ahead)
1. Decide whether the public endpoint needs limits beyond the 256 KB body cap and Atveno's own 20-call batch limit.
2. Publish to npm (`! npm login` first; npm token is expired).

## Try it (until npm publish)
`node "/Volumes/Virtual Server/projects/create-atveno-app/bin/create-atveno-app.mjs" demo && cd demo && npm install && npm run wallet && npm run check`
