import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { JsonRpcProvider, formatUnits } from 'ethers';

const ROOT = new URL('./', import.meta.url);
const DATA_DIR = new URL('./data/', ROOT);
const ENV_PATH = new URL('./.env', ROOT);
const LOG_PATH = new URL('./data/activity.log', ROOT);
const STATE_PATH = new URL('./data/state.json', ROOT);

function loadDotEnv(text) {
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const idx = line.indexOf('=');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (!(key in process.env)) process.env[key] = value;
  }
}

if (existsSync(ENV_PATH)) {
  loadDotEnv(await readFile(ENV_PATH, 'utf8'));
}

const API_KEY = process.env.CIRCLE_API_KEY || '';
const BASE_URL = (process.env.CIRCLE_BASE_URL || 'https://api.circle.com').replace(/\/$/, '');
const BLOCKCHAIN = process.env.CIRCLE_BLOCKCHAIN || 'ARC-TESTNET';
const ARC_RPC_URL = process.env.ARC_RPC_URL || 'https://rpc.testnet.arc.network';
const ARC_CHAIN_ID = Number(process.env.ARC_CHAIN_ID || 5042002);
const ARC_WALLET_ADDRESS = process.env.ARC_WALLET_ADDRESS || '';
const INTERVAL_MS = Number(process.env.ACTIVITY_INTERVAL_MS || 30 * 60 * 1000);
const BOT_NAME = process.env.ACTIVITY_BOT_NAME || 'arc-activity-proof';
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID || '';

function redact(s = '') {
  if (!s) return '';
  if (s.length <= 12) return '[REDACTED]';
  return `${s.slice(0, 6)}…${s.slice(-4)}`;
}

async function logEvent(type, payload = {}) {
  await mkdir(DATA_DIR, { recursive: true });
  const event = { ts: new Date().toISOString(), bot: BOT_NAME, type, ...payload };
  await appendFile(LOG_PATH, JSON.stringify(event) + '\n');
  console.log(JSON.stringify(event));
}

async function requestJson(path, { method = 'GET', body, query } = {}) {
  const url = new URL(path, BASE_URL);
  if (query) for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  const headers = {
    'Accept': 'application/json',
    'User-Agent': `${BOT_NAME}/1.0`,
    'X-Request-Id': randomUUID(),
  };
  if (API_KEY) headers.Authorization = `Bearer ${API_KEY}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const started = Date.now();
  const res = await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = { raw: text.slice(0, 500) }; }
  return { ok: res.ok, status: res.status, ms: Date.now() - started, json, requestId: headers['X-Request-Id'] };
}

async function sendTelegram(message) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return;
  try {
    await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: TELEGRAM_CHAT_ID, text: message }),
    });
  } catch (err) {
    await logEvent('telegram_error', { error: err.message });
  }
}

async function getArcSnapshot() {
  if (!ARC_WALLET_ADDRESS) return null;
  try {
    const provider = new JsonRpcProvider(ARC_RPC_URL, ARC_CHAIN_ID);
    const [network, balance, txCount, blockNumber] = await Promise.all([
      provider.getNetwork(),
      provider.getBalance(ARC_WALLET_ADDRESS),
      provider.getTransactionCount(ARC_WALLET_ADDRESS),
      provider.getBlockNumber(),
    ]);
    return {
      ok: true,
      address: ARC_WALLET_ADDRESS,
      chainId: String(network.chainId),
      blockNumber,
      balanceUsdcGas: formatUnits(balance, 18),
      txCount,
    };
  } catch (err) {
    return { ok: false, address: ARC_WALLET_ADDRESS, error: err.message };
  }
}

async function loadState() {
  try { return JSON.parse(await readFile(STATE_PATH, 'utf8')); } catch { return {}; }
}

async function saveState(state) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(STATE_PATH, JSON.stringify(state, null, 2));
}

function summarizeList(json) {
  const data = json?.data;
  if (Array.isArray(data)) return { count: data.length, sample: data.slice(0, 3).map(x => ({ id: x.id, address: x.address, blockchain: x.blockchain, name: x.name, state: x.state })) };
  return { count: 0, sample: [] };
}

async function runOnce() {
  if (!API_KEY) {
    await logEvent('config_error', { error: 'CIRCLE_API_KEY missing in .env' });
    return false;
  }

  const state = await loadState();
  const ping = await requestJson('/ping');
  await logEvent('circle_ping', { baseUrl: BASE_URL, status: ping.status, ok: ping.ok, ms: ping.ms, response: ping.json });

  let walletsSummary = null;
  let balancesSummary = null;

  const wallets = await requestJson('/v1/w3s/wallets', { query: { pageSize: 10 } });
  walletsSummary = summarizeList(wallets.json);
  await logEvent('wallets_list', { status: wallets.status, ok: wallets.ok, ms: wallets.ms, ...walletsSummary });

  const balances = await requestJson('/v1/w3s/developer/wallets/balances', { query: { blockchain: BLOCKCHAIN, pageSize: 10 } });
  balancesSummary = summarizeList(balances.json);
  await logEvent('wallet_balances', { blockchain: BLOCKCHAIN, status: balances.status, ok: balances.ok, ms: balances.ms, ...balancesSummary });

  const arcSnapshot = await getArcSnapshot();
  if (arcSnapshot) await logEvent('arc_wallet_snapshot', arcSnapshot);

  state.lastRunAt = new Date().toISOString();
  state.lastPingOk = ping.ok;
  state.lastWalletsOk = wallets.ok;
  state.lastBalancesOk = balances.ok;
  state.lastArcOk = arcSnapshot?.ok ?? null;
  state.arcAddress = ARC_WALLET_ADDRESS || state.arcAddress;
  state.runs = Number(state.runs || 0) + 1;
  await saveState(state);

  const msg = `Arc/Circle activity proof #${state.runs}\nPing: ${ping.status} ${ping.ok ? 'OK' : 'FAIL'}\nWallets: ${wallets.status} count=${walletsSummary.count}\nBalances(${BLOCKCHAIN}): ${balances.status} count=${balancesSummary.count}\nArc wallet: ${ARC_WALLET_ADDRESS || '-'}\nArc txCount: ${arcSnapshot?.txCount ?? '-'} balance: ${arcSnapshot?.balanceUsdcGas ?? '-'}\nKey: ${redact(API_KEY)}\n${state.lastRunAt}`;
  await sendTelegram(msg);
  return ping.ok && (arcSnapshot ? arcSnapshot.ok : true);
}

if (process.argv.includes('--once')) {
  const ok = await runOnce();
  process.exit(ok ? 0 : 1);
}

await logEvent('bot_start', { baseUrl: BASE_URL, blockchain: BLOCKCHAIN, intervalMs: INTERVAL_MS, key: redact(API_KEY) });
await runOnce();
setInterval(() => runOnce().catch(err => logEvent('run_error', { error: err.message, stack: err.stack?.slice(0, 500) })), INTERVAL_MS);
