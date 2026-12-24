import { x402Client, x402HTTPClient } from "@x402/core/client";
import { ExactEvmScheme } from "@x402/evm/exact/client";
import { privateKeyToAccount } from "viem/accounts";
import { KITE, SCHEME } from "./kite-x402.js";
import { checkPaymentRequirements } from "./payer-policy.js";
import { parseAtomic } from "./money.js";

export function createPayer({ privateKey, payTo, maxAtomic, fetchImpl = globalThis.fetch }) {
  if (typeof privateKey !== "string" || privateKey.trim().length === 0) {
    throw new Error("PAYER_PRIVATE_KEY is missing in agent/.env");
  }

  const expected = {
    scheme: SCHEME,
    network: KITE.NETWORK,
    asset: KITE.TOKEN,
    payTo,
    maxAtomic: parseAtomic(maxAtomic),
  };

  const signer = privateKeyToAccount(privateKey.trim());
  const client = x402Client.fromConfig({
    schemes: [{ network: KITE.NETWORK, client: new ExactEvmScheme(signer) }],
    spendControls: {
      allowedAssets: [
        {
          network: KITE.NETWORK,
          asset: KITE.TOKEN,
          maxAmountPerPayment: expected.maxAtomic.toString(),
        },
      ],
    },
  });

  client.onBeforePaymentCreation(async ({ selectedRequirements }) => {
    const verdict = checkPaymentRequirements(selectedRequirements, expected);
    if (verdict.ok) return undefined;
    return { abort: true, reason: verdict.reason };
  });

  const httpClient = new x402HTTPClient(client);

  return {
    address: signer.address,

    async pay({ url, paymentRequired, amountAtomic }) {
      const reserved = parseAtomic(amountAtomic);

      // Nothing has been sent yet, so a failure here is safe to release.
      let paymentHeaders;
      try {
        const payload = await httpClient.createPaymentPayload(paymentRequired);
        if (parseAtomic(payload.accepted.amount) !== reserved) {
          return { status: "failed", reason: "amount_differs_from_reserved" };
        }
        paymentHeaders = httpClient.encodePaymentSignatureHeader(payload);
      } catch (err) {
        return { status: "failed", reason: `payload_not_created: ${err?.message ?? "unknown"}` };
      }

      // From here the signature may be used, so any doubt means "unknown".
      let response;
      try {
        response = await fetchImpl(url, {
          method: "GET",
          headers: { ...paymentHeaders, Accept: "application/json" },
          redirect: "error",
          signal: AbortSignal.timeout(90_000),
        });
      } catch (err) {
        return { status: "unknown", reason: `transport_error_after_signing: ${err?.message ?? "unknown"}` };
      }

      let settle;
      try {
        settle = httpClient.getPaymentSettleResponse((name) => response.headers.get(name));
      } catch {
        return { status: "unknown", reason: `no_settlement_receipt_status_${response.status}` };
      }

      if (settle.success !== true) {
        return { status: "unknown", reason: settle.errorReason || "settlement_not_confirmed" };
      }
      if (settle.network !== KITE.NETWORK) {
        return { status: "unknown", reason: `settled_on_unexpected_network: ${settle.network}` };
      }

      let settledAtomic = reserved;
      if (settle.amount !== undefined) {
        try {
          settledAtomic = parseAtomic(settle.amount);
        } catch {
          return { status: "unknown", reason: "settled_amount_invalid" };
        }
      }
      if (settledAtomic > reserved) {
        return { status: "unknown", reason: "settled_amount_exceeds_reserved" };
      }

      return {
        status: "settled",
        transaction: settle.transaction ?? null,
        settledAtomic,
        delivered: response.status >= 200 && response.status < 300,
      };
    },
  };
}