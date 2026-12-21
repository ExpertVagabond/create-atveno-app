// Atveno RPC compatibility endpoint, as a Cloudflare Worker. Forwards JSON-RPC to the public Testnet RPC and smooths
// over what the public RPC does not do yet, without changing what any answer means:
// - Block headers: adds difficulty, nonce and mixHash if a block lacks them (Atveno returns all three itself since
//   2026-12-21, so this is now a fallback). difficulty is read with the DIFFICULTY opcode at that block; nonce and
//   mixHash hold the PoDW proof, which the RPC does not expose, so they are zero-filled. Atveno's own fields win.
// - eth_getBlockReward: the RPC only takes a block hash. A number or tag is resolved to its hash first.
// - eth_getLogs: the RPC rejects ranges of 10,000 blocks or more ("Limit exceeded"). Wider ranges, up to
//   LOGS_MAX_SPAN, are split into 9,999-block pieces, sent 6 to a batch, and the logs are joined in order.
//   The RPC's own cap of 20,000 results still applies to the whole query, and its errors pass through as-is.
// Not done here, on purpose: `safe` / `finalized` stay rejected, as Atveno's docs intend (PoDW has no deterministic
// finality), and methods the node does not serve (atveno_*, net_peerCount, eth_protocolVersion) are not faked.

const BLOCK_METHODS = new Set(['eth_getBlockByNumber', 'eth_getBlockByHash']);
const DIFFICULTY_CODE = '0x4460005260206000f3'; // DIFFICULTY PUSH1 0 MSTORE PUSH1 32 PUSH1 0 RETURN
const MAX_BODY = 256 * 1024;
const LOGS_SPAN = 9999; // widest range the RPC accepts in one eth_getLogs
const LOGS_BATCH = 6; // the RPC rejects a batch holding more than 6 eth_getLogs calls (other methods: 20)
const LOGS_MAX_PIECES = 20;
const LOGS_MAX_SPAN = LOGS_SPAN * LOGS_MAX_PIECES;
const LOGS_MAX_RESULTS = 20000; // the RPC's own result cap, kept for split queries too
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, GET, OPTIONS',
  'access-control-allow-headers': 'content-type',
};
const cache = new Map(); // block hash -> difficulty, per isolate

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', ...CORS } });

const rpcError = (id, code, message) => json({ jsonrpc: '2.0', id, error: { code, message } });
const errorFor = (call, code, message) => ({ jsonrpc: '2.0', id: call.id ?? null, error: { code, message } });
const hex = (n) => `0x${n.toString(16)}`;
const isHash = (v) => typeof v === 'string' && /^0x[0-9a-fA-F]{64}$/.test(v);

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
  const b = res?.result;
  if (!b || typeof b !== 'object' || 'difficulty' in b) return;
  res.result = { difficulty: await difficultyOf(b, upstream), nonce: '0x0000000000000000', mixHash: `0x${'0'.repeat(64)}`, ...b };
}

// eth_getBlockReward by number or tag: look the block up, then ask for the reward by its hash.
async function blockReward(call, upstream) {
  const p = call.params?.[0];
  if (p === undefined || isHash(p)) return null;
  const id = typeof p === 'number' ? hex(p) : p;
  const b = await upstream({ jsonrpc: '2.0', id: 1, method: 'eth_getBlockByNumber', params: [id, false] });
  if (b.error) return { jsonrpc: '2.0', id: call.id ?? null, error: b.error };
  if (!b.result) return { jsonrpc: '2.0', id: call.id ?? null, result: null };
  return upstream({ ...call, params: [b.result.hash, ...(call.params ?? []).slice(1)] });
}

// eth_getLogs over more than LOGS_SPAN blocks: split, send as one batch, join in block order.
async function getLogs(call, upstream, head) {
  const f = call.params?.[0];
  if (!f || typeof f !== 'object' || f.blockHash) return null;
  const num = async (v) => {
    if (v === undefined || v === 'latest' || v === 'pending') return head();
    if (v === 'earliest') return 0;
    if (typeof v === 'number') return v;
    if (typeof v === 'string' && /^0x[0-9a-fA-F]+$/.test(v)) return Number(BigInt(v));
    return null; // safe / finalized / anything else: let the RPC answer as it does today
  };
  const from = await num(f.fromBlock);
  const to = await num(f.toBlock);
  if (from === null || to === null || to < from || to - from + 1 <= LOGS_SPAN) return null;
  const span = to - from + 1;
  if (span > LOGS_MAX_SPAN)
    return errorFor(call, -32005, `Limit exceeded: ${span} blocks requested. This endpoint splits ranges of up to ${LOGS_MAX_SPAN} blocks; the Atveno RPC itself takes up to ${LOGS_SPAN}.`);
  const pieces = [];
  for (let s = from; s <= to; s += LOGS_SPAN)
    pieces.push({ jsonrpc: '2.0', id: pieces.length, method: 'eth_getLogs', params: [{ ...f, fromBlock: hex(s), toBlock: hex(Math.min(to, s + LOGS_SPAN - 1)) }] });
  const logs = [];
  // Groups of LOGS_BATCH, one group at a time, so a query that passes the result cap stops early.
  for (let i = 0; i < pieces.length; i += LOGS_BATCH) {
    const group = pieces.slice(i, i + LOGS_BATCH);
    const res = await upstream(group);
    if (!Array.isArray(res)) return { jsonrpc: '2.0', id: call.id ?? null, error: res?.error ?? { code: -32603, message: 'upstream: bad batch reply' } };
    const byId = new Map(res.map((r) => [r?.id, r]));
    for (const p of group) {
      const r = byId.get(p.id);
      if (!r) return errorFor(call, -32603, 'upstream: missing response for a split eth_getLogs piece');
      if (r.error) return { jsonrpc: '2.0', id: call.id ?? null, error: r.error };
      logs.push(...r.result);
      if (logs.length > LOGS_MAX_RESULTS)
        return errorFor(call, -32005, `query exceeds max results ${LOGS_MAX_RESULTS}; narrow the block range or add an address/topic filter`);
    }
  }
  return { jsonrpc: '2.0', id: call.id ?? null, result: logs };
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
        adds: ['difficulty', 'nonce', 'mixHash (only if a block lacks them)'],
        also: [
          'eth_getBlockReward accepts a block number or tag',
          `eth_getLogs splits ranges of up to ${LOGS_MAX_SPAN} blocks into ${LOGS_SPAN}-block pieces`,
        ],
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
      const list = [].concat(calls);
      let headP;
      const head = () =>
        (headP ??= upstream({ jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] }).then((r) => {
          if (!r.result) throw new Error('eth_blockNumber failed');
          return Number(BigInt(r.result));
        }));
      const special = Array.isArray(calls) && list.length > LOGS_MAX_PIECES ? list.map(() => null) : await Promise.all(
        list.map((c) =>
          (c?.method === 'eth_getBlockReward' ? blockReward(c, upstream)
            : c?.method === 'eth_getLogs' ? getLogs(c, upstream, head)
            : Promise.resolve(null)
          ).catch((e) => errorFor(c, -32603, `upstream: ${e.message}`)),
        ),
      );

      // Nothing to rewrite: forward the body as it came, exactly as before.
      if (special.every((s) => s === null)) {
        const data = await upstream(calls);
        const methods = new Map(list.map((c) => [c?.id, c?.method]));
        await Promise.all([].concat(data).filter((r) => BLOCK_METHODS.has(methods.get(r?.id))).map((r) => patch(r, upstream)));
        return json(data);
      }

      const rest = list.filter((_, i) => special[i] === null);
      const fwd = rest.length ? [].concat(await upstream(Array.isArray(calls) ? rest : rest[0])) : [];
      await Promise.all(fwd.filter((r) => BLOCK_METHODS.has(rest.find((c) => c?.id === r?.id)?.method)).map((r) => patch(r, upstream)));
      if (!Array.isArray(calls)) return json(special[0] ?? fwd[0]);
      const byId = new Map(fwd.map((r) => [r?.id, r]));
      return json(list.map((c, i) => special[i] ?? byId.get(c?.id)).filter(Boolean));
    } catch (e) {
      return rpcError(Array.isArray(calls) ? null : calls?.id ?? null, -32603, `upstream: ${e.message}`);
    }
  },
};
