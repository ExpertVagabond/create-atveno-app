# STATUS

## Done (2026-12-17)
- Worker, template and `create-atveno-app` CLI built and tested locally (see README "Verified").
- Local git commit only. Nothing deployed, pushed or published.

## Next (each needs Matthew's go-ahead)
1. Deploy the Worker: `cd worker && wrangler deploy` (free tier). Then verify GET returns the info JSON and
   `eth_getBlockByNumber` has `difficulty`, and set `DEFAULT_RPC` in `bin/create-atveno-app.mjs` to its URL.
2. Decide whether the public endpoint needs limits beyond the 256 KB body cap and Atveno's own 50-call batch limit.
3. Push to GitHub (ExpertVagabond/create-atveno-app) and publish to npm (`! npm login` first; npm token is expired).

## Demo tonight (local)
`cd worker && wrangler dev --ip 127.0.0.1 --port 8787`, then in a scratch folder:
`node "/Volumes/Virtual Server/projects/create-atveno-app/bin/create-atveno-app.mjs" demo --rpc http://127.0.0.1:8787`
