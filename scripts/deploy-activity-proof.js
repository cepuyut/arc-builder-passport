import { readFile, writeFile, appendFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import solc from 'solc';
import { Wallet, JsonRpcProvider, ContractFactory, formatUnits } from 'ethers';

const envText = await readFile('.env', 'utf8');
const env = Object.fromEntries(envText.split(/\r?\n/).filter(l => l && !l.startsWith('#') && l.includes('=')).map(l => [l.slice(0,l.indexOf('=')), l.slice(l.indexOf('=')+1)]));
const rpc = env.ARC_RPC_URL || 'https://rpc.testnet.arc.network';
const chainId = Number(env.ARC_CHAIN_ID || 5042002);
if (!env.ARC_PRIVATE_KEY) throw new Error('ARC_PRIVATE_KEY missing');

const source = await readFile('contracts/ArcActivityProof.sol', 'utf8');
const input = {
  language: 'Solidity',
  sources: { 'ArcActivityProof.sol': { content: source } },
  settings: { outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } } }
};
const output = JSON.parse(solc.compile(JSON.stringify(input)));
if (output.errors?.some(e => e.severity === 'error')) throw new Error(JSON.stringify(output.errors, null, 2));
const c = output.contracts['ArcActivityProof.sol'].ArcActivityProof;
const provider = new JsonRpcProvider(rpc, chainId);
const wallet = new Wallet(env.ARC_PRIVATE_KEY, provider);
const balance = await provider.getBalance(wallet.address);
console.log(JSON.stringify({ step: 'predeploy', address: wallet.address, balanceUsdcGas: formatUnits(balance, 18) }));

const factory = new ContractFactory(c.abi, c.evm.bytecode.object, wallet);
const contract = await factory.deploy('Arc builder activity proof');
const receipt = await contract.deploymentTransaction().wait();
const address = await contract.getAddress();

const lines = envText.split(/\r?\n/).filter(Boolean).filter(l => !l.startsWith('ARC_ACTIVITY_CONTRACT='));
lines.push(`ARC_ACTIVITY_CONTRACT=${address}`);
await writeFile('.env', lines.join('\n') + '\n', { mode: 0o600 });
await mkdir('data', { recursive: true });
await writeFile('data/activity-contract.json', JSON.stringify({ address, deployTx: receipt.hash, blockNumber: receipt.blockNumber, deployedAt: new Date().toISOString(), chainId }, null, 2));
await appendFile('data/activity.log', JSON.stringify({ ts: new Date().toISOString(), bot: 'arc-activity-proof', type: 'contract_deployed', address, txHash: receipt.hash, blockNumber: receipt.blockNumber }) + '\n');
console.log(JSON.stringify({ step: 'deployed', contract: address, txHash: receipt.hash, blockNumber: receipt.blockNumber }));
