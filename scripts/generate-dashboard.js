import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { Wallet, JsonRpcProvider, Contract, formatUnits } from 'ethers';
import { renderDashboardHtml } from './activity-utils.js';

const envText = await readFile('.env', 'utf8');
const env = Object.fromEntries(envText.split(/\r?\n/).filter(l => l && !l.startsWith('#') && l.includes('=')).map(l => [l.slice(0,l.indexOf('=')), l.slice(l.indexOf('=')+1)]));
const logText = await readFile('data/activity.log', 'utf8').catch(() => '');
const events = logText.trim().split(/\r?\n/).filter(Boolean).map(line => { try { return JSON.parse(line); } catch { return null; } }).filter(Boolean);
const latestTx = [...events].reverse().find(e => e.txHash)?.txHash || '';
const agentData = JSON.parse(await readFile('data/agent-identity.json', 'utf8').catch(() => '{}'));
const jobData = JSON.parse(await readFile('data/erc8183-job.json', 'utf8').catch(() => '{}'));
const provider = new JsonRpcProvider(env.ARC_RPC_URL || 'https://rpc.testnet.arc.network', Number(env.ARC_CHAIN_ID || 5042002));
const wallet = new Wallet(env.ARC_PRIVATE_KEY, provider);
const abi = [
  'function label() view returns (string)',
  'function checkInCount() view returns (uint256)',
  'function lastCheckInAt() view returns (uint256)'
];
const contract = new Contract(env.ARC_ACTIVITY_CONTRACT, abi, provider);
const [balance, txCount, label, checkInCount] = await Promise.all([
  provider.getBalance(wallet.address),
  provider.getTransactionCount(wallet.address),
  contract.label(),
  contract.checkInCount(),
]);
const html = renderDashboardHtml({
  wallet: wallet.address,
  contract: env.ARC_ACTIVITY_CONTRACT,
  balance: formatUnits(balance, 18),
  txCount,
  checkInCount: checkInCount.toString(),
  label,
  explorer: env.ARC_EXPLORER_URL || 'https://testnet.arcscan.app',
  latestTx,
  agentId: agentData.agentId,
  validator: agentData.validator,
  validationTag: agentData.validationStatus?.tag,
  validationResponse: agentData.validationStatus?.response,
  erc8183JobId: jobData.jobId,
  erc8183Status: jobData.statusName,
  erc8183BudgetUsdc: jobData.budgetUsdc,
  erc8183DeliverableHash: jobData.deliverableHash,
});
await mkdir('public', { recursive: true });
await writeFile('public/index.html', html);
console.log(JSON.stringify({ dashboard: 'public/index.html', wallet: wallet.address, contract: env.ARC_ACTIVITY_CONTRACT, label, checkInCount: checkInCount.toString(), txCount, latestTx }));
