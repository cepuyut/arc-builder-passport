export function buildAgentMetadata({ wallet, activityContract, dashboard }) {
  return {
    name: 'ArcBuilderPassportAgent',
    description: 'AI-assisted builder and payment architecture agent operating on Arc Testnet.',
    image: '',
    agent_type: 'builder_architect',
    capabilities: [
      'arc_payment_architecture',
      'circle_api_heartbeat',
      'onchain_activity_proof',
      'builder_milestone_logging',
      'agentic_economy_research',
    ],
    version: '1.0.0',
    ecosystem: 'Arc Network / Circle',
    links: {
      wallet,
      activity_contract: activityContract,
      dashboard,
    },
  };
}

export function buildReputationTag(label) {
  const clean = String(label || 'activity')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `arc_builder_${clean}`;
}

export function buildValidationRequest({ agentId, validator }) {
  return {
    uri: `local://arc-builder-passport/validation/${agentId}`,
    hashSource: `arc_builder_passport_validation_agent_${agentId}_validator_${validator}`,
  };
}
