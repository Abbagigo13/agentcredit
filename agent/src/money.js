import { formatUnits, parseUnits } from "viem";

export const DECIMALS = 18;

const AMOUNT_PATTERN = /^\d+(\.\d{1,18})?$/;
const ATOMIC_PATTERN = /^\d+$/;

export class MoneyError extends Error {
  constructor(message) {
    super(message);
    this.name = "MoneyError";
  }
}

// For human amounts such as "0.25" pieUSD.
export function parseAmount(value) {
  if (typeof value === "bigint") {
    if (value < 0n) throw new MoneyError("Amount must not be negative.");
    return value;
  }
  if (typeof value !== "string") throw new MoneyError("Amount must be a string.");

  const trimmed = value.trim();
  if (!AMOUNT_PATTERN.test(trimmed)) {
    throw new MoneyError("Amount must be a non-negative decimal with at most 18 fractional digits.");
  }
  return parseUnits(trimmed, DECIMALS);
}

// For amounts already in the token's smallest units, as in x402 messages.
export function parseAtomic(value) {
  if (typeof value === "bigint") {
    if (value < 0n) throw new MoneyError("Amount must not be negative.");
    return value;
  }
  if (typeof value !== "string" || !ATOMIC_PATTERN.test(value)) {
    throw new MoneyError("Atomic amount must be a string of digits.");
  }
  return BigInt(value);
}

export function formatAmount(atomic) {
  if (typeof atomic !== "bigint" || atomic < 0n) {
    throw new MoneyError("Amount must be a non-negative bigint.");
  }
  return formatUnits(atomic, DECIMALS);
}

export function atomicToHuman(atomic) {
  const exact = formatAmount(atomic);
  const value = Number(exact);
  if (!Number.isFinite(value) || String(value) !== exact) {
    throw new MoneyError("Amount is not exactly representable.");
  }
  return value;
}

export function humanToAtomic(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new MoneyError("Amount must be a finite non-negative number.");
  }
  const exact = String(value);
  const atomic = parseAmount(exact);
  if (formatAmount(atomic) !== exact) {
    throw new MoneyError("Amount is not exactly representable.");
  }
  return atomic;
}

export function capsAtomic(limits) {
  return Object.freeze({
    PER_LOAN: parseAmount(String(limits.PER_LOAN_CAP_USDC)),
    TOTAL: parseAmount(String(limits.TOTAL_OUTSTANDING_CAP_USDC)),
    STARTER: parseAmount(String(limits.STARTER_CAP_USDC)),
  });
}

export function sumAtomic(values) {
  return values.reduce((total, value) => total + BigInt(value), 0n);
}

export function minAtomic(values) {
  if (!Array.isArray(values) || values.length === 0) {
    throw new MoneyError("minAtomic requires at least one value.");
  }
  return values.reduce((low, value) => (BigInt(value) < low ? BigInt(value) : low), BigInt(values[0]));
}