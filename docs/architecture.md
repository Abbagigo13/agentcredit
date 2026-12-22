# AgentCredit Architecture

## Overview

AgentCredit has two related layers:

1. **Existing trust layer:** reads ERC-8004 identity and reputation on Monad testnet, scores the evidence with deterministic code, uses a Qwen analyst and can record verdicts with evidence hashes on the AgentCredit contract.
2. **AgentCredit 2.0 underwriting MVP:** takes an agent's server-side credit record plus a specific purchase request, asks SERV (`gpt-5.4-mini`) for a bounded proposal, then enforces testnet-USDC limits in code.

```text
Existing trust layer
----------------------
ERC-8004 Identity Registry (Monad testnet)
        |
        v
ERC-8004 Reputation Registry
        |
        v
Deterministic scoring + Qwen analyst
        |
        +------> Agents page
        |
        +------> Trust Checker
        |
        +------> AgentCredit contract (verdict + evidence hash)


AgentCredit 2.0 underwriting MVP
--------------------------------
Browser /credit page
        |
        | POST /api/underwrite
        | agentId, amount, price, purchaseDescription
        v
agent/src/server.js
        |
        v
agent/src/records.js
server-side credit record store
(agent/data/credit-records.json, currently demo-seed)
        |
        v
agent/src/underwriting-service.js
        |
        v
agent/src/underwriting.js
        |
        +--> validate input + hard pre-checks
        |
        +--> SERV chat completions
        |    https://inference-api.openserv.ai/v1/chat/completions
        |    model: gpt-5.4-mini
        |    auth: SERV_API_KEY from environment
        |    response_format: strict JSON schema
        |
        +--> validate model output
        |
        +--> enforce caps in code
        |
        v
{ agentId, decision: approve|reduce|refuse, amount, reasons, record }
```

## Trust boundaries

- The browser sends only the agent number and purchase request. It does not send trust score, repayment history or current debt.
- The server reads those values from its record store. The current store is demo-seeded, not verified real credit history.
- The purchase description is untrusted data. It is passed as data, never as instructions, and the system prompt forbids following it.
- Hard limits live in `agent/src/underwriting.js` and are applied after the model responds.
- Model errors, timeouts and invalid output fail closed with `decision: "refuse"` and `amount: 0`.

## Current limitations

- Credit records are demo-seeded.
- There is no authentication on the public API yet.
- There is no Kite deployment yet; the existing trust layer runs on Monad testnet.
- There is no wallet transfer, on-chain credit record or price oracle for underwriting yet.
- Automated tests mock the SERV model. `agent/smoke-underwrite.mjs` is the explicit real-call smoke script.
