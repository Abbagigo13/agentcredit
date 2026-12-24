import { parseAtomic } from "./money.js";

export function checkPaymentRequirements(requirements, expected) {
  if (!requirements || typeof requirements !== "object") {
    return { ok: false, reason: "requirements_missing" };
  }
  if (requirements.scheme !== expected.scheme) {
    return { ok: false, reason: `scheme_not_allowed: ${requirements.scheme}` };
  }
  if (requirements.network !== expected.network) {
    return { ok: false, reason: `network_not_allowed: ${requirements.network}` };
  }
  if (String(requirements.asset).toLowerCase() !== expected.asset.toLowerCase()) {
    return { ok: false, reason: `asset_not_allowed: ${requirements.asset}` };
  }
  if (String(requirements.payTo).toLowerCase() !== expected.payTo.toLowerCase()) {
    return { ok: false, reason: `payee_not_allowed: ${requirements.payTo}` };
  }

  let amount;
  try {
    amount = parseAtomic(requirements.amount);
  } catch {
    return { ok: false, reason: "amount_invalid" };
  }

  if (amount <= 0n) {
    return { ok: false, reason: "amount_not_positive" };
  }
  if (expected.amountAtomic !== undefined && amount !== expected.amountAtomic) {
    return { ok: false, reason: `amount_mismatch: ${amount} != ${expected.amountAtomic}` };
  }
  if (expected.maxAtomic !== undefined && amount > expected.maxAtomic) {
    return { ok: false, reason: `amount_exceeds_max: ${amount} > ${expected.maxAtomic}` };
  }

  return { ok: true, amountAtomic: amount };
}