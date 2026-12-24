import { randomUUID } from "node:crypto";
import { KITE, SCHEME, MAX_PURCHASE_DESCRIPTION_CHARS, assertMerchantUrlAllowed } from "./kite-x402.js";
import { checkPaymentRequirements } from "./payer-policy.js";
import { atomicToHuman } from "./money.js";
import { underwriteForAgent } from "./underwriting-service.js";

export function createPayService({ ledger, payer, payTo, maxAtomic, fetchImpl = globalThis.fetch, underwriteImpl = underwriteForAgent }) {
  const refused = (reason, extra = {}) => ({ status: "refused", reason, ...extra });

  return {
    async purchase({ agentId, purchaseDescription, merchantUrl, idempotencyKey }) {
      if (!Number.isInteger(agentId) || agentId < 0) return refused("invalid_agent_id");
      if (typeof purchaseDescription !== "string" || !purchaseDescription.trim()) return refused("description_missing");
      if (purchaseDescription.length > MAX_PURCHASE_DESCRIPTION_CHARS) return refused("description_too_long");
      if (typeof idempotencyKey !== "string" || !idempotencyKey.trim()) return refused("idempotency_key_missing");

      let url;
      try {
        url = assertMerchantUrlAllowed(merchantUrl);
      } catch (err) {
        return refused(err.message);
      }

      // Ask the merchant for its price. Nothing is signed here.
      let paymentRequired;
      try {
        const probe = await fetchImpl(url.href, { redirect: "error", signal: AbortSignal.timeout(15_000) });
        if (probe.status !== 402) return refused(`merchant_did_not_ask_payment: ${probe.status}`);
        const header = probe.headers.get("payment-required");
        paymentRequired = JSON.parse(Buffer.from(header, "base64").toString("utf8"));
      } catch {
        return refused("payment_request_unreadable");
      }

      if (paymentRequired?.x402Version !== 2 || paymentRequired.accepts?.length !== 1) {
        return refused("payment_request_not_supported");
      }

      const verdict = checkPaymentRequirements(paymentRequired.accepts[0], {
        scheme: SCHEME,
        network: KITE.NETWORK,
        asset: KITE.TOKEN,
        payTo,
        maxAtomic,
      });
      if (!verdict.ok) return refused(verdict.reason);

      const amountAtomic = verdict.amountAtomic;
      const price = atomicToHuman(amountAtomic);

      // One purchase at a time per agent, so two requests can't both use the same cap.
      return ledger.withAgentLock(agentId, async () => {
        const extraDebt = atomicToHuman(await ledger.outstandingFor(agentId));
        const decision = await underwriteImpl(
          { agentId, amount: price, price, purchaseDescription },
          { extraDebt }
        );

        // No partial payments: the approval must cover the full price.
        if (decision.decision !== "approve" || decision.amount !== price) {
          return refused("not_approved", { decision });
        }

        const paymentId = randomUUID();
        try {
          await ledger.reserve({ paymentId, idempotencyKey, agentId, amountAtomic, resourceUrl: url.href });
        } catch (err) {
          return refused(err.message);
        }

        let result;
        try {
          result = await payer.pay({ url: url.href, paymentRequired, amountAtomic });
        } catch (err) {
          result = { status: "unknown", reason: `payer_error: ${err?.message ?? "unknown"}` };
        }

        if (result.status === "settled") await ledger.markSettled(paymentId, result);
        else if (result.status === "failed") await ledger.markFailed(paymentId, result.reason);
        else await ledger.markUnknown(paymentId, result.reason);

        return {
          paymentId,
          status: result.status,
          reason: result.reason,
          transaction: result.transaction,
          delivered: result.delivered,
          amount: price,
          decision,
        };
      });
    },
  };
}