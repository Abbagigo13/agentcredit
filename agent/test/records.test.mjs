import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getCreditRecord, isValidCreditRecord } from "../src/records.js";

test("validates credit records strictly", () => {
  const valid = {
    trustScore: 79,
    repaymentHistory: { onTime: 6, late: 0, defaulted: 0 },
    currentDebt: 0,
  };

  assert.equal(isValidCreditRecord(valid), true);
  assert.equal(isValidCreditRecord({ ...valid, trustScore: 101 }), false);
  assert.equal(isValidCreditRecord({ ...valid, currentDebt: -1 }), false);
  assert.equal(
    isValidCreditRecord({
      ...valid,
      repaymentHistory: { onTime: 1.5, late: 0, defaulted: 0 },
    }),
    false
  );
  assert.equal(isValidCreditRecord(null), false);
});

test("reads a credit record from a server-side store file", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "agentcredit-records-"));
  const file = path.join(dir, "records.json");

  await fs.writeFile(
    file,
    JSON.stringify({
      "42": {
        trustScore: 72,
        repaymentHistory: { onTime: 4, late: 1, defaulted: 0 },
        currentDebt: 2,
        updatedAt: "2026-12-22T00:00:00.000Z",
        source: "test-record",
      },
    })
  );

  try {
    const record = await getCreditRecord(42, { file });

    assert.equal(record.trustScore, 72);
    assert.deepEqual(record.repaymentHistory, { onTime: 4, late: 1, defaulted: 0 });
    assert.equal(record.currentDebt, 2);
    assert.equal(record.source, "test-record");
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test("missing file or invalid record returns null", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "agentcredit-records-"));
  const missing = path.join(dir, "missing.json");

  try {
    assert.equal(await getCreditRecord(42, { file: missing }), null);
    assert.equal(
      await getCreditRecord(42, {
        records: {
          "42": {
            trustScore: 72,
            repaymentHistory: { onTime: -1, late: 0, defaulted: 0 },
            currentDebt: 0,
          },
        },
      }),
      null
    );
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test("loads the demo server-side record store", async () => {
  const record = await getCreditRecord(10);

  assert.ok(record);
  assert.equal(record.trustScore, 79);
  assert.equal(record.source, "demo-seed");
});
