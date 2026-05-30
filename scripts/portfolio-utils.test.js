import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReadmeMarkdown, buildEnvExample, buildArchitectureDiagramHtml, redactSensitive } from './portfolio-utils.js';

const sample = {
  wallet: '0x3847186F8ff9c6938CeD35ff8693e67675857303',
  activityContract: '0x1046D2068d2630F7564fe4b4F98C843244A40eE9',
  agentId: '28590',
  erc8183JobId: '69884',
  erc8183Contract: '0x0747EEf0706327138c69792bF28Cd525089e4583',
  dashboard: 'http://127.0.0.1:8890/',
  explorer: 'https://testnet.arcscan.app',
};

test('buildReadmeMarkdown documents Arc Builder Passport portfolio proof', () => {
  const md = buildReadmeMarkdown(sample);
  assert.match(md, /Arc Builder Passport/);
  assert.match(md, /ERC-8004 Agent Identity/);
  assert.match(md, /ERC-8183 Job Settlement/);
  assert.match(md, /69884/);
  assert.doesNotMatch(md, /PRIVATE_KEY|CIRCLE_API_KEY|SECRET=/);
});

test('buildEnvExample contains placeholders only', () => {
  const env = buildEnvExample(sample);
  assert.match(env, /CIRCLE_API_KEY=\[REDACTED\]/);
  assert.match(env, /ARC_PRIVATE_KEY=\[REDACTED\]/);
  assert.match(env, /ARC_WALLET_ADDRESS=0x384/);
});

test('redactSensitive removes common private values', () => {
  const redacted = redactSensitive('ARC_PRIVATE_KEY=0x' + 'a'.repeat(64) + '\nCIRCLE_API_KEY=TESTSECRET');
  assert.doesNotMatch(redacted, /a{20}/);
  assert.doesNotMatch(redacted, /TESTSECRET/);
  assert.match(redacted, /\[REDACTED\]/);
});

test('buildArchitectureDiagramHtml is self-contained and includes core components', () => {
  const html = buildArchitectureDiagramHtml(sample);
  assert.match(html, /<!doctype html>/i);
  assert.match(html, /Arc Builder Passport Architecture/);
  assert.match(html, /ERC-8004/);
  assert.match(html, /ERC-8183/);
  assert.match(html, /Circle API/);
  assert.doesNotMatch(html, /<script/i);
});
