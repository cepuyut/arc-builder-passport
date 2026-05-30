export const AGENTIC_COMMERCE_CONTRACT = '0x0747EEf0706327138c69792bF28Cd525089e4583';
export const ARC_USDC_CONTRACT = '0x3600000000000000000000000000000000000000';
export const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';
export const STATUS_NAMES = ['Open', 'Funded', 'Submitted', 'Completed', 'Rejected', 'Expired'];

export const agenticCommerceAbi = [
  'function createJob(address provider,address evaluator,uint256 expiredAt,string description,address hook) returns (uint256)',
  'function setBudget(uint256 jobId,uint256 amount,bytes optParams)',
  'function fund(uint256 jobId,bytes optParams)',
  'function submit(uint256 jobId,bytes32 deliverable,bytes optParams)',
  'function complete(uint256 jobId,bytes32 reason,bytes optParams)',
  'function getJob(uint256 jobId) view returns (tuple(uint256 id,address client,address provider,address evaluator,string description,uint256 budget,uint256 expiredAt,uint8 status,address hook))',
  'event JobCreated(uint256 indexed jobId,address indexed client,address indexed provider,address evaluator,uint256 expiredAt,address hook)',
];

export const erc20Abi = [
  'function approve(address spender,uint256 amount) returns (bool)',
  'function balanceOf(address account) view returns (uint256)',
  'function allowance(address owner,address spender) view returns (uint256)',
  'function transfer(address to,uint256 amount) returns (bool)',
];

export function buildJobDescription({ agentId, task }) {
  return `ERC-8183 Arc Testnet job for ArcBuilderPassportAgent #${agentId}: ${String(task || 'builder deliverable').trim()}`;
}

export function buildDeliverableHashSource({ agentId, dashboard, activityContract }) {
  return `arc_erc8183_job_agent_${agentId}_dashboard_${dashboard}_activity_${activityContract}`;
}

export function decodeJobTuple(tuple) {
  const status = Number(tuple.status ?? tuple[7]);
  return {
    id: String(tuple.id ?? tuple[0]),
    client: String(tuple.client ?? tuple[1]),
    provider: String(tuple.provider ?? tuple[2]),
    evaluator: String(tuple.evaluator ?? tuple[3]),
    description: String(tuple.description ?? tuple[4]),
    budgetRaw: String(tuple.budget ?? tuple[5]),
    expiredAt: String(tuple.expiredAt ?? tuple[6]),
    status,
    statusName: STATUS_NAMES[status] || `Unknown(${status})`,
    hook: String(tuple.hook ?? tuple[8]),
  };
}

export function buildJobSummary({ jobId, statusName, budgetUsdc, txs, deliverableHash, reasonHash, contract = AGENTIC_COMMERCE_CONTRACT }) {
  return {
    contract,
    jobId: String(jobId),
    statusName,
    budgetUsdc,
    deliverableHash,
    reasonHash,
    txs: txs || {},
  };
}
