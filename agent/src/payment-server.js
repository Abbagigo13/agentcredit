import "dotenv/config";
import http from "node:http";
import { timingSafeEqual } from "node:crypto";
import { LIMITS } from "./underwriting.js";
import { capsAtomic } from "./money.js";
import { expectedPayTo, maxPaymentAtomic } from "./kite-x402.js";
import { createPayer } from "./payer-client.js";
import { PaymentLedger } from "./payment-ledger.js";
import { createPayService } from "./pay-service.js";

const token = process.env.PURCHASE_API_TOKEN ?? "";
if (token.length < 32) throw new Error("PURCHASE_API_TOKEN is missing or too short in agent/.env");

const payTo = expectedPayTo();
const maxAtomic = maxPaymentAtomic(capsAtomic(LIMITS).PER_LOAN);
const payer = createPayer({ privateKey: process.env.PAYER_PRIVATE_KEY, payTo, maxAtomic });
const service = createPayService({ ledger: new PaymentLedger(), payer, payTo, maxAtomic });

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body, (_, v) => (typeof v === "bigint" ? v.toString() : v)));
}

function authorized(req) {
  const given = Buffer.from(String(req.headers["x-purchase-token"] ?? ""));
  const wanted = Buffer.from(token);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

async function readJson(req) {
  let data = "";
  for await (const chunk of req) {
    data += chunk;
    if (data.length > 12_000) throw new Error("Body too large");
  }
  return JSON.parse(data);
}

const server = http.createServer(async (req, res) => {
  if (req.method !== "POST" || req.url !== "/api/purchase") return send(res, 404, { error: "Not found" });
  // Browsers send Origin on POST; this server is for local scripts only.
  if (req.headers.origin || !authorized(req)) return send(res, 401, { error: "Unauthorized" });
  if (!String(req.headers["content-type"]).startsWith("application/json")) {
    return send(res, 415, { error: "Send JSON." });
  }

  let body;
  try {
    body = await readJson(req);
  } catch {
    return send(res, 400, { error: "Invalid request body." });
  }

  try {
    return send(res, 200, await service.purchase(body ?? {}));
  } catch (err) {
    console.error("purchase failed:", err.message);
    return send(res, 500, { error: "Purchase failed. Check the payment ledger before retrying." });
  }
});

const port = Number(process.env.PAYMENT_PORT || 8788);
server.listen(port, "127.0.0.1", () => {
  console.log(`Payment server on http://127.0.0.1:${port}`);
});