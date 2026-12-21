#!/usr/bin/env node
// create-atveno-app: copies the Atveno Testnet starter into a new folder.
// Usage: npx create-atveno-app <dir> [--rpc <url>]
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Atveno's official RPC. Since 2026-12-21 it returns difficulty/nonce/mixHash itself, so ethers v6 and Foundry
// work against it directly. Override with --rpc or ATVENO_RPC_URL (for example the optional worker/ endpoint).
const DEFAULT_RPC = 'https://rpc-testnet.atveno.ai';
const TEMPLATE = fileURLToPath(new URL('../template', import.meta.url));
const TEXT_FILES = ['package.json', 'README.md', '.env.example', '.mcp.json'];

const args = process.argv.slice(2);
const rpcAt = args.indexOf('--rpc');
const rpc = rpcAt >= 0 ? args.splice(rpcAt, 2)[1] : process.env.ATVENO_RPC_URL || DEFAULT_RPC;
const dir = args[0];

if (!dir || dir.startsWith('-') || !rpc?.startsWith('http')) {
  console.error('Usage: npx create-atveno-app <dir> [--rpc <url>]');
  process.exit(1);
}
const target = resolve(dir);
if (existsSync(target) && readdirSync(target).length) {
  console.error(`${target} exists and is not empty.`);
  process.exit(1);
}

const name = basename(target).toLowerCase().replace(/[^a-z0-9-_.]/g, '-');
cpSync(TEMPLATE, target, { recursive: true });
renameSync(join(target, '_gitignore'), join(target, '.gitignore'));
for (const f of TEXT_FILES) {
  const p = join(target, f);
  writeFileSync(p, readFileSync(p, 'utf8').replaceAll('__APP_NAME__', name).replaceAll('__ATVENO_RPC__', rpc));
}
writeFileSync(join(target, '.env'), readFileSync(join(target, '.env.example'), 'utf8'));

const cd = relative(process.cwd(), target) || '.';
console.log(`Atveno Testnet starter created in ${cd} (RPC ${rpc})

  cd ${cd}
  npm install
  npm run wallet     # then claim 1 ATV at https://faucet.atveno.ai/
  npm run check
  npm run deploy
`);
