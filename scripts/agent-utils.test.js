import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAgentMetadata, buildReputationTag, buildValidationRequest } from './agent-utils.js';

test('buildAgentMetadata creates Arc builder agent metadata', () => {
  const meta = buildAgentMetadata({
    wallet: '0xWallet',
    activityContract: '0xContract',
    dashboard: 'http://localhost:8890/',
  });
  assert.equal(meta.name, 'ArcBuilderPassportAgent');
  assert.equal(meta.agent_type, 'builder_architect');
  assert.ok(meta.capabilities.includes('arc_payment_architecture'));
  assert.equal(meta.links.wallet, '0xWallet');
});

test('buildReputationTag normalizes milestone into ecosystem-oriented tag', () => {
  assert.equal(buildReputationTag('Dashboard Shipped'), 'arc_builder_dashboard_shipped');
});

test('buildValidationRequest returns stable request uri and hash source', () => {
  const req = buildValidationRequest({ agentId: '123', validator: '0xValidator' });
  assert.equal(req.uri, 'local://arc-builder-passport/validation/123');
  assert.equal(req.hashSource, 'arc_builder_passport_validation_agent_123_validator_0xValidator');
});
