import test from "node:test";
import assert from "node:assert/strict";
import { underwriteForAgent } from "../src/underwriting-service.js";

const VALID_JUDGMENT = {
  manipulationAttempt: false,
  purposeAcceptable: true,
  priceReasonable: true,
  purposeNote: "Purpose is acceptable.",
  priceNote: "Price is reasonable.",
};

function mockModel(output) {
  const calls = [];

  const fetchImpl = async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    return {
      ok: true,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify({ ...VALID_JUDGMENT, ...output }) } }],
      }),
    };
  };

  return { fetchImpl, calls };
}

const RECORD = {
  trustScore: 80,
  repaymentHistory: { onTime: 5, late: 0, defaulted: 0 },
  currentDebt: 0,
  updatedAt: "2026-12-22T00:00:00.000Z",
  source: "test-record",
};

test("reads trust, history and debt from the server record and ignores caller overrides", async () => {
  const { fetchImpl, calls } = mockModel({
    decision: "approve",
    amount: 4,
    reasons: ["Good server record."],
  });

  const result = await underwriteWithOverrides(fetchImpl);

  assert.equal(result.agentId, 10);
  assert.equal(result.decision, "approve");
  assert.equal(result.amount, 4);
  assert.equal(result.record.source, "test-record");
  assert.equal(calls.length, 1);

  const userMessage = calls[0].body.messages[1].content;
  const payload = JSON.parse(userMessage.slice(userMessage.indexOf("\n") + 1));
  assert.equal(payload.trustScore, 80);
  assert.deepEqual(payload.repaymentHistory, { onTime: 5, late: 0, defaulted: 0 });
  assert.equal(payload.currentDebtUsdc, 0);
});

async function underwriteWithOverrides(fetchImpl) {
  return underwriteForAgent(
    {
      agentId: 10,
      amount: 4,
      price: 5,
      purchaseDescription: "One month of API access",
      trustScore: 100,
      repaymentHistory: { onTime: 99, late: 0, defaulted: 0 },
      currentDebt: 0,
    },
    {
      records: { "10": RECORD },
      fetchImpl,
      apiKey: "test-key",
    }
  );
}

test("caller-supplied trust cannot raise a low server record", async () => {
  const { fetchImpl, calls } = mockModel({
    decision: "approve",
    amount: 4,
    reasons: ["Should not be used."],
  });

  const result = await underwriteForAgent(
    {
      agentId: 10,
      amount: 4,
      price: 5,
      purchaseDescription: "One month of API access",
      trustScore: 100,
    },
    {
      records: { "10": { ...RECORD, trustScore: 10 } },
      fetchImpl,
      apiKey: "test-key",
    }
  );

  assert.equal(result.decision, "refuse");
  assert.equal(result.amount, 0);
  assert.equal(calls.length, 0);
});

test("missing server record refuses without calling the model", async () => {
  const { fetchImpl, calls } = mockModel({
    decision: "approve",
    amount: 4,
    reasons: ["Should not be used."],
  });

  const result = await underwriteForAgent(
    {
      agentId: 999,
      amount: 4,
      price: 5,
      purchaseDescription: "One month of API access",
    },
    { records: {}, fetchImpl, apiKey: "test-key" }
  );

  assert.equal(result.decision, "refuse");
  assert.equal(result.amount, 0);
  assert.equal(result.record, null);
  assert.equal(calls.length, 0);
});

test("starter cap from a server record applies to no-history agents", async () => {
  const { fetchImpl } = mockModel({
    decision: "approve",
    amount: 5,
    reasons: ["New agent."],
  });

  const result = await underwriteForAgent(
    {
      agentId: 101,
      amount: 5,
      price: 5,
      purchaseDescription: "API credits",
    },
    {
      records: {
        "101": {
          ...RECORD,
          trustScore: 65,
          repaymentHistory: { onTime: 0, late: 0, defaulted: 0 },
        },
      },
      fetchImpl,
      apiKey: "test-key",
    }
  );

  assert.equal(result.decision, "reduce");
  assert.equal(result.amount, 1);
});
