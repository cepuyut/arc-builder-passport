import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AGENTIC_COMMERCE_CONTRACT,
  ARC_USDC_CONTRACT,
  STATUS_NAMES,
  buildJobDescription,
  buildDeliverableHashSource,
  decodeJobTuple,
  buildJobSummary,
} from './job-utils.js';

test('constants match official Arc ERC-8183 quickstart', () => {
  assert.equal(AGENTIC_COMMERCE_CONTRACT, '0x0747EEf0706327138c69792bF28Cd525089e4583');
  assert.equal(ARC_USDC_CONTRACT, '0x3600000000000000000000000000000000000000');
  assert.equal(STATUS_NAMES[3], 'Completed');
});

test('buildJobDescription ties job to Arc Builder Passport agent', () => {
  const description = buildJobDescription({ agentId: '28590', task: 'Build dashboard' });
  assert.match(description, /ERC-8183/);
  assert.match(description, /ArcBuilderPassportAgent #28590/);
  assert.match(description, /Build dashboard/);
});

test('buildDeliverableHashSource is deterministic and includes artifact proof', () => {
  const source = buildDeliverableHashSource({ agentId: '28590', dashboard: 'http://127.0.0.1:8890/', activityContract: '0xabc' });
  assert.equal(source, 'arc_erc8183_job_agent_28590_dashboard_http://127.0.0.1:8890/_activity_0xabc');
});

test('decodeJobTuple maps tuple indexes to named fields', () => {
  const job = decodeJobTuple([1n, '0xClient', '0xProvider', '0xEval', 'desc', 5000000n, 123n, 3n, '0xHook']);
  assert.deepEqual(job, {
    id: '1', client: '0xClient', provider: '0xProvider', evaluator: '0xEval', description: 'desc',
    budgetRaw: '5000000', expiredAt: '123', status: 3, statusName: 'Completed', hook: '0xHook'
  });
});

test('buildJobSummary includes tx links and completion state', () => {
  const summary = buildJobSummary({ jobId: '7', statusName: 'Completed', budgetUsdc: '5.0', txs: { create: '0xabc' } });
  assert.equal(summary.jobId, '7');
  assert.equal(summary.statusName, 'Completed');
  assert.equal(summary.txs.create, '0xabc');
});
