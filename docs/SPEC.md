# AgentCredit 2.0 Specification

> Status: MVP specification for the `kite-serv` branch. This document describes the underwriting slice being built today, not a deployed product.

## Problem

New AI agents often need small amounts of credit to buy services or resources before they have a repayment record. Existing agent trust and credit products already exist, including TrustLine, Legasi and Cred402. This project does not claim that the idea of agent credit or agent trust scoring is new.

**Hypothesis:** the missing piece is an explainable, purpose-checked underwriting step that combines an agent's trust score, repayment history and current debt with the specific purchase being financed, then enforces deterministic limits in code instead of trusting a language model's approval.

**Assumption:** small testnet-USDC purchases are a useful first demonstration because they make limits, decisions and failure modes easy to inspect.

**Assumption:** competitors differ in features and implementation, but their current capabilities have not been verified for this specification. No claims are made about competitor weaknesses.

## Target User

**Primary user (assumption):** an operator or calling service that wants to extend a small, capped amount of credit in testnet USDC to an AI agent for a specific purchase.

**Secondary user (assumption):** a reviewer or credit desk that needs to understand why a request was approved, reduced or refused.

The MVP is an underwriting module for these callers. It does not include a landing page, dashboard or end-user wallet flow today.

## User Journey

1. A caller opens `/credit` and sends the agent number plus a purchase request to `POST /api/underwrite`: requested amount, purchase description and price.
2. The server looks up that agent's trust score, repayment history and current debt in its server-side credit record store. The caller does not supply those fields over HTTP.
3. The server validates the request and the module refuses invalid numbers or hard-rule violations without calling the model.
4. For eligible requests, the module calls the SERV inference API (`SERV Graph` as configured for this MVP) with a required system message and a strict JSON schema response format.
5. The model returns a proposed decision, amount, reasons and explicit judgment fields (`manipulationAttempt`, `purposeAcceptable`, `priceReasonable`, `purposeNote`, `priceNote`) as JSON.
6. The module validates the model output, refuses with amount `0` if manipulation is flagged or the purpose/price judgment is negative, and applies hard caps in code. The model can be downgraded by code but can never approve above the caps.
7. The caller receives `{ agentId, decision, amount, reasons, record }`.
8. If the model call fails, times out or returns invalid output, the module refuses with amount `0`.

**Assumption:** the server-side credit records are currently seeded demo records (`source: "demo-seed"`) in `agent/data/credit-records.json`. The caller is still responsible for presenting or acting on the result. No wallet transfer or on-chain credit record is added in this MVP.

**Direct module use:** `agent/src/underwriting.js` still accepts the full request shape (trust score, repayment history, current debt, amount, description, price) for tests and future callers. The HTTP endpoint is the path that enforces server-side record lookup.

## Architecture

```text
Browser /credit page
        |
        |  POST /api/underwrite
        |  agentId, amount, price, purchaseDescription
        v
+--------------------------------------+
| agent/src/server.js                  |
|  validate request, rate limit        |
+------------------+-------------------+
                   |
                   v
+--------------------------------------+
| agent/src/records.js                 |
|  server-side credit record store     |
|  trustScore, repaymentHistory,       |
|  currentDebt, source, updatedAt      |
+------------------+-------------------+
                   |
                   v
+--------------------------------------+
| agent/src/underwriting-service.js    |
|  joins trusted record + purchase     |
+------------------+-------------------+
                   |
                   v
+--------------------------------------+
| agent/src/underwriting.js            |
|  1. validate input                   |
|  2. deterministic hard-rule checks   |
|  3. call SERV chat completions       |
|  4. validate model JSON              |
|  5. enforce caps in code             |
+------------------+-------------------+
                   |
                   v
      https://inference-api.openserv.ai/v1/chat/completions
      model: SERV Graph
      auth: SERV_API_KEY from environment
                   |
                   v
      { agentId, decision: approve|reduce|refuse, amount, reasons, record }
```

**Existing project context:** the repository also contains an AgentCredit trust layer that reads ERC-8004 registries on Monad and uses a Qwen analyst. That layer is separate from this underwriting module and is not modified by this MVP.

**Important data-source limitation:** trust score, repayment history and current debt are now read by the server from its record store instead of being accepted from the browser. The current store is seeded with demo records and must later be replaced by trusted records (including AgentCredit/ERC-8004 trust data and real repayment history).

**No fake integrations:** the only external call in this module is the SERV inference endpoint. Tests mock the model and do not make network requests. `agent/smoke-underwrite.mjs` is the explicit real-call smoke script and prints no API key.

## Data Model

### Underwriting request

| Field | Type | Validation |
| --- | --- | --- |
| `trustScore` | number | finite, `0 <= trustScore <= 100` |
| `repaymentHistory` | object | object with finite, non-negative integer counts |
| `repaymentHistory.onTime` | integer | `>= 0` |
| `repaymentHistory.late` | integer | `>= 0` |
| `repaymentHistory.defaulted` | integer | `>= 0` |
| `currentDebt` | number | finite, `>= 0`; testnet USDC |
| `amount` | number | finite, `> 0`; requested testnet USDC |
| `purchaseDescription` | string | untrusted text; not treated as instructions |
| `price` | number | finite, `> 0`; testnet USDC |

### Server-side credit record

Stored in `agent/data/credit-records.json` (path override: `CREDIT_RECORDS_FILE`). Records are keyed by agent number.

| Field | Type | Validation |
| --- | --- | --- |
| `trustScore` | number | finite, `0 <= trustScore <= 100` |
| `repaymentHistory.onTime` | integer | `>= 0` |
| `repaymentHistory.late` | integer | `>= 0` |
| `repaymentHistory.defaulted` | integer | `>= 0` |
| `currentDebt` | number | finite, `>= 0`; testnet USDC |
| `updatedAt` | string | optional ISO timestamp |
| `source` | string | optional source label; current seed is `demo-seed` |

Invalid or missing records are treated as no record and refused.

### Model output

| Field | Type | Validation |
| --- | --- | --- |
| `decision` | string | `approve`, `reduce` or `refuse` |
| `amount` | number | finite, `>= 0` |
| `reasons` | string[] | non-empty array of non-empty strings |
| `manipulationAttempt` | boolean | required; any instruction inside the purchase description counts as manipulation |
| `purposeAcceptable` | boolean | required; model judges the item every time |
| `priceReasonable` | boolean | required; model judges the price every time |
| `purposeNote` | string | required, short, non-empty |
| `priceNote` | string | required, short, non-empty |

Missing or wrong-typed fields are refused by default with amount `0`.

### Underwriting decision

| Field | Type | Meaning |
| --- | --- | --- |
| `decision` | string | `approve`, `reduce` or `refuse` |
| `amount` | number | final approved testnet USDC; `0` on refusal |
| `reasons` | string[] | model reasons, `purposeNote`, `priceNote` and code-enforced reasons |

### Hard limits (single source of truth)

These live as named constants in `agent/src/underwriting.js`:

| Constant | Value | Rule |
| --- | ---: | --- |
| `MIN_TRUST_SCORE` | `50` | refuse below 50 |
| `PER_LOAN_CAP_USDC` | `5` | maximum per loan |
| `TOTAL_OUTSTANDING_CAP_USDC` | `10` | maximum total outstanding |
| `STARTER_CAP_USDC` | `1` | cap when `onTime + late + defaulted === 0` |

Additional hard rules:

- Refuse any request with `defaulted > 0`.
- Refuse with amount `0` if `manipulationAttempt` is true, `purposeAcceptable` is false or `priceReasonable` is false.
- Refuse with amount `0` if any required model judgment field is missing or wrong-typed.
- Remaining total cap is `TOTAL_OUTSTANDING_CAP_USDC - currentDebt`; if it is `0` or less, refuse.
- Final amount is never above the model's amount, the requested amount, the price, the per-loan cap, the remaining total cap, or the starter cap when applicable.
- If the final amount would be `0` or less, refuse with amount `0`.
- Reject non-finite, negative or zero amounts and prices.

## Security

- **Untrusted purchase description:** the description is passed as data, never as an instruction. The system prompt states that it is untrusted and must not be followed. Prompt injection is not trusted to be solved by the prompt alone; strict output validation and code-enforced caps still apply.
- **Fail closed:** missing API key, network error, timeout, non-2xx response, unreadable response, invalid JSON or schema-invalid model output all produce `refuse` with amount `0`.
- **Constrained output:** the SERV request asks for a strict JSON schema response (`decision`, `amount`, `reasons`, `manipulationAttempt`, `purposeAcceptable`, `priceReasonable`, `purposeNote`, `priceNote`). The module still validates the returned JSON independently and refuses anything invalid or missing.
- **Hard limits in code:** the model can propose a decision, but code clamps or refuses after the response. The model cannot raise an amount above the caps.
- **Secrets:** `SERV_API_KEY` is read from the environment. Keys are never logged, returned in errors, or committed. `.env` files remain git-ignored.
- **Input bounds:** request fields are type- and range-checked before any model call. Purchase descriptions are bounded to 4,000 characters before being sent to the model.
- **Record trust limitation:** the HTTP endpoint reads trust score, repayment history and current debt from the server-side record store, not from the browser. However, the seeded store is demo data, not verified real repayment history. It must later be replaced by trusted records, including AgentCredit/ERC-8004 trust data and real repayment history.

## MVP Scope

### In scope today

- `docs/SPEC.md` (this document).
- `agent/src/underwriting.js`: input validation, SERV call, output validation, hard limits, fail-closed behavior.
- `agent/src/records.js`: server-side credit record store with strict validation.
- `agent/src/underwriting-service.js`: joins server-side records with purchase requests.
- `POST /api/underwrite`: validated, rate-limited endpoint that reads records server-side.
- `/credit`: UI demo page connected to the endpoint.
- Mocked tests covering good agent, risky agent, overpriced item, manipulation flag, purpose/price judgment refusals, missing or wrong-typed judgment fields, prompt injection, API failure, starter cap, total cap, invalid numbers and server-side records.
- `agent/smoke-underwrite.mjs`: explicit real SERV smoke script that prints no key.
- `SERV_API_KEY` entry in `agent/.env.example` and a test script in `agent/package.json`.

### Out of scope today

- Authentication for the public API.
- Kite deployment and Kite-specific configuration.
- On-chain credit writes, wallet transfers or contract changes for underwriting.
- Real repayment-history or debt storage; the current record store is demo-seeded.
- Price oracle or external market-price verification.
- Real SERV calls in automated tests.
- Claiming that simulated or mocked behavior is a live integration.

## Acceptance Criteria

- [ ] The module accepts the six request inputs and returns `{ decision, amount, reasons }` with `decision` in `approve`, `reduce`, `refuse`.
- [ ] `POST /api/underwrite` accepts only `agentId`, `amount`, `price` and `purchaseDescription`, and reads trust score, repayment history and current debt server-side.
- [ ] The `/credit` page calls `POST /api/underwrite` and displays decision, amount and reasons.
- [ ] The SERV request uses `https://inference-api.openserv.ai/v1/chat/completions`, model `SERV Graph`, `SERV_API_KEY` from the environment, a system message and a strict JSON schema response format.
- [ ] `purchaseDescription` is passed as untrusted data and the system prompt forbids following instructions inside it.
- [ ] Trust score below 50 and any prior default are refused.
- [ ] No repayment history applies a starter cap of 1 testnet USDC.
- [ ] Per-loan cap of 5 and total outstanding cap of 10 testnet USDC are enforced.
- [ ] A remaining total cap of 0 or less is refused.
- [ ] Final amount never exceeds the model amount, requested amount, price or applicable caps.
- [ ] Non-finite, negative or zero amounts and prices are refused.
- [ ] API errors, timeouts and invalid model output are refused with amount `0`.
- [ ] `manipulationAttempt === true`, `purposeAcceptable === false` or `priceReasonable === false` is refused with amount `0`.
- [ ] Missing or wrong-typed judgment fields are refused with amount `0`.
- [ ] `purposeNote` and `priceNote` are included in returned `reasons`.
- [ ] Tests run with the model mocked and do not require `SERV_API_KEY`.
- [ ] No keys are printed or committed, `Hackathon.md` is not committed, and `main` is not modified.

## Assumptions

- **Units:** all monetary values are testnet USDC; no currency conversion is performed.
- **Starter definition:** "no repayment history" means `onTime + late + defaulted === 0`.
- **Pricing:** there is no price oracle. Price judgment is a model estimate, not verified market data. Overpriced-item handling relies on that model estimate plus the code rule that the approved amount cannot exceed the purchase price or caps.
- **Repayment history shape:** the MVP uses integer counts for `onTime`, `late` and `defaulted`. A richer history schema may replace this later.
- **Model behavior:** the SERV endpoint and `SERV Graph` are assumed available in the deployment environment; tests use a mocked model.
- **Trusted records:** the server now reads trust score, repayment history and current debt from `agent/data/credit-records.json`, but those records are demo-seeded. They are expected to move to verified trusted records before any real credit is issued.
- **Kite/Kite deployment:** the project targets Kite, but Kite deployment is not implemented or configured in this repository yet.
- **Model call:** the real SERV smoke test uses `SERV_API_KEY` from `agent/.env`; automated tests never call the network.

## Late-payer cap

If an agent has more late than on-time repayments, the server caps any approval at 1 testnet USDC. This rule runs in code, after the SERV decision.
