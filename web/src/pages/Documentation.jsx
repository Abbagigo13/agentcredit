import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import SiteFooter from '../components/SiteFooter';

const docNav = [
  { href: '#overview', label: 'Overview' },
  { href: '#problem', label: 'Problem and positioning' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#architecture', label: 'Architecture' },
  { href: '#underwriting-rules', label: 'Underwriting rules' },
  { href: '#security', label: 'Security' },
  { href: '#status', label: 'Status and limitations' },
  { href: '#roadmap', label: 'Roadmap' },
];

const limits = [
  ['MIN_TRUST_SCORE', '50', 'Refuse below this trust score.'],
  ['PER_LOAN_CAP_USDC', '5', 'Maximum per loan, in testnet USDC.'],
  ['TOTAL_OUTSTANDING_CAP_USDC', '10', 'Maximum total outstanding, in testnet USDC.'],
  ['STARTER_CAP_USDC', '1', 'Cap when the agent has no repayment history.'],
];

const securityPoints = [
  'Purchase descriptions are treated as untrusted data, never as instructions.',
  'The SERV system prompt forbids following instructions inside the description.',
  'Model output must match the required JSON schema; anything else is refused.',
  'Hard limits are enforced in code after the model responds, so the model can only be downgraded.',
  'Missing keys, timeouts, API errors and invalid output return refuse with amount 0.',
  'SERV_API_KEY is read from the environment and is never logged, returned or committed.',
  'Trust score, repayment history and current debt are read by the server from its record store. The current records are demo-seeded and must later come from trusted records.',
];

function Documentation() {
  return (
    <main className="page docs-page">
      <div className="container docs-layout">
        <aside className="docs-sidebar glass">
          <span className="section-label">Documentation</span>
          <h2>AgentCredit 2.0</h2>

          <nav aria-label="Documentation sections">
            {docNav.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label}
              </a>
            ))}
          </nav>

          <Link to="/" className="back-link">
            <ArrowLeft size={15} />
            Back to landing page
          </Link>
        </aside>

        <div className="docs-content">
          <header className="docs-header" id="overview">
            <span className="section-label">Overview</span>

            <h1>
              Explainable, purpose-checked credit for{' '}
              <span className="gradient-text">new AI agents.</span>
            </h1>

            <p>
              AgentCredit 2.0 is a testnet-USDC credit underwriting MVP for new
              AI agents using SERV. Kite integration is planned, not built. It
              combines an agent&apos;s trust context with the specific purchase
              being financed, asks a SERV model for a bounded proposal, then
              enforces deterministic limits in code.
            </p>

            <div className="docs-badges">
              <span className="docs-badge">
                <ShieldCheck size={14} />
                SERV underwriting endpoint implemented
              </span>
              <span className="docs-badge">Mocked model tests</span>
              <span className="docs-badge">Demo-seeded records</span>
              <span className="docs-badge">Kite integration planned, not built</span>
              <span className="docs-badge">No fake integrations</span>
            </div>
          </header>

          <section className="docs-section" id="problem">
            <span className="section-label">Problem and positioning</span>
            <h2>Why a trust score is not enough</h2>

            <p>
              Assumption: new agents need small amounts of credit before they
              have a repayment record. A trust score describes the agent, but
              it does not answer whether a specific purchase, at a specific
              price, should be funded today.
            </p>

            <p>
              TrustLine, Legasi and Cred402 already work on agent trust and
              credit. AgentCredit does not claim that the idea is new. The
              focus of this MVP is an explainable, purpose-checked underwriting
              step with hard limits enforced in code and fail-closed behavior.
            </p>

            <div className="docs-callout">
              <strong>Assumption:</strong> small testnet-USDC purchases are a
              useful first demonstration because limits, decisions and failure
              modes are easy to inspect.
            </div>
          </section>

          <section className="docs-section" id="how-it-works">
            <span className="section-label">How it works</span>
            <h2>From request to bounded decision</h2>

            <ol className="docs-steps">
              <li>
                <strong>Collect the request.</strong> The browser sends only
                agent number, requested amount, price and purchase description
                to <code>POST /api/underwrite</code>. The server reads trust
                score, repayment history and current debt from its record store.
              </li>
              <li>
                <strong>Validate and pre-check.</strong> Invalid numbers, trust
                scores below 50, any prior default and exhausted total capacity
                are refused before a model call.
              </li>
              <li>
                <strong>Ask SERV.</strong> The module calls{' '}
                <code>https://inference-api.openserv.ai/v1/chat/completions</code>{' '}
                with a SERV Graph, sending the input as a system message
                and a strict JSON schema response format. The purchase
                description is passed as untrusted data.
              </li>
              <li>
                <strong>Validate the model output.</strong> The response must be
                JSON with a valid decision, a non-negative amount and non-empty
                reasons. Invalid output is refused.
              </li>
              <li>
                <strong>Enforce limits in code.</strong> The final amount is
                never above the model amount, requested amount, price, per-loan
                cap, remaining total cap or starter cap. If no amount remains,
                the result is refuse with amount 0.
              </li>
            </ol>

            <p>
              The result shape is always{' '}
              <code>{'{ decision, amount, reasons }'}</code> where decision is{' '}
              <code>approve</code>, <code>reduce</code> or <code>refuse</code>.
            </p>
          </section>

          <section className="docs-section" id="architecture">
            <span className="section-label">Architecture</span>
            <h2>What is live and what is next</h2>

            <div className="docs-arch-grid">
              <div className="docs-card">
                <span className="arch-tag">Existing</span>
                <h3>Trust layer</h3>
                <p>
                  ERC-8004 identity and reputation reads on Monad testnet, a
                  deterministic trust score, a Qwen analyst and the AgentCredit
                  contract. This is already used by the Agents and Trust Checker
                  pages.
                </p>
              </div>

              <div className="docs-card accent">
                <span className="arch-tag">Implemented today</span>
                <h3>Underwriting endpoint</h3>
                <p>
                  <code>POST /api/underwrite</code> reads a server-side credit
                  record, then <code>agent/src/underwriting.js</code> handles
                  input validation, the SERV call, prompt-injection boundaries,
                  strict output validation, fail-closed refusals and
                  testnet-USDC caps. The <code>/credit</code> page calls it.
                </p>
              </div>

              <div className="docs-card">
                <span className="arch-tag">Planned</span>
                <h3>Trusted records and Kite integration</h3>
                <p>
                  The server-side record store is currently demo-seeded. Next:
                  replace it with trusted records and add API authentication.
                  Kite integration is planned, not built.
                </p>
              </div>
            </div>

            <p>
              The <code>/credit</code> page calls the real endpoint. Credit
              records live in <code>agent/data/credit-records.json</code> and
              are marked <code>demo-seed</code>; they are not verified real
              repayment history yet. The existing trust layer still runs on
              Monad testnet.
            </p>
          </section>

          <section className="docs-section" id="underwriting-rules">
            <span className="section-label">Underwriting rules</span>
            <h2>Hard limits in one place</h2>

            <p>
              The caps are named constants in{' '}
              <code>agent/src/underwriting.js</code>:
            </p>

            <div className="docs-table-wrap">
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Constant</th>
                    <th>Value</th>
                    <th>Rule</th>
                  </tr>
                </thead>
                <tbody>
                  {limits.map(([name, value, rule]) => (
                    <tr key={name}>
                      <td>
                        <code>{name}</code>
                      </td>
                      <td>{value}</td>
                      <td>{rule}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="docs-list">
              <li>Refuse any request with a prior default.</li>
              <li>
                Remaining total cap is <code>10 - currentDebt</code>. If it is
                zero or less, refuse.
              </li>
              <li>
                No repayment history means{' '}
                <code>onTime + late + defaulted === 0</code> and applies the
                1 USDC starter cap.
              </li>
              <li>
                More late than on-time repayments caps the approval at 1 USDC.
              </li>
              <li>
                Reject non-finite, negative or zero amounts and prices.
              </li>
              <li>
                Final amount is never above the model amount, requested amount,
                price or applicable caps.
              </li>
            </ul>
          </section>

          <section className="docs-section" id="security">
            <span className="section-label">Security</span>
            <h2>Fail closed and keep limits in code</h2>

            <ul className="docs-list docs-check-list">
              {securityPoints.map((point) => (
                <li key={point}>
                  <CheckCircle2 size={16} />
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            <div className="docs-callout warning">
              <strong>Current limitation:</strong> the browser no longer sends
              trust score, repayment history or current debt; the server reads
              them from its record store. However, that store is demo-seeded
              and must later be replaced with trusted records before any real
              credit is issued.
            </div>
          </section>

          <section className="docs-section" id="status">
            <span className="section-label">Status and limitations</span>
            <h2>What is in the MVP today</h2>

            <div className="docs-status-grid">
              <div className="docs-card">
                <h3>In scope</h3>
                <ul className="docs-list">
                  <li>
                    <code>docs/SPEC.md</code> specification.
                  </li>
                  <li>
                    <code>agent/src/underwriting.js</code> underwriting module
                    and <code>POST /api/underwrite</code> endpoint.
                  </li>
                  <li>
                    Server-side record store and <code>/credit</code> demo page.
                  </li>
                  <li>
                    Mocked tests for good and risky agents, overpriced items,
                    prompt injection, API failure, starter cap, total cap,
                    invalid numbers and server-side records.
                  </li>
                  <li>
                    Landing page, this documentation overview and the 60-second
                    demo script.
                  </li>
                </ul>
              </div>

              <div className="docs-card">
                <h3>Not built yet</h3>
                <ul className="docs-list">
                  <li>Authentication for the public underwriting endpoint.</li>
                  <li>
                    Verified trusted records for trust, repayment history and
                    debt; current records are demo-seeded.
                  </li>
                  <li>On-chain credit disbursement or wallet transfers.</li>
                  <li>Price oracle or external market-price verification.</li>
                  <li>Kite integration (planned, not built).</li>
                </ul>
              </div>
            </div>
          </section>

          <section className="docs-section" id="roadmap">
            <span className="section-label">Roadmap</span>
            <h2>Next steps</h2>

            <ul className="docs-list">
              <li>
                Replace demo-seeded credit records with verified trusted
                records for trust score, repayment history and current debt.
              </li>
              <li>
                Add authentication and persistent rate limits to{' '}
                <code>POST /api/underwrite</code>.
              </li>
              <li>
                Build the planned Kite integration and document the exact
                network and contract addresses.
              </li>
              <li>
                Add real repayment tracking and, if needed, an external price
                reference.
              </li>
              <li>
                Keep the UI explicit about what is live, mocked or planned.
              </li>
            </ul>

            <div className="docs-cta">
              <div>
                <h3>Try the demos</h3>
                <p>
                  Use the purpose-checked credit demo, or try the existing trust
                  layer that reads real ERC-8004 data on Monad testnet.
                </p>
              </div>

              <div className="hero-actions">
                <Link to="/credit" className="primary-button">
                  Try credit demo
                  <ArrowRight size={17} />
                </Link>
                <Link to="/trust-checker" className="secondary-button">
                  Check agent trust
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>

      <SiteFooter />
    </main>
  );
}

export default Documentation;
