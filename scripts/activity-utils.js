export function buildActivityNote(kind, detail) {
  const cleanKind = String(kind || 'activity').trim().replace(/\s+/g, '-').toLowerCase();
  const cleanDetail = String(detail || '').trim();
  return `${cleanKind}: ${cleanDetail}`;
}

export function buildExplorerLinks(explorer, wallet, contract, tx) {
  const base = String(explorer || 'https://testnet.arcscan.app').replace(/\/$/, '');
  return {
    wallet: wallet ? `${base}/address/${wallet}` : '',
    contract: contract ? `${base}/address/${contract}` : '',
    tx: tx ? `${base}/tx/${tx}` : '',
  };
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

export function renderDashboardHtml(data) {
  const links = buildExplorerLinks(data.explorer, data.wallet, data.contract, data.latestTx);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(data.label || 'Arc Builder Passport')}</title>
  <style>
    :root { color-scheme: dark; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #05070d; color: #f8fafc; }
    body { margin: 0; min-height: 100vh; background: radial-gradient(circle at top left, #1d4ed855, transparent 32rem), #05070d; }
    main { max-width: 940px; margin: 0 auto; padding: 56px 22px; }
    .hero { border: 1px solid #334155; background: #0f172acc; border-radius: 28px; padding: 34px; box-shadow: 0 24px 90px #0008; }
    h1 { margin: 0 0 12px; font-size: clamp(34px, 6vw, 68px); letter-spacing: -0.06em; }
    .subtitle { color: #93c5fd; font-size: 18px; margin-bottom: 28px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
    .card { background: #111827; border: 1px solid #263244; border-radius: 18px; padding: 18px; }
    .label { color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: .14em; margin-bottom: 8px; }
    .value { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; overflow-wrap: anywhere; font-size: 15px; }
    a { color: #67e8f9; text-decoration: none; }
    .pill { display: inline-flex; gap: 8px; align-items: center; border: 1px solid #14532d; color: #86efac; background: #052e16; border-radius: 999px; padding: 8px 12px; font-size: 13px; margin-bottom: 18px; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; }
    .actions a { border: 1px solid #2563eb; background: #1d4ed8; color: white; padding: 10px 14px; border-radius: 12px; }
  </style>
</head>
<body>
  <main>
    <section class="hero">
      <div class="pill">● Live on Arc Testnet</div>
      <h1>${esc(data.label || 'Arc Builder Passport')}</h1>
      <div class="subtitle">Onchain proof-of-activity wallet, contract, and Circle API heartbeat.</div>
      <div class="grid">
        <div class="card"><div class="label">Wallet</div><div class="value"><a href="${esc(links.wallet)}">${esc(data.wallet)}</a></div></div>
        <div class="card"><div class="label">Activity Contract</div><div class="value"><a href="${esc(links.contract)}">${esc(data.contract)}</a></div></div>
        <div class="card"><div class="label">Balance</div><div class="value">${esc(data.balance)} USDC gas</div></div>
        <div class="card"><div class="label">Wallet Tx Count</div><div class="value">${esc(data.txCount)}</div></div>
        <div class="card"><div class="label">Check-ins</div><div class="value">${esc(data.checkInCount)}</div></div>
        <div class="card"><div class="label">Latest Tx</div><div class="value"><a href="${esc(links.tx)}">${esc(data.latestTx || '-')}</a></div></div>
        <div class="card"><div class="label">ERC-8004 Agent ID</div><div class="value">${esc(data.agentId || '-')}</div></div>
        <div class="card"><div class="label">Validator</div><div class="value">${esc(data.validator || '-')}</div></div>
        <div class="card"><div class="label">Validation</div><div class="value">${esc(data.validationTag || '-')} ${data.validationResponse !== undefined ? `(${esc(data.validationResponse)})` : ''}</div></div>
        <div class="card"><div class="label">ERC-8183 Job</div><div class="value">${esc(data.erc8183JobId || '-')} — ${esc(data.erc8183Status || '-')}</div></div>
        <div class="card"><div class="label">ERC-8183 Budget</div><div class="value">${esc(data.erc8183BudgetUsdc || '-')} USDC</div></div>
        <div class="card"><div class="label">Deliverable Hash</div><div class="value">${esc(data.erc8183DeliverableHash || '-')}</div></div>
      </div>
      <div class="actions">
        <a href="${esc(links.wallet)}">Open Wallet</a>
        <a href="${esc(links.contract)}">Open Contract</a>
        ${data.latestTx ? `<a href="${esc(links.tx)}">Latest Activity Tx</a>` : ''}
      </div>
    </section>
  </main>
</body>
</html>`;
}
