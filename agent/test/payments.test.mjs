import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { parseAmount, parseAtomic, formatAmount } from "../src/money.js";
import { KITE } from "../src/kite-x402.js";
import { PaymentLedger } from "../src/payment-ledger.js";
import { createPayService } from "../src/pay-service.js";

const payTo = "0x" + "1".repeat(40);
const price = "250000000000000000"; // 0.25 pieUSD

async function setup({ payResult, decide, merchantPayTo = payTo } = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "pay-"));
  const ledger = new PaymentLedger({ file: path.join(dir, "payments.json") });
  const seen = { pays: 0, debts: [] };

  const header = Buffer.from(JSON.stringify({
    x402Version: 2,
    accepts: [{ scheme: "exact", network: KITE.NETWORK, asset: KITE.TOKEN, payTo: merchantPayTo, amount: price }],
  })).toString("base64");

  const service = createPayService({
    ledger,
    payTo,
    maxAtomic: parseAmount("5"),
    fetchImpl: async () => ({ status: 402, headers: new Headers({ "payment-required": header }) }),
    payer: {
      pay: async () => {
        seen.pays += 1;
        return payResult ?? { status: "settled", transaction: "0xabc", settledAtomic: BigInt(price) };
      },
    },
    underwriteImpl: async ({ amount }, { extraDebt }) => {
      seen.debts.push(extraDebt);
      return decide?.(amount) ?? { decision: "approve", amount };
    },
  });

  const buy = (idempotencyKey) =>
    service.purchase({
      agentId: 10,
      purchaseDescription: "Weather API call",
      merchantUrl: "http://127.0.0.1:4021/item/1",
      idempotencyKey,
    });

  return { ledger, seen, buy };
}

test("amounts keep whole numbers and atomic units", () => {
  assert.equal(formatAmount(parseAmount("10")), "10");
  assert.equal(formatAmount(0n), "0");
  assert.equal(parseAtomic(price), 250000000000000000n);
  assert.throws(() => parseAtomic("0.25"));
});

test("a settled payment counts as debt on the next request", async () => {
  const { seen, buy } = await setup();
  assert.equal((await buy("a")).status, "settled");
  await buy("b");
  assert.deepEqual(seen.debts, [0, 0.25]);
});

test("an unknown payment still counts as debt", async () => {
  const { ledger, buy } = await setup({ payResult: { status: "unknown", reason: "timeout" } });
  assert.equal((await buy("a")).status, "unknown");
  assert.equal(await ledger.outstandingFor(10), BigInt(price));
});

test("a failure before sending releases the reservation", async () => {
  const { ledger, buy } = await setup({ payResult: { status: "failed", reason: "not signed" } });
  await buy("a");
  assert.equal(await ledger.outstandingFor(10), 0n);
});

test("a refusal never reaches the payer", async () => {
  const { ledger, seen, buy } = await setup({ decide: () => ({ decision: "refuse", amount: 0 }) });
  assert.equal((await buy("a")).status, "refused");
  assert.equal(seen.pays, 0);
  assert.equal(await ledger.outstandingFor(10), 0n);
});

test("a partial approval is not paid", async () => {
  const { seen, buy } = await setup({ decide: () => ({ decision: "reduce", amount: 0.1 }) });
  assert.equal((await buy("a")).status, "refused");
  assert.equal(seen.pays, 0);
});

test("a wrong payee is refused before underwriting", async () => {
  const { seen, buy } = await setup({ merchantPayTo: "0x" + "2".repeat(40) });
  assert.equal((await buy("a")).status, "refused");
  assert.equal(seen.debts.length, 0);
  assert.equal(seen.pays, 0);
});

test("the same idempotency key cannot pay twice", async () => {
  const { seen, buy } = await setup();
  await Promise.all([buy("same"), buy("same")]);
  assert.equal(seen.pays, 1);
});