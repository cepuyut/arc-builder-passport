import { readFile, writeFile, appendFile, mkdir } from 'node:fs/promises';
import { Wallet, JsonRpcProvider, Contract, parseUnits, formatUnits, id } from 'ethers';
import {
  AGENTIC_COMMERCE_CONTRACT,
  ARC_USDC_CONTRACT,
  ZERO_ADDRESS,
  agenticCommerceAbi,
  erc20Abi,
  buildJobDescription,
  buildDeliverableHashSource,
  decodeJobTuple,
  buildJobSummary,
} from './job-utils.js';

function parseEnv(text) {
  return Object.fromEntries(text.split(/\r?\n/).filter(l => l && !l.startsWith('#') && l.includes('=')).map(l => [l.slice(0,l.indexOf('=')), l.slice(l.indexOf('=')+1)]));
}
function upsertEnv(text, values) {
  const keys = Object.keys(values);
  const lines = text.split(/\r?\n/).filter(Boolean).filter(l => !keys.some(k => l.startsWith(`${k}=`)));
  for (const [k, v] of Object.entries(values)) if (v !== undefined && v !== null && v !== '') lines.push(`${k}=${v}`);
  return lines.join('\n') + '\n';
}
async function log(event) {
  await mkdir('data', { recursive: true });
  const row = { ts: new Date().toISOString(), bot: 'arc-activity-proof', ...event };
  await appendFile('data/activity.log', JSON.stringify(row) + '\n');
  console.log(JSON.stringify(row));
}
async function waitTx(tx, type) {
  const receipt = await tx.wait();
  await log({ type, txHash: receipt.hash, blockNumber: receipt.blockNumber });
  return receipt;
}
function extractJobId(contract, receipt) {
  for (const line of receipt.logs) {
    try {
      const parsed = contract.interface.parseLog(line);
      if (parsed?.name === 'JobCreated') return parsed.args.jobId.toString();
    } catch {}
  }
  throw new Error('Could not parse JobCreated event');
}

const envText = await readFile('.env', 'utf8');
const env = parseEnv(envText);
if (!env.ARC_PRIVATE_KEY) throw new Error('ARC_PRIVATE_KEY missing');
if (!env.ARC_AGENT_ID) throw new Error('ARC_AGENT_ID missing; run npm run agent first');
if (env.ARC_ERC8183_JOB_STATUS === 'Completed' && env.ARC_ERC8183_JOB_ID) {
  await log({ type: 'erc8183_job_already_completed', jobId: env.ARC_ERC8183_JOB_ID });
  console.log(await readFile('data/erc8183-job.json', 'utf8'));
  process.exit(0);
}

const provider = new JsonRpcProvider(env.ARC_RPC_URL || 'https://rpc.testnet.arc.network', Number(env.ARC_CHAIN_ID || 5042002));
const client = new Wallet(env.ARC_PRIVATE_KEY, provider);
let providerWallet;
let latestEnvText = envText;
if (env.ARC_PROVIDER_PRIVATE_KEY) {
  providerWallet = new Wallet(env.ARC_PROVIDER_PRIVATE_KEY, provider);
} else {
  providerWallet = Wallet.createRandom().connect(provider);
  latestEnvText = upsertEnv(latestEnvText, { ARC_PROVIDER_PRIVATE_KEY: providerWallet.privateKey, ARC_PROVIDER_ADDRESS: providerWallet.address });
  await writeFile('.env', latestEnvText, { mode: 0o600 });
  await log({ type: 'erc8183_provider_wallet_created', address: providerWallet.address });
}

const commerceClient = new Contract(AGENTIC_COMMERCE_CONTRACT, agenticCommerceAbi, client);
const commerceProvider = new Contract(AGENTIC_COMMERCE_CONTRACT, agenticCommerceAbi, providerWallet);
const usdcClient = new Contract(ARC_USDC_CONTRACT, erc20Abi, client);
const usdcProvider = new Contract(ARC_USDC_CONTRACT, erc20Abi, providerWallet);

const budget = parseUnits(env.ARC_ERC8183_BUDGET_USDC || '1', 6);
const providerGas = await provider.getBalance(providerWallet.address);
if (providerGas === 0n) {
  await waitTx(await client.sendTransaction({ to: providerWallet.address, value: parseUnits('1', 18) }), 'erc8183_provider_funded_for_gas');
}
const providerToken = await usdcProvider.balanceOf(providerWallet.address);
if (providerToken === 0n) {
  // Starter transfer for demos and to show provider-side wallet activity; escrow budget is funded by client.
  await waitTx(await usdcClient.transfer(providerWallet.address, parseUnits('1', 6)), 'erc8183_provider_usdc_starter_transfer');
}

const task = 'Build and verify Arc Builder Passport dashboard + ERC-8004 identity proof';
const description = buildJobDescription({ agentId: env.ARC_AGENT_ID, task });
const expiredAt = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60;
const createReceipt = await waitTx(await commerceClient.createJob(providerWallet.address, client.address, expiredAt, description, ZERO_ADDRESS), 'erc8183_job_created');
const jobId = extractJobId(commerceClient, createReceipt);

await waitTx(await commerceProvider.setBudget(jobId, budget, '0x'), 'erc8183_budget_set');
const allowance = await usdcClient.allowance(client.address, AGENTIC_COMMERCE_CONTRACT);
if (allowance < budget) await waitTx(await usdcClient.approve(AGENTIC_COMMERCE_CONTRACT, budget), 'erc8183_usdc_approved');
await waitTx(await commerceClient.fund(jobId, '0x'), 'erc8183_job_funded');

const deliverableSource = buildDeliverableHashSource({
  agentId: env.ARC_AGENT_ID,
  dashboard: env.ARC_AGENT_METADATA_URI || 'http://127.0.0.1:8890/',
  activityContract: env.ARC_ACTIVITY_CONTRACT,
});
const deliverableHash = id(deliverableSource);
await waitTx(await commerceProvider.submit(jobId, deliverableHash, '0x'), 'erc8183_deliverable_submitted');
const reasonHash = id('deliverable-approved');
await waitTx(await commerceClient.complete(jobId, reasonHash, '0x'), 'erc8183_job_completed');

const job = decodeJobTuple(await commerceClient.getJob(jobId));
const summary = buildJobSummary({
  jobId,
  statusName: job.statusName,
  budgetUsdc: formatUnits(job.budgetRaw, 6),
  deliverableHash,
  reasonHash,
  txs: Object.fromEntries((await readFile('data/activity.log', 'utf8')).trim().split(/\r?\n/).map(line => JSON.parse(line)).filter(e => String(e.type || '').startsWith('erc8183_') && e.txHash).slice(-8).map(e => [e.type, e.txHash])),
});
summary.client = client.address;
summary.provider = providerWallet.address;
summary.evaluator = client.address;
summary.description = description;
summary.job = job;
summary.deliverableSource = deliverableSource;
await writeFile('data/erc8183-job.json', JSON.stringify(summary, null, 2));
const updatedEnv = upsertEnv(await readFile('.env', 'utf8'), {
  ARC_PROVIDER_ADDRESS: providerWallet.address,
  ARC_ERC8183_CONTRACT: AGENTIC_COMMERCE_CONTRACT,
  ARC_ERC8183_JOB_ID: jobId,
  ARC_ERC8183_JOB_STATUS: job.statusName,
  ARC_ERC8183_DELIVERABLE_HASH: deliverableHash,
  ARC_ERC8183_REASON_HASH: reasonHash,
});
await writeFile('.env', updatedEnv, { mode: 0o600 });
await log({ type: 'erc8183_job_lifecycle_complete', jobId, status: job.statusName, budgetUsdc: summary.budgetUsdc, deliverableHash });
console.log(JSON.stringify(summary, null, 2));
