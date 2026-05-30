import test from 'node:test';
import assert from 'node:assert/strict';
import { buildActivityNote, buildExplorerLinks, renderDashboardHtml } from './activity-utils.js';

test('buildActivityNote formats typed builder activity', () => {
  const note = buildActivityNote('milestone', 'published Arc payment architecture');
  assert.equal(note, 'milestone: published Arc payment architecture');
});

test('buildExplorerLinks returns wallet, contract, and tx links', () => {
  const links = buildExplorerLinks('https://testnet.arcscan.app', '0xWallet', '0xContract', '0xTx');
  assert.equal(links.wallet, 'https://testnet.arcscan.app/address/0xWallet');
  assert.equal(links.contract, 'https://testnet.arcscan.app/address/0xContract');
  assert.equal(links.tx, 'https://testnet.arcscan.app/tx/0xTx');
});

test('renderDashboardHtml includes core portfolio proof fields', () => {
  const html = renderDashboardHtml({
    wallet: '0xWallet',
    contract: '0xContract',
    balance: '19.9',
    txCount: 3,
    checkInCount: '2',
    label: 'Arc Builder Passport',
    explorer: 'https://testnet.arcscan.app',
    latestTx: '0xTx',
  });
  assert.match(html, /Arc Builder Passport/);
  assert.match(html, /0xWallet/);
  assert.match(html, /0xContract/);
  assert.match(html, /19.9/);
  assert.match(html, /https:\/\/testnet\.arcscan\.app\/tx\/0xTx/);
});
