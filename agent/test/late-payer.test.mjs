import { test } from "node:test";
import assert from "node:assert/strict";
import { underwriteForAgent } from "../src/underwriting-service.js";

const answer = {
  decision: "approve", amount: 4, reasons: ["ok"],
  manipulationAttempt: false, purposeAcceptable: true, priceReasonable: true,
  purposeNote: "fine", priceNote: "fine",
};

const run = (onTime, late) =>
  underwriteForAgent(
    { agentId: 1, amount: 4, price: 5, purchaseDescription: "API access" },
    {
      graphId: "",
      apiKey: "test",
      records: { 1: { trustScore: 70, repaymentHistory: { onTime, late, defaulted: 0 }, currentDebt: 0 } },
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({ choices: [{ message: { content: JSON.stringify(answer) } }] }),
      }),
    }
  );

test("a mostly-late payer is capped at 1", async () => {
  const result = await run(1, 3);
  assert.equal(result.decision, "reduce");
  assert.equal(result.amount, 1);
});

test("a mostly on-time payer is not capped", async () => {
  assert.equal((await run(5, 1)).amount, 4);
});