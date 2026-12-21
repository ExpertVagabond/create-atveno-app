import w from '../src/index.js';
const of = globalThis.fetch;
let upstreamCalls = 0;
globalThis.fetch = (u, o) => { upstreamCalls++; o.headers = { ...o.headers, 'user-agent': 'atveno-compat-test' }; return of(u, o); };
const env = { UPSTREAM: 'https://rpc-testnet.atveno.ai' };
const rpc = async (body) => { upstreamCalls = 0; const r = await w.fetch(new Request('http://x/', { method: 'POST', body: JSON.stringify(body) }), env); return [await r.json(), upstreamCalls]; };
let fails = 0;
const ok = (name, cond, extra = '') => { if (!cond) fails++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name} ${extra}`); };
const hx = (n) => '0x' + n.toString(16);
const A = { address: '0x70d636e753d395b9f5f1b2355d8938b07f3196ee' };

let [r, n] = await rpc({ jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] });
const head = Number(r.result); ok('passthrough blockNumber', head > 244000, `head=${head} upstream=${n}`);
[r] = await rpc({ jsonrpc: '2.0', id: 2, method: 'eth_getBlockReward', params: ['latest'] });
ok('getBlockReward by tag', r.result && !r.error, JSON.stringify(r).slice(0, 140));
[r] = await rpc({ jsonrpc: '2.0', id: 3, method: 'eth_getBlockReward', params: [head - 5] });
ok('getBlockReward by number (int)', r.result && !r.error);
[r] = await rpc({ jsonrpc: '2.0', id: 4, method: 'eth_getBlockReward', params: [hx(head - 5)] });
ok('getBlockReward by hex number', r.result && !r.error);
[r] = await rpc({ jsonrpc: '2.0', id: 5, method: 'eth_getBlockReward', params: [hx(head + 100000)] });
ok('getBlockReward future block -> null', r.result === null && !r.error, JSON.stringify(r));
[r, n] = await rpc({ jsonrpc: '2.0', id: 6, method: 'eth_getLogs', params: [{ ...A, fromBlock: hx(head - 65000), toBlock: 'latest' }] });
const split = r.result;
ok('getLogs 65k filtered span split (11 pieces, 2 groups)', Array.isArray(r.result), `logs=${r.result?.length} err=${JSON.stringify(r.error)} upstream=${n}`);
const d = await (await of(env.UPSTREAM, { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 't' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_getLogs', params: [{ fromBlock: hx(head - 25000), toBlock: hx(head) }] }) })).json();
ok('upstream itself rejects 25k span', !!d.error, JSON.stringify(d.error));
// equivalence: same range as three direct calls
const parts = [];
const direct = [];
for (let s = head - 65000; s <= head; s += 9999) parts.push({ jsonrpc: '2.0', id: parts.length, method: 'eth_getLogs', params: [{ ...A, fromBlock: hx(s), toBlock: hx(Math.min(head, s + 9998)) }] });
for (const p of parts) direct.push(...(await (await of(env.UPSTREAM, { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 't' }, body: JSON.stringify(p) })).json()).result);
ok('split == direct pieces (same logs, same order)', Array.isArray(split) && split.length === direct.length && split.every((l, i) => l.transactionHash === direct[i].transactionHash && l.logIndex === direct[i].logIndex), `direct=${direct.length}`);
[r, n] = await rpc({ jsonrpc: '2.0', id: 7, method: 'eth_getLogs', params: [{ fromBlock: hx(head - 5000), toBlock: hx(head) }] });
ok('small span forwarded as-is (RPC result-cap error passes through)', n === 1 && r.error?.code === -32602, `upstream=${n} ${r.error?.message?.slice(0, 60)}`);
[r, n] = await rpc({ jsonrpc: '2.0', id: 10, method: 'eth_getLogs', params: [{ fromBlock: hx(head - 60000), toBlock: hx(head) }] });
ok('dense unfiltered wide span stops early with RPC error', !!r.error && n <= 2, `upstream=${n} ${r.error?.message?.slice(0, 60)}`);
[r] = await rpc({ jsonrpc: '2.0', id: 8, method: 'eth_getLogs', params: [{ fromBlock: '0x0', toBlock: 'latest' }] });
ok('getLogs > 199,980 span -> clear error', r.error?.code === -32005, r.error?.message);
[r] = await rpc({ jsonrpc: '2.0', id: 9, method: 'eth_getBlockByNumber', params: ['safe', false] });
ok('safe still rejected (by design)', !!r.error, JSON.stringify(r.error));
[r] = await rpc([
  { jsonrpc: '2.0', id: 'a', method: 'eth_chainId', params: [] },
  { jsonrpc: '2.0', id: 'b', method: 'eth_getBlockReward', params: ['latest'] },
  { jsonrpc: '2.0', id: 'c', method: 'eth_getBlockByNumber', params: ['latest', false] },
]);
ok('mixed batch keeps order + ids', Array.isArray(r) && r.map((x) => x.id).join('') === 'abc' && r[0].result === '0x13528fd' && r[1].result && r[2].result?.difficulty, JSON.stringify(r.map((x) => [x.id, !!x.result])));
const g = await (await w.fetch(new Request('http://x/'), env)).json();
ok('GET describes new behaviour', g.also?.length === 2, JSON.stringify(g.also));
console.log(`\n${fails} failed`);
process.exit(fails ? 1 : 0);
