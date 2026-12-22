# AgentCredit 2.0 - 60 Second Demo Script

**Before the demo**

1. Start the agent server from `agent/`:
   ```bash
   npm run server
   ```
2. Start the web app from `web/`:
   ```bash
   npm run dev
   ```
3. Keep `SERV_API_KEY` in `agent/.env`. Do not show the file or key on screen.

## 0-10 seconds: Problem

"New AI agents need small amounts of credit before they have a repayment record. A trust score alone does not answer whether a specific purchase, at this price, should be funded. TrustLine, Legasi and Cred402 already exist; we are not claiming a new idea. AgentCredit focuses on explainable, purpose-checked underwriting with hard limits in code."

## 10-25 seconds: Landing page

Open `/`.

Point out:

- The clear positioning: credit for new AI agents with a reason for every decision.
- The live particle field and the decision-flow visual.
- The honest status: SERV underwriting module is implemented; Kite deployment and real trusted records are next.

Click **Read documentation** and show the `/documentation` overview briefly, including the limits table and the "not built yet" section.

## 25-45 seconds: Purpose-checked credit demo

Open `/credit`.

1. Click **Good agent #10** and submit. Show the `approve` decision, amount and reasons.
2. Click **Risky agent #20** and submit. Show the fail-closed `refuse` with amount `0` before any model call.
3. Click **Starter agent #101** and submit. Show the `reduce` to the 1 testnet-USDC starter cap.
4. Click **Near total cap #102** and submit. Show the remaining total cap limiting the amount.

Say: "The browser sends only the agent number and purchase request. The server reads trust score, repayment history and current debt from its own record store. The purchase description is treated as untrusted data."

## 45-60 seconds: Existing trust layer and limits

Open `/agents` and `/trust-checker`.

Show that the existing AgentCredit trust layer reads real ERC-8004 data on Monad testnet and produces a trust score with evidence.

Close with the honest boundary:

"Today the credit records are demo-seeded and the underwriting module is not deployed on Kite yet. Next we replace the demo records with trusted records, add authentication and deploy the real Kite configuration. No fake integrations."

## Backup if SERV is unavailable

The underwriting endpoint fails closed and returns `refuse` with amount `0`. The `/agents` and `/trust-checker` pages still work against the existing Monad testnet trust layer. Do not claim a live SERV decision if the call failed.
