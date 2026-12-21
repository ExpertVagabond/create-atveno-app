// Health check: chain ID, head, wallet balance (viem), then whether ethers v6 can read blocks through this RPC.
import { createPublicClient, formatEther, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { JsonRpcProvider } from 'ethers';
import { RPC_URL, FAUCET_URL, atvenoTestnet } from './chain.mjs';

const client = createPublicClient({ chain: atvenoTestnet, transport: http() });
const chainId = await client.getChainId();
const head = await client.getBlock();
console.log(`rpc      : ${RPC_URL}`);
console.log(`chain id : ${chainId}${chainId === atvenoTestnet.id ? '' : ` (expected ${atvenoTestnet.id})`}`);
console.log(`head     : ${head.number}, ${Math.round(Date.now() / 1000) - Number(head.timestamp)}s old`);

if (process.env.ATVENO_PRIVATE_KEY) {
  const { address } = privateKeyToAccount(process.env.ATVENO_PRIVATE_KEY);
  const wei = await client.getBalance({ address });
  console.log(`wallet   : ${address}`);
  console.log(`balance  : ${formatEther(wei)} ATV${wei === 0n ? `  -> claim at ${FAUCET_URL}` : ''}`);
} else {
  console.log('wallet   : none yet (npm run wallet)');
}

try {
  const block = await new JsonRpcProvider(RPC_URL, atvenoTestnet.id, { staticNetwork: true }).getBlock('latest');
  console.log(`ethers   : OK, reads blocks (difficulty ${block.difficulty})`);
} catch (e) {
  console.log(`ethers   : FAILS on this RPC (${e.shortMessage ?? e.message.split('\n')[0]})`);
  console.log('           If blocks lack `difficulty`, try ATVENO_RPC_URL=https://atveno-rpc.purplesquirrelnetworks.workers.dev');
  process.exitCode = 1;
}
