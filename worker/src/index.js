// Atveno RPC compatibility endpoint, as a Cloudflare Worker. Same behaviour as atveno-testnet/rpc-compat/proxy.mjs:
// forwards JSON-RPC to the public Testnet RPC and adds the header fields Atveno's block JSON omits today, so
// ethers v6 and Foundry can read blocks.
// - difficulty: the real value, read with the DIFFICULTY opcode at that block (one eth_call, cached by hash).
// - nonce, mixHash: they hold the PoDW proof, which the RPC does not expose, so they are zero-filled.
// Fields Atveno returns itself always win, so the endpoint becomes a plain pass-through once Atveno adds them.

const BLOCK_METHODS = new Set(['eth_getBlockByNumber', 'eth_getBlockByHash']);
const DIFFICULTY_CODE = '0x4460005260206000f3'; // DIFFICULTY PUSH1 0 MSTORE PUSH1 32 PUSH1 0 RETURN
const MAX_BODY = 256 * 1024;
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, GET, OPTIONS',
  'access-control-allow-headers': 'content-type',
};
const cache = new Map(); // block hash -> difficulty, per isolate

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', ...CORS } });

const rpcError = (id, code, message) => json({ jsonrpc: '2.0', id, error: { code, message } });

async function difficultyOf(block, upstream) {
  if (!block.number) return '0x0';
  const key = block.hash ?? `pending:${block.number}`;
  if (!cache.has(key)) {
    const r = await upstream({ jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ data: DIFFICULTY_CODE }, block.number] });
    if (!r.result) return '0x0';
    if (cache.size >= 4096) cache.delete(cache.keys().next().value);
    cache.set(key, `0x${BigInt(r.result).toString(16)}`);
  }
  return cache.get(key);
}

async function patch(res, upstream) {
  const b = res.result;
  if (!b || typeof b !== 'object' || 'difficulty' in b) return;
  res.result = { difficulty: await difficultyOf(b, upstream), nonce: '0x0000000000000000', mixHash: `0x${'0'.repeat(64)}`, ...b };
}

export default {
  async fetch(request, env) {
    const UPSTREAM = env.UPSTREAM || 'https://rpc-testnet.atveno.ai';
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method === 'GET')
      return json({
        name: 'Atveno RPC compat endpoint',
        chainId: 20261117,
        upstream: UPSTREAM,
        adds: ['difficulty', 'nonce', 'mixHash'],
        usage: 'POST JSON-RPC here; use it as the RPC URL in ethers, Foundry, viem or web3.py.',
      });
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: CORS });

    const upstream = async (body) =>
      (await fetch(UPSTREAM, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();

    const body = await request.text();
    if (body.length > MAX_BODY) return rpcError(null, -32600, 'Request too large');
    let calls;
    try {
      calls = JSON.parse(body);
    } catch {
      return rpcError(null, -32700, 'Parse error');
    }
    try {
      const data = await upstream(calls);
      const methods = new Map([].concat(calls).map((c) => [c?.id, c?.method]));
      await Promise.all([].concat(data).filter((r) => BLOCK_METHODS.has(methods.get(r?.id))).map((r) => patch(r, upstream)));
      return json(data);
    } catch (e) {
      return rpcError(Array.isArray(calls) ? null : calls?.id ?? null, -32603, `upstream: ${e.message}`);
    }
  },
};
