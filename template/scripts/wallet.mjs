// Creates a fresh testnet wallet in .env, or shows the one already there. Testnet only: the key sits in plain text.
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { FAUCET_URL } from './chain.mjs';

let key = process.env.ATVENO_PRIVATE_KEY;
if (!key) {
  key = generatePrivateKey();
  const env = existsSync('.env') ? readFileSync('.env', 'utf8') : '';
  const line = `ATVENO_PRIVATE_KEY=${key}`;
  if (existsSync('.env')) chmodSync('.env', 0o600); // owner-only before the key goes in; `mode` only applies on create
  writeFileSync('.env', /^ATVENO_PRIVATE_KEY=.*$/m.test(env) ? env.replace(/^ATVENO_PRIVATE_KEY=.*$/m, line) : `${env.trimEnd()}\n${line}\n`, { mode: 0o600 });
  console.log('New testnet wallet saved to .env (never use this key on a real network).');
}
const { address } = privateKeyToAccount(key);
console.log(`address : ${address}`);
console.log(`faucet  : ${FAUCET_URL} (paste the address above, 1 ATV per claim)`);
