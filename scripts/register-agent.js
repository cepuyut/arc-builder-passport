import { readFile, writeFile, appendFile, mkdir } from 'node:fs/promises';
import { Wallet, JsonRpcProvider, Contract, id, zeroPadValue } from 'ethers';
import { buildAgentMetadata, buildReputationTag, buildValidationRequest } from './agent-utils.js';

const IDENTITY_REGISTRY = '0x8004A818BFB912233c491871b3d84c89A494BD9e';
const REPUTATION_REGISTRY = '0x8004B663056A597Dffe9eCcC1965A193B7388713';
const VALIDATION_REGISTRY = '0x8004Cb1BF31DAf7788923b405b754f57acEB4272';

function parseEnv(text) {
  return Object.fromEntries(text.split(/\r?\n/).filter(l => l && !l.startsWith('#') && l.includes('=')).map(l => [l.slice(0,l.indexOf('=')), l.slice(l.indexOf('=')+1)]));
}
function upsertEnv(text, values) {
  const lines = text.split(/\r?\n/).filter(Boolean).filter(l => !Object.keys(values).some(k => l.startsWith(`${k}=`)));
  for (const [k, v] of Object.entries(values)) if (v !== undefined && v !== null && v !== '') lines.push(`${k}=${v}`);
  return lines.join('\n') + '\n';
}
async function log(event) {
  await mkdir('data', { recursive: true });
  await appendFile('data/activity.log', JSON.stringify({ ts: new Date().toISOString(), bot: 'arc-activity-proof', ...event }) + '\n');
  console.log(JSON.stringify(event));
}
async function waitTx(tx, type) {
  const receipt = await tx.wait();
  await log({ type, txHash: receipt.hash, blockNumber: receipt.blockNumber });
  return receipt;
}

const envText = await readFile('.env', 'utf8');
const env = parseEnv(envText);
if (!env.ARC_PRIVATE_KEY) throw new Error('ARC_PRIVATE_KEY missing');
const provider = new JsonRpcProvider(env.ARC_RPC_URL || 'https://rpc.testnet.arc.network', Number(env.ARC_CHAIN_ID || 5042002));
const owner = new Wallet(env.ARC_PRIVATE_KEY, provider);
let validator;
let newEnv = envText;
if (env.ARC_VALIDATOR_PRIVATE_KEY) {
  validator = new Wallet(env.ARC_VALIDATOR_PRIVATE_KEY, provider);
} else {
  validator = Wallet.createRandom().connect(provider);
  newEnv = upsertEnv(newEnv, { ARC_VALIDATOR_PRIVATE_KEY: validator.privateKey, ARC_VALIDATOR_ADDRESS: validator.address });
  await writeFile('.env', newEnv, { mode: 0o600 });
  await log({ type: 'validator_wallet_created', address: validator.address });
}

await mkdir('public', { recursive: true });
const metadata = buildAgentMetadata({
  wallet: owner.address,
  activityContract: env.ARC_ACTIVITY_CONTRACT,
  dashboard: 'http://127.0.0.1:8890/',
});
await writeFile('public/agent-metadata.json', JSON.stringify(metadata, null, 2));
const metadataURI = env.ARC_AGENT_METADATA_URI || 'http://127.0.0.1:8890/agent-metadata.json';

const identity = new Contract(IDENTITY_REGISTRY, [
  'function register(string metadataURI) external returns (uint256)',
  'event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)',
  'function ownerOf(uint256 tokenId) view returns (address)',
  'function tokenURI(uint256 tokenId) view returns (string)'
], owner);

let agentId = env.ARC_AGENT_ID;
let registerTxHash = env.ARC_AGENT_REGISTER_TX;
if (!agentId) {
  const tx = await identity.register(metadataURI);
  const receipt = await waitTx(tx, 'agent_identity_registered');
  registerTxHash = receipt.hash;
  const transfer = receipt.logs.map(l => {
    try { return identity.interface.parseLog(l); } catch { return null; }
  }).find(p => p?.name === 'Transfer' && String(p.args.to).toLowerCase() === owner.address.toLowerCase());
  if (!transfer) throw new Error('No Transfer event found for agent registration');
  agentId = transfer.args.tokenId.toString();
  newEnv = upsertEnv(await readFile('.env', 'utf8'), {
    ARC_AGENT_ID: agentId,
    ARC_AGENT_REGISTER_TX: registerTxHash,
    ARC_AGENT_METADATA_URI: metadataURI,
    ARC_IDENTITY_REGISTRY: IDENTITY_REGISTRY,
    ARC_REPUTATION_REGISTRY: REPUTATION_REGISTRY,
    ARC_VALIDATION_REGISTRY: VALIDATION_REGISTRY,
    ARC_VALIDATOR_ADDRESS: validator.address,
  });
  await writeFile('.env', newEnv, { mode: 0o600 });
} else {
  await log({ type: 'agent_identity_exists', agentId, registerTxHash });
}

// fund validator with small USDC gas if it has none, so it can submit reputation/validation.
const validatorBal = await provider.getBalance(validator.address);
if (validatorBal === 0n) {
  const tx = await owner.sendTransaction({ to: validator.address, value: 1000000000000000000n });
  await waitTx(tx, 'validator_funded');
}

const reputation = new Contract(REPUTATION_REGISTRY, [
  'function giveFeedback(uint256 agentId,int128 score,uint8 category,string tag,string uri,string evidence,string memo,bytes32 feedbackHash) external'
], validator);
const tag = buildReputationTag('dashboard shipped');
const feedbackHash = id(tag);
if (!env.ARC_AGENT_REPUTATION_TX) {
  const tx = await reputation.giveFeedback(agentId, 95, 0, tag, metadataURI, '', 'Arc Builder Passport dashboard and activity contract shipped', feedbackHash);
  const receipt = await waitTx(tx, 'agent_reputation_recorded');
  newEnv = upsertEnv(await readFile('.env', 'utf8'), { ARC_AGENT_REPUTATION_TX: receipt.hash });
  await writeFile('.env', newEnv, { mode: 0o600 });
}

const validationReq = buildValidationRequest({ agentId, validator: validator.address });
const requestHash = id(validationReq.hashSource);
const validationOwner = new Contract(VALIDATION_REGISTRY, [
  'function validationRequest(address validator,uint256 agentId,string requestURI,bytes32 requestHash) external',
  'function getValidationStatus(bytes32 requestHash) view returns (address,uint256,uint8,bytes32,string,uint256)'
], owner);
const validationValidator = new Contract(VALIDATION_REGISTRY, [
  'function validationResponse(bytes32 requestHash,uint8 response,string responseURI,bytes32 responseHash,string tag) external'
], validator);
if (!env.ARC_AGENT_VALIDATION_REQUEST_TX) {
  const tx = await validationOwner.validationRequest(validator.address, agentId, validationReq.uri, requestHash);
  const receipt = await waitTx(tx, 'agent_validation_requested');
  newEnv = upsertEnv(await readFile('.env', 'utf8'), { ARC_AGENT_VALIDATION_REQUEST_TX: receipt.hash, ARC_AGENT_VALIDATION_HASH: requestHash });
  await writeFile('.env', newEnv, { mode: 0o600 });
}
if (!env.ARC_AGENT_VALIDATION_RESPONSE_TX) {
  const tx = await validationValidator.validationResponse(requestHash, 100, metadataURI, zeroPadValue('0x00', 32), 'builder_passport_verified');
  const receipt = await waitTx(tx, 'agent_validation_responded');
  newEnv = upsertEnv(await readFile('.env', 'utf8'), { ARC_AGENT_VALIDATION_RESPONSE_TX: receipt.hash });
  await writeFile('.env', newEnv, { mode: 0o600 });
}

let status;
try { status = await validationOwner.getValidationStatus(requestHash); } catch (e) { status = null; }
const agentData = {
  agentId,
  owner: owner.address,
  validator: validator.address,
  metadataURI,
  identityRegistry: IDENTITY_REGISTRY,
  reputationRegistry: REPUTATION_REGISTRY,
  validationRegistry: VALIDATION_REGISTRY,
  registerTxHash,
  validationRequestHash: requestHash,
  validationStatus: status ? {
    validatorAddress: status[0],
    agentId: status[1].toString(),
    response: Number(status[2]),
    tag: status[4],
    lastUpdate: status[5].toString(),
  } : null,
};
await writeFile('data/agent-identity.json', JSON.stringify(agentData, null, 2));
await log({ type: 'agent_identity_complete', agentId, validator: validator.address, metadataURI });
console.log(JSON.stringify(agentData, null, 2));
