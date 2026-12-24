import { parseAtomic } from "./money.js";

export const KITE = Object.freeze({
  NETWORK: "eip155:2368",
  CHAIN_ID: 2368,
  RPC_URL: process.env.KITE_RPC_URL || "https://rpc-testnet.gokite.ai",
  FACILITATOR_URL: process.env.X402_FACILITATOR_URL || "https://facilitator.pieverse.io/v2",
  TOKEN: "0x38129cf4CE5E183eFF248F42A7D345Bb1B47621A",
  DECIMALS: 18,
  EIP712: Object.freeze({ name: "pieUSD", version: "1" }),
});

export const SCHEME = "exact";
export const ITEM_PRICE_ATOMIC = 250000000000000000n; // 0.25 pieUSD
export const MAX_TIMEOUT_SECONDS = 60;
export const MAX_PURCHASE_DESCRIPTION_CHARS = 4_000;

export function merchantPort() {
  const port = Number(process.env.MERCHANT_PORT || 4021);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error("MERCHANT_PORT must be a valid port number.");
  }
  return port;
}

export function merchantBaseUrl() {
  const configured = process.env.MERCHANT_BASE_URL;
  if (configured && configured.trim().length > 0) {
    return configured.trim().replace(/\/+$/, "");
  }
  return `http://127.0.0.1:${merchantPort()}`;
}

export function expectedPayTo() {
  const payTo = process.env.MERCHANT_ADDRESS;
  if (typeof payTo !== "string" || !/^0x[0-9a-fA-F]{40}$/.test(payTo.trim())) {
    throw new Error("MERCHANT_ADDRESS must be a 0x-prefixed 20-byte address in agent/.env");
  }
  return payTo.trim();
}

export function maxPaymentAtomic(perLoanCapAtomic) {
  const configured = process.env.MAX_PAYMENT_ATOMIC?.trim();
  if (!configured) return perLoanCapAtomic;
  const cap = parseAtomic(configured);
  return cap > perLoanCapAtomic ? perLoanCapAtomic : cap;
}

export function assertMerchantUrlAllowed(rawUrl, baseUrl = merchantBaseUrl()) {
  let url;
  let base;
  try {
    url = new URL(rawUrl);
    base = new URL(baseUrl);
  } catch {
    throw new Error("merchantUrl must be a valid absolute URL.");
  }

  if (url.username || url.password) throw new Error("merchantUrl must not contain credentials.");
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("merchantUrl must use http or https.");
  if (url.origin !== base.origin) throw new Error("merchantUrl is not in the merchant allowlist.");
  if (!/^\/item\/[A-Za-z0-9_-]+$/.test(url.pathname)) throw new Error("merchantUrl path is not allowed.");

  return url;
}

export function buildMerchantRoutes(payTo, priceAtomic = ITEM_PRICE_ATOMIC) {
  return {
    "GET /item/:id": {
      accepts: [
        {
          scheme: SCHEME,
          network: KITE.NETWORK,
          payTo,
          price: {
            asset: KITE.TOKEN,
            amount: parseAtomic(priceAtomic).toString(),
            extra: { name: KITE.EIP712.name, version: KITE.EIP712.version },
          },
          maxTimeoutSeconds: MAX_TIMEOUT_SECONDS,
        },
      ],
      description: "AgentCredit demo item",
      mimeType: "application/json",
    },
  };
}