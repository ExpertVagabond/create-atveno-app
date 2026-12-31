// Atveno Testnet for viem and ethers. ATVENO_RPC_URL comes from .env and defaults to the official RPC,
// which ethers v6, viem and Foundry all read directly.
import { defineChain } from 'viem';

export const RPC_URL = process.env.ATVENO_RPC_URL || 'https://rpc-testnet.atveno.ai';
export const FAUCET_URL = 'https://faucet.atveno.ai/';
export const EXPLORER_URL = 'https://scan.atveno.ai';

export const atvenoTestnet = defineChain({
  id: 20_261_117,
  name: 'Atveno Testnet',
  nativeCurrency: { decimals: 18, name: 'ATV', symbol: 'ATV' },
  rpcUrls: { default: { http: [RPC_URL] } },
  // Keep the slash after /api: the explorer redirects /api, and a redirected POST loses its body.
  blockExplorers: { default: { name: 'Atveno Explorer', url: EXPLORER_URL, apiUrl: `${EXPLORER_URL}/api/` } },
  contracts: { multicall3: { address: '0xcA11bde05977b3631167028862bE2a173976CA11', blockCreated: 0 } },
  blockTime: 10_600, // target, in ms
  testnet: true,
});

export function privateKey() {
  const key = process.env.ATVENO_PRIVATE_KEY;
  if (!key) throw new Error('No ATVENO_PRIVATE_KEY in .env. Run `npm run wallet` first.');
  return key;
}
