import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { buildReadmeMarkdown, buildEnvExample, buildArchitectureDiagramHtml } from './portfolio-utils.js';

function parseEnv(text) {
  return Object.fromEntries(text.split(/\r?\n/).filter(l => l && !l.startsWith('#') && l.includes('=')).map(l => [l.slice(0,l.indexOf('=')), l.slice(l.indexOf('=')+1)]));
}
const env = parseEnv(await readFile('.env', 'utf8').catch(() => ''));
const agent = JSON.parse(await readFile('data/agent-identity.json', 'utf8').catch(() => '{}'));
const job = JSON.parse(await readFile('data/erc8183-job.json', 'utf8').catch(() => '{}'));
const data = {
  wallet: env.ARC_WALLET_ADDRESS || agent.owner,
  activityContract: env.ARC_ACTIVITY_CONTRACT,
  agentId: env.ARC_AGENT_ID || agent.agentId,
  erc8183JobId: env.ARC_ERC8183_JOB_ID || job.jobId,
  erc8183Contract: env.ARC_ERC8183_CONTRACT || job.contract,
  dashboard: 'http://127.0.0.1:8890/',
  explorer: env.ARC_EXPLORER_URL || 'https://testnet.arcscan.app',
};
await mkdir('docs', { recursive: true });
await writeFile('README.md', buildReadmeMarkdown(data));
await writeFile('.env.example', buildEnvExample(data));
await writeFile('docs/architecture.html', buildArchitectureDiagramHtml(data));
console.log(JSON.stringify({ readme: 'README.md', envExample: '.env.example', architecture: 'docs/architecture.html', data }));
