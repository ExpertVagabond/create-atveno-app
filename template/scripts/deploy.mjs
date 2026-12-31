// Deploys HelloAtveno with viem from the forge build output, then records it in deployments.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { createPublicClient, createWalletClient, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { atvenoTestnet, EXPLORER_URL, privateKey } from './chain.mjs';

const artifact = JSON.parse(readFileSync('out/HelloAtveno.sol/HelloAtveno.json', 'utf8'));
const account = privateKeyToAccount(privateKey());
const wallet = createWalletClient({ account, chain: atvenoTestnet, transport: http() });
const client = createPublicClient({ chain: atvenoTestnet, transport: http() });

const message = process.argv[2] ?? 'Hello, Atveno';
console.log(`deploying HelloAtveno("${message}") from ${account.address} ...`);
const hash = await wallet.deployContract({ abi: artifact.abi, bytecode: artifact.bytecode.object, args: [message] });
console.log(`tx       : ${hash}`);
const receipt = await client.waitForTransactionReceipt({ hash, timeout: 180_000 });
if (receipt.status !== 'success') throw new Error(`deploy reverted in block ${receipt.blockNumber}`);

const deployment = { contract: 'HelloAtveno', address: receipt.contractAddress, tx: hash, block: Number(receipt.blockNumber), chainId: atvenoTestnet.id };
writeFileSync('deployments.json', `${JSON.stringify(deployment, null, 2)}\n`);
console.log(`address  : ${receipt.contractAddress} (block ${receipt.blockNumber}, saved to deployments.json)`);
console.log(`explorer : ${EXPLORER_URL}/address/${receipt.contractAddress}`);
