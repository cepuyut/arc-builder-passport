import { readFile, appendFile, mkdir } from 'node:fs/promises';
import { Wallet, JsonRpcProvider, Contract } from 'ethers';

const envText = await readFile('.env', 'utf8');
const env = Object.fromEntries(envText.split(/\r?\n/).filter(l => l && !l.startsWith('#') && l.includes('=')).map(l => [l.slice(0,l.indexOf('=')), l.slice(l.indexOf('=')+1)]));
if (!env.ARC_PRIVATE_KEY) throw new Error('ARC_PRIVATE_KEY missing');
if (!env.ARC_ACTIVITY_CONTRACT) throw new Error('ARC_ACTIVITY_CONTRACT missing');
const newLabel = process.argv.slice(2).join(' ') || 'Arc Builder Passport';
const abi = ['function setLabel(string newLabel) external', 'function label() view returns (string)'];
const provider = new JsonRpcProvider(env.ARC_RPC_URL || 'https://rpc.testnet.arc.network', Number(env.ARC_CHAIN_ID || 5042002));
const wallet = new Wallet(env.ARC_PRIVATE_KEY, provider);
const contract = new Contract(env.ARC_ACTIVITY_CONTRACT, abi, wallet);
const tx = await contract.setLabel(newLabel);
const receipt = await tx.wait();
const label = await contract.label();
await mkdir('data', { recursive: true });
const event = { ts: new Date().toISOString(), bot: 'arc-activity-proof', type: 'label_updated', contract: env.ARC_ACTIVITY_CONTRACT, txHash: receipt.hash, blockNumber: receipt.blockNumber, label };
await appendFile('data/activity.log', JSON.stringify(event) + '\n');
console.log(JSON.stringify(event));
