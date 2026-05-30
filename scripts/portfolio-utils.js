export function redactSensitive(text) {
  return String(text || '')
    .replace(/(ARC_PRIVATE_KEY=)(0x)?[A-Fa-f0-9]{64}/g, '$1[REDACTED]')
    .replace(/(ARC_PROVIDER_PRIVATE_KEY=)(0x)?[A-Fa-f0-9]{64}/g, '$1[REDACTED]')
    .replace(/(ARC_VALIDATOR_PRIVATE_KEY=)(0x)?[A-Fa-f0-9]{64}/g, '$1[REDACTED]')
    .replace(/(CIRCLE_API_KEY=)[^\n\r]+/g, '$1[REDACTED]')
    .replace(/(CIRCLE_ENTITY_SECRET=)[^\n\r]+/g, '$1[REDACTED]');
}

export function buildEnvExample(data = {}) {
  return [
    '# Copy to .env and fill with your own testnet-only values. Never commit real secrets.',
    'CIRCLE_API_KEY=[REDACTED]',
    'CIRCLE_ENTITY_SECRET=[REDACTED]',
    'ARC_PRIVATE_KEY=[REDACTED]',
    'ARC_PROVIDER_PRIVATE_KEY=[REDACTED]',
    'ARC_VALIDATOR_PRIVATE_KEY=[REDACTED]',
    'ARC_RPC_URL=https://rpc.testnet.arc.network',
    'ARC_CHAIN_ID=5042002',
    'ARC_EXPLORER_URL=https://testnet.arcscan.app',
    `ARC_WALLET_ADDRESS=${data.wallet || '0x...'}`,
    `ARC_ACTIVITY_CONTRACT=${data.activityContract || '0x...'}`,
    `ARC_AGENT_ID=${data.agentId || ''}`,
    `ARC_ERC8183_JOB_ID=${data.erc8183JobId || ''}`,
    '',
  ].join('\n');
}

export function buildReadmeMarkdown(data = {}) {
  const explorer = (data.explorer || 'https://testnet.arcscan.app').replace(/\/$/, '');
  const wallet = data.wallet || '0x3847186F8ff9c6938CeD35ff8693e67675857303';
  const activity = data.activityContract || '0x1046D2068d2630F7564fe4b4F98C843244A40eE9';
  const erc8183 = data.erc8183Contract || '0x0747EEf0706327138c69792bF28Cd525089e4583';
  return [
    '# Arc Builder Passport',
    '',
    'Arc Builder Passport is a lightweight proof-of-activity portfolio for Arc Network and Circle builders. It combines a self-custody Arc Testnet wallet, Circle API heartbeat, an activity contract, ERC-8004 agent identity, and an ERC-8183 job settlement demo.',
    '',
    '## Live proof',
    '',
    `- Wallet: [${wallet}](${explorer}/address/${wallet})`,
    `- Activity contract: [${activity}](${explorer}/address/${activity})`,
    `- ERC-8004 Agent ID: ${data.agentId || '28590'}`,
    `- ERC-8183 Job ID: ${data.erc8183JobId || '69884'}`,
    `- ERC-8183 reference contract: [${erc8183}](${explorer}/address/${erc8183})`,
    `- Local dashboard: ${data.dashboard || 'http://127.0.0.1:8890/'}`,
    '',
    '## What this demonstrates',
    '',
    '- **Circle API heartbeat**: read-only API health checks and wallet endpoint monitoring.',
    '- **Arc Testnet wallet activity**: balance snapshots, tx count, and explorer links.',
    '- **Activity contract**: onchain milestone check-ins with human-readable notes.',
    '- **ERC-8004 Agent Identity**: registered ArcBuilderPassportAgent with reputation and validation.',
    '- **ERC-8183 Job Settlement**: job created, budget set, USDC approved, escrow funded, deliverable submitted, and job completed.',
    '- **Builder dashboard**: static HTML view of wallet, contract, agent, and job proof.',
    '',
    '## Architecture',
    '',
    'Open `docs/architecture.html` in a browser for the visual architecture diagram.',
    '',
    '## Scripts',
    '',
    '```bash',
    'npm test',
    'npm run once',
    'npm run dashboard',
    'npm run agent',
    'npm run erc8183',
    'node scripts/checkin.js "milestone: your update"',
    '```',
    '',
    '## Safety model',
    '',
    'This repo is designed for testnet proof-of-work only. It does not need real funds and should not contain private keys or Circle credentials. Use `.env.example` as a template and keep real `.env` files local.',
    '',
    '## Project files',
    '',
    '- `bot.js` — Circle + Arc heartbeat bot.',
    '- `contracts/ArcActivityProof.sol` — check-in contract.',
    '- `scripts/register-agent.js` — ERC-8004 identity/reputation/validation flow.',
    '- `scripts/run-erc8183-job.js` — ERC-8183 job lifecycle flow.',
    '- `scripts/generate-dashboard.js` — static dashboard generator.',
    '- `public/` — generated dashboard and metadata.',
    '- `data/` — local proof logs and public summaries.',
    '',
    '## Verification',
    '',
    '```bash',
    'npm test',
    'node --check bot.js',
    'node --check scripts/run-erc8183-job.js',
    'node --check scripts/generate-dashboard.js',
    '```',
    '',
  ].join('\n');
}

export function buildArchitectureDiagramHtml(data = {}) {
  const wallet = data.wallet || 'Arc Wallet';
  const activity = data.activityContract || 'Activity Contract';
  const job = data.erc8183JobId || '69884';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Arc Builder Passport Architecture</title><style>
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&display=swap');
:root{color-scheme:dark;font-family:'JetBrains Mono',monospace;background:#020617;color:#e2e8f0}body{margin:0;background:#020617}.wrap{max-width:1180px;margin:0 auto;padding:36px 20px}.head{display:flex;align-items:center;gap:12px;margin-bottom:20px}.dot{width:12px;height:12px;border-radius:50%;background:#22d3ee;box-shadow:0 0 24px #22d3ee}h1{font-size:32px;margin:0}.sub{color:#94a3b8;margin:8px 0 24px}.panel{border:1px solid #1e293b;border-radius:18px;background:#0f172a;padding:18px;box-shadow:0 20px 80px #0008}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin-top:16px}.card{border:1px solid #334155;border-radius:14px;padding:14px;background:#0f172a}.card h3{margin:0 0 8px;color:#67e8f9}.card p{margin:0;color:#cbd5e1;font-size:13px;line-height:1.55}</style></head><body><div class="wrap"><div class="head"><div class="dot"></div><h1>Arc Builder Passport Architecture</h1></div><p class="sub">Circle API heartbeat + Arc Testnet wallet + ERC-8004 identity + ERC-8183 job settlement.</p><div class="panel"><svg viewBox="0 0 1080 640" width="100%" role="img" aria-label="Architecture diagram"><defs><pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" stroke-width="0.5"/></pattern><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#67e8f9"/></marker></defs><rect width="1080" height="640" fill="url(#grid)"/><g stroke="#67e8f9" stroke-width="2" marker-end="url(#arrow)" fill="none"><path d="M190 150 H405"/><path d="M540 150 H770"/><path d="M190 330 H405"/><path d="M540 330 H770"/><path d="M520 210 V285"/><path d="M520 390 V460"/></g>${box(40,110,150,80,'#22d3ee','Circle API','ping + W3S read-only')}${box(405,110,135,80,'#34d399','Bot Runtime','PM2 heartbeat')}${box(770,100,210,100,'#a78bfa','Arc Wallet',wallet)}${box(40,290,150,80,'#fbbf24','Dashboard','static HTML + metadata')}${box(405,290,135,80,'#34d399','Scripts','agent + job flows')}${box(770,270,230,120,'#fb923c','ERC-8183','Job #${job} Completed')}${box(380,460,280,100,'#fb7185','ERC-8004 Agent','Identity + reputation + validation')}${box(760,470,230,90,'#a78bfa','Activity Contract',activity)}<text x="40" y="610" fill="#94a3b8" font-size="12">All secrets remain local in .env; public repo contains sanitized proofs only.</text></svg></div><div class="cards"><div class="card"><h3>Builder proof</h3><p>Onchain check-ins, agent identity, reputation, validation, and job settlement create a verifiable portfolio.</p></div><div class="card"><h3>Arc alignment</h3><p>Uses Arc Testnet, USDC gas, ERC-8004, ERC-8183, and Circle API primitives.</p></div><div class="card"><h3>Safe operation</h3><p>Read-only heartbeat plus explicit testnet transactions. No real funds, no committed secrets.</p></div></div></div></body></html>`;
}

function box(x, y, w, h, color, title, sub) {
  return `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#0f172a"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${color}22" stroke="${color}" stroke-width="1.5"/><text x="${x + 14}" y="${y + 30}" fill="#f8fafc" font-size="14" font-weight="700">${escapeXml(title)}</text><text x="${x + 14}" y="${y + 55}" fill="#cbd5e1" font-size="10">${escapeXml(String(sub).slice(0, 34))}</text></g>`;
}
function escapeXml(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
