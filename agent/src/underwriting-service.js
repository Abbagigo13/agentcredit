import { underwrite } from "./underwriting.js";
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

  const result = await underwrite(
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

  return {
    agentId,
    ...result,
    record: { updatedAt: record.updatedAt, source: record.source },
  };
}