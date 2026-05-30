# Arc Builder Passport

Arc Builder Passport is a lightweight proof-of-activity portfolio for Arc Network and Circle builders. It combines a self-custody Arc Testnet wallet, Circle API heartbeat, an activity contract, ERC-8004 agent identity, and an ERC-8183 job settlement demo.

## Live proof

- Wallet: [0x3847186F8ff9c6938CeD35ff8693e67675857303](https://testnet.arcscan.app/address/0x3847186F8ff9c6938CeD35ff8693e67675857303)
- Activity contract: [0x1046D2068d2630F7564fe4b4F98C843244A40eE9](https://testnet.arcscan.app/address/0x1046D2068d2630F7564fe4b4F98C843244A40eE9)
- ERC-8004 Agent ID: 28590
- ERC-8183 Job ID: 69884
- ERC-8183 reference contract: [0x0747EEf0706327138c69792bF28Cd525089e4583](https://testnet.arcscan.app/address/0x0747EEf0706327138c69792bF28Cd525089e4583)
- Local dashboard: http://127.0.0.1:8890/

## What this demonstrates

- **Circle API heartbeat**: read-only API health checks and wallet endpoint monitoring.
- **Arc Testnet wallet activity**: balance snapshots, tx count, and explorer links.
- **Activity contract**: onchain milestone check-ins with human-readable notes.
- **ERC-8004 Agent Identity**: registered ArcBuilderPassportAgent with reputation and validation.
- **ERC-8183 Job Settlement**: job created, budget set, USDC approved, escrow funded, deliverable submitted, and job completed.
- **Builder dashboard**: static HTML view of wallet, contract, agent, and job proof.

## Architecture

Open `docs/architecture.html` in a browser for the visual architecture diagram.

## Scripts

```bash
npm test
npm run once
npm run dashboard
npm run agent
npm run erc8183
node scripts/checkin.js "milestone: your update"
```

## Safety model

This repo is designed for testnet proof-of-work only. It does not need real funds and should not contain private keys or Circle credentials. Use `.env.example` as a template and keep real `.env` files local.

## Project files

- `bot.js` — Circle + Arc heartbeat bot.
- `contracts/ArcActivityProof.sol` — check-in contract.
- `scripts/register-agent.js` — ERC-8004 identity/reputation/validation flow.
- `scripts/run-erc8183-job.js` — ERC-8183 job lifecycle flow.
- `scripts/generate-dashboard.js` — static dashboard generator.
- `public/` — generated dashboard and metadata.
- `data/` — local proof logs and public summaries.

## Verification

```bash
npm test
node --check bot.js
node --check scripts/run-erc8183-job.js
node --check scripts/generate-dashboard.js
```
