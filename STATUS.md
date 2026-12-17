# STATUS

## Done (2026-12-17)
- Worker, template and `create-atveno-app` CLI built and tested (see README "Verified").
- Worker DEPLOYED: https://atveno-rpc.purplesquirrelnetworks.workers.dev (version 9cb40550), verified with
  ethers, cast, batches and a live write. `DEFAULT_RPC` now points at it.
- Local git commits only. Not pushed to GitHub, not published to npm.

## Next (each needs Matthew's go-ahead)
1. Decide whether the public endpoint needs limits beyond the 256 KB body cap and Atveno's own 50-call batch limit.
2. Push to GitHub (ExpertVagabond/create-atveno-app).
3. Publish to npm (`! npm login` first; npm token is expired).

## Try it (until npm publish)
`node "/Volumes/Virtual Server/projects/create-atveno-app/bin/create-atveno-app.mjs" demo && cd demo && npm install && npm run wallet && npm run check`
