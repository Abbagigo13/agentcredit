import { underwrite, LIMITS } from "./underwriting.js";
import { getCreditRecord } from "./records.js";
import { graphFetch } from "./serv-graph.js";

export async function underwriteForAgent(request, options = {}) {
  const agentId = request.agentId;
  const recordOptions = {};
  if (options.records !== undefined) recordOptions.records = options.records;
  if (options.file !== undefined) recordOptions.file = options.file;

  const record = await getCreditRecord(agentId, recordOptions);

  if (!record) {
    return {
      agentId,
      decision: "refuse",
      amount: 0,
      reasons: [`No server-side credit record found for agent ${agentId}.`],
      record: null,
    };
  }

  const graphId = options.graphId ?? process.env.SERV_GRAPH_ID;
  const modelOptions = graphId
    ? { ...options, fetchImpl: graphFetch(graphId, options.fetchImpl ?? globalThis.fetch) }
    : options;

  let result = await underwrite(
    {
      trustScore: record.trustScore,
      repaymentHistory: record.repaymentHistory,
      currentDebt: record.currentDebt + (options.extraDebt ?? 0),
      amount: request.amount,
      price: request.price,
      purchaseDescription: request.purchaseDescription,
    },
    modelOptions
  );

  // Mostly-late payers get the small starter amount at most.
  const { onTime, late } = record.repaymentHistory;
  if (late > onTime && result.amount > LIMITS.STARTER_CAP_USDC) {
    result = {
      decision: "reduce",
      amount: LIMITS.STARTER_CAP_USDC,
      reasons: [
        `More late than on-time repayments: capped at ${LIMITS.STARTER_CAP_USDC} testnet USDC.`,
        `The purchase passed SERV's checks, but this rule lowered the amount from ${result.amount}.`,
      ],
    };
  }

  return {
    agentId,
    ...result,
    record: { updatedAt: record.updatedAt, source: record.source },
  };
}