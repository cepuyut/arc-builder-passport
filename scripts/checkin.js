import { readFile, appendFile, mkdir } from 'node:fs/promises';
import { Wallet, JsonRpcProvider, Contract } from 'ethers';

const envText = await readFile('.env', 'utf8');
const env = Object.fromEntries(envText.split(/\r?\n/).filter(l => l && !l.startsWith('#') && l.includes('=')).map(l => [l.slice(0,l.indexOf('=')), l.slice(l.indexOf('=')+1)]));
if (!env.ARC_PRIVATE_KEY) throw new Error('ARC_PRIVATE_KEY missing');
if (!env.ARC_ACTIVITY_CONTRACT) throw new Error('ARC_ACTIVITY_CONTRACT missing');
const abi = [
  'function checkIn(string note) external',
  'function checkInCount() view returns (uint256)',
  'function lastCheckInAt() view returns (uint256)',
  'function label() view returns (string)'
];
const provider = new JsonRpcProvider(env.ARC_RPC_URL || 'https://rpc.testnet.arc.network', Number(env.ARC_CHAIN_ID || 5042002));
const wallet = new Wallet(env.ARC_PRIVATE_KEY, provider);
const contract = new Contract(env.ARC_ACTIVITY_CONTRACT, abi, wallet);
const note = process.argv.slice(2).join(' ') || `builder heartbeat ${new Date().toISOString()}`;
const tx = await contract.checkIn(note);
const receipt = await tx.wait();
const count = await contract.checkInCount();
await mkdir('data', { recursive: true });
const event = { ts: new Date().toISOString(), bot: 'arc-activity-proof', type: 'contract_checkin', contract: env.ARC_ACTIVITY_CONTRACT, txHash: receipt.hash, blockNumber: receipt.blockNumber, count: count.toString(), note };
await appendFile('data/activity.log', JSON.stringify(event) + '\n');
console.log(JSON.stringify(event));
