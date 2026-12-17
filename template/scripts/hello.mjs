// Reads the deployed HelloAtveno message with ethers v6, or sets a new one: npm run hello -- "new message".
// ethers fills in fees itself here (getFeeData), which only works through the compat endpoint.
import { readFileSync } from 'node:fs';
import { Contract, JsonRpcProvider, Wallet } from 'ethers';
import { RPC_URL, atvenoTestnet, privateKey } from './chain.mjs';

const { address } = JSON.parse(readFileSync('deployments.json', 'utf8'));
const abi = JSON.parse(readFileSync('out/HelloAtveno.sol/HelloAtveno.json', 'utf8')).abi;
const provider = new JsonRpcProvider(RPC_URL, atvenoTestnet.id, { staticNetwork: true });
const next = process.argv[2];

if (next) {
  const hello = new Contract(address, abi, new Wallet(privateKey(), provider));
  const tx = await hello.setMessage(next);
  console.log(`tx       : ${tx.hash}`);
  const receipt = await tx.wait();
  console.log(`mined    : block ${receipt.blockNumber}`);
}
console.log(`message  : "${await new Contract(address, abi, provider).message()}" at ${address}`);
