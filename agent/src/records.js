import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

const DEFAULT_RECORDS_FILE = fileURLToPath(
  new URL("../data/credit-records.json", import.meta.url)
);

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function isNonNegativeInteger(value) {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

export function getRecordsFile() {
  return process.env.CREDIT_RECORDS_FILE || DEFAULT_RECORDS_FILE;
}

export function isValidCreditRecord(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    return false;
  }

  if (!isFiniteNumber(record.trustScore) || record.trustScore < 0 || record.trustScore > 100) {
    return false;
  }

  const history = record.repaymentHistory;
  if (!history || typeof history !== "object" || Array.isArray(history)) {
    return false;
  }

  if (
    !isNonNegativeInteger(history.onTime) ||
    !isNonNegativeInteger(history.late) ||
    !isNonNegativeInteger(history.defaulted)
  ) {
    return false;
  }

  if (!isFiniteNumber(record.currentDebt) || record.currentDebt < 0) {
    return false;
  }

  return true;
}

export async function loadCreditRecords(file = getRecordsFile()) {
  let raw;

  try {
    raw = await fs.readFile(file, "utf8");
  } catch (err) {
    if (err && err.code === "ENOENT") return {};
    throw err;
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {};
  }

  return parsed;
}

export async function getCreditRecord(agentId, options = {}) {
  const records =
    options.records ??
    (await loadCreditRecords(options.file ?? getRecordsFile()));

  const record = records[String(agentId)];
  if (!isValidCreditRecord(record)) return null;

  return {
    trustScore: record.trustScore,
    repaymentHistory: {
      onTime: record.repaymentHistory.onTime,
      late: record.repaymentHistory.late,
      defaulted: record.repaymentHistory.defaulted,
    },
    currentDebt: record.currentDebt,
    updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : null,
    source: typeof record.source === "string" ? record.source : "server-record",
  };
}
