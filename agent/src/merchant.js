import "dotenv/config";
import express from "express";
import { paymentMiddleware, x402ResourceServer } from "@x402/express";
import { HTTPFacilitatorClient } from "@x402/core/server";
import { ExactEvmScheme } from "@x402/evm/exact/server";
import { KITE, buildMerchantRoutes, expectedPayTo, merchantPort } from "./kite-x402.js";

const facilitator = new HTTPFacilitatorClient({ url: KITE.FACILITATOR_URL });
const resourceServer = new x402ResourceServer(facilitator).register(KITE.NETWORK, new ExactEvmScheme());

const app = express();
app.use(paymentMiddleware(buildMerchantRoutes(expectedPayTo()), resourceServer));

app.get("/item/:id", (req, res) => {
  res.json({ item: req.params.id, note: "AgentCredit demo item delivered" });
});

const port = merchantPort();
app.listen(port, "127.0.0.1", () => {
  console.log(`Demo merchant on http://127.0.0.1:${port}`);
});