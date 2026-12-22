import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Activity,
  Fingerprint,
  CheckCircle2,
  Lock,
  Scale,
  BookOpen,
  ArrowUpRight,
} from 'lucide-react';
import ParticleField from '../components/ParticleField';
import SiteFooter from '../components/SiteFooter';

const stats = [
  { value: '1 USDC', label: 'Starter cap, no history' },
  { value: '5 / 10', label: 'Per-loan / total cap' },
  { value: '50', label: 'Minimum trust score' },
  { value: 'SERV', label: 'gpt-5.4-mini underwriting' },
];

const features = [
  {
    icon: <Scale />,
    title: 'Explainable decisions',
    description:
      'Every result returns a decision, an amount and reasons. Code adds reasons whenever a hard limit changes the model output.',
  },
  {
    icon: <Fingerprint />,
    title: 'Purpose-checked',
    description:
      'The specific purchase description and price are part of the request, not an afterthought bolted onto a generic score.',
  },
  {
    icon: <Lock />,
    title: 'Hard limits in code',
    description:
      'Trust floor, prior-default refusal, starter cap and exposure caps are enforced after the model responds. The model cannot raise them.',
  },
  {
    icon: <ShieldCheck />,
    title: 'Prompt-injection resistant',
    description:
      'Purchase descriptions are treated as untrusted data. The system prompt forbids following them, and strict output validation backs that up.',
  },
  {
    icon: <CheckCircle2 />,
    title: 'Fail closed',
    description:
      'Missing keys, timeouts, API errors, invalid JSON or schema-invalid output all return refuse with amount 0.',
  },
  {
    icon: <Activity />,
    title: 'Onchain trust context',
    description:
      'The existing AgentCredit trust layer reads ERC-8004 identity and reputation on Monad testnet and records evidence hashes.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Check trust',
    text: 'Read the agent identity and reputation signals. The existing AgentCredit layer scores ERC-8004 data on Monad testnet.',
  },
  {
    number: '02',
    title: 'Supply the purchase',
    text: 'The caller sends only the agent number, amount, price and description to POST /api/underwrite. The server reads trust score, repayment history and current debt from its record store, currently demo-seeded.',
  },
  {
    number: '03',
    title: 'Purpose-check with SERV',
    text: 'The underwriting module calls gpt-5.4-mini with a required system message. The purchase description is untrusted data, never instructions.',
  },
  {
    number: '04',
    title: 'Enforce caps in code',
    text: 'The final amount is never above the model amount, requested amount, price or remaining caps. Errors and invalid output are refused.',
  },
];

const useCases = [
  {
    title: 'Starter purchases',
    text: 'Let a new agent buy a small API, compute or data top-up before it has a repayment record.',
  },
  {
    title: 'Purpose-checked credit',
    text: 'Review the specific item and price instead of approving an open-ended line of credit.',
  },
  {
    title: 'Auditable decisions',
    text: 'Give an operator or reviewer a clear reason for every approve, reduce and refuse result.',
  },
];

function Home() {
  return (
    <main>
      <section className="hero landing-hero">
        <ParticleField />
        <div className="hero-glow" />

        <div className="container hero-content landing-hero-content">
          <div className="hero-badge">
            <span className="pulse-dot" />
            AgentCredit 2.0 - SERV underwriting MVP
          </div>

          <h1>
            Credit for new AI agents,
            <br />
            with a <span className="gradient-text">reason for every decision.</span>
          </h1>

          <p className="hero-description">
            AgentCredit checks an agent&apos;s trust, repayment history and the
            specific purchase, then enforces hard testnet-USDC caps in code.
            Built for new AI agents using SERV. Kite integration is planned,
            not built.
          </p>

          <div className="hero-actions">
            <Link to="/documentation" className="primary-button">
              Read documentation
              <ArrowRight size={17} />
            </Link>

            <Link to="/trust-checker" className="secondary-button">
              Check agent trust
            </Link>
          </div>

          <div className="stats-row landing-stats">
            {stats.map((stat) => (
              <div className="stat" key={stat.label}>
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="features-section landing-section">
        <div className="container">
          <div className="section-heading">
            <span className="section-label">The problem</span>

            <h2>
              Assumption: new agents need credit.
              <br />
              <span className="gradient-text">Trust alone is not a credit decision.</span>
            </h2>

            <p>
              A trust score says something about an agent. It does not answer
              whether this specific purchase, at this price, should be funded
              today.
            </p>
          </div>

          <div className="problem-grid">
            <div className="problem-card glass">
              <h3>No repayment history</h3>
              <p>
                New agents have little or no track record. A credit decision
                needs a small, explicit starting point instead of an open line.
              </p>
            </div>

            <div className="problem-card glass">
              <h3>Purpose is ignored</h3>
              <p>
                The same agent asking for a 1 USDC API top-up and a 5 USDC
                purchase is not the same credit request. The item and price
                matter.
              </p>
            </div>

            <div className="problem-card glass">
              <h3>Model output is not a limit</h3>
              <p>
                A language model can be helpful, injected or simply wrong.
                Approval limits belong in deterministic code, not only in a
                prompt.
              </p>
            </div>
          </div>

          <p className="positioning-note">
            TrustLine, Legasi and Cred402 already work on agent trust and
            credit. AgentCredit does not claim the idea is new. Our focus is
            explainable, purpose-checked underwriting with hard limits enforced
            in code and honest failure behavior.
          </p>
        </div>
      </section>

      <section className="landing-section demo-section">
        <div className="container">
          <div className="section-heading center">
            <span className="section-label">Decision flow</span>

            <h2>
              From purchase request
              <br />
              to a <span className="gradient-text">bounded decision.</span>
            </h2>
          </div>

          <div className="decision-flow glass">
            <div className="flow-column">
              <span className="flow-label">1 - Request</span>
              <div className="flow-chip">trust score</div>
              <div className="flow-chip">repayment history</div>
              <div className="flow-chip">current debt</div>
              <div className="flow-chip">amount + price</div>
              <div className="flow-chip untrusted">purchase description</div>
            </div>

            <div className="flow-arrow">
              <ArrowRight size={20} />
            </div>

            <div className="flow-column">
              <span className="flow-label">2 - SERV model</span>
              <strong className="flow-model">gpt-5.4-mini</strong>
              <p>
                Purpose-checks the purchase. The description is passed as
                untrusted data and never as instructions.
              </p>
            </div>

            <div className="flow-arrow">
              <ArrowRight size={20} />
            </div>

            <div className="flow-column">
              <span className="flow-label">3 - Code limits</span>
              <ul className="flow-checks">
                <li>trust score at least 50</li>
                <li>no prior default</li>
                <li>remaining total cap above 0</li>
                <li>amount at most model, request, price and caps</li>
                <li>invalid output fails closed</li>
              </ul>
            </div>

            <div className="flow-arrow">
              <ArrowRight size={20} />
            </div>

            <div className="flow-column decision-column">
              <span className="flow-label">4 - Decision</span>
              <span className="decision-pill approve">approve</span>
              <span className="decision-pill reduce">reduce</span>
              <span className="decision-pill refuse">refuse</span>
            </div>
          </div>

          <p className="illustrative-note">
            Flow of the underwriting module in{' '}
            <code>agent/src/underwriting.js</code>, exposed through{' '}
            <code>POST /api/underwrite</code> and the{' '}
            <Link to="/credit" className="text-link">
              /credit demo
            </Link>
            . Automated tests mock the model; the demo page calls the real
            endpoint.
          </p>
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="container">
          <div className="section-heading center">
            <span className="section-label">How it works</span>

            <h2>
              Trust context in,
              <br />
              <span className="gradient-text">bounded credit out.</span>
            </h2>
          </div>

          <div className="steps landing-steps">
            {steps.map((step) => (
              <Step key={step.number} {...step} />
            ))}
          </div>

          <div className="how-links">
            <Link to="/documentation#how-it-works" className="text-link">
              Read the full how-it-works
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <section className="features-section landing-section">
        <div className="container">
          <div className="section-heading">
            <span className="section-label">Core features</span>

            <h2>
              Built to be
              <br />
              <span className="gradient-text">checked, not trusted blindly.</span>
            </h2>
          </div>

          <div className="feature-grid landing-feature-grid">
            {features.map((feature) => (
              <FeatureCard key={feature.title} {...feature} />
            ))}
          </div>
        </div>
      </section>

      <section className="landing-section use-case-section">
        <div className="container">
          <div className="section-heading center">
            <span className="section-label">Use cases</span>

            <h2>
              Small credit,
              <br />
              <span className="gradient-text">specific purpose.</span>
            </h2>
          </div>

          <div className="use-case-grid">
            {useCases.map((useCase) => (
              <div className="use-case-card glass" key={useCase.title}>
                <h3>{useCase.title}</h3>
                <p>{useCase.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-section architecture-section">
        <div className="container">
          <div className="section-heading">
            <span className="section-label">Architecture</span>

            <h2>
              Honest about
              <br />
              <span className="gradient-text">what is live today.</span>
            </h2>
          </div>

          <div className="arch-grid">
            <div className="arch-card glass">
              <span className="arch-tag">Existing</span>
              <h3>Trust layer</h3>
              <p>
                ERC-8004 identity and reputation reads on Monad testnet, a
                deterministic trust score, a Qwen analyst and the AgentCredit
                contract.
              </p>
            </div>

            <div className="arch-card glass accent">
              <span className="arch-tag">Implemented today</span>
              <h3>Underwriting module</h3>
              <p>
                Input validation, SERV chat-completions call, strict JSON
                validation, prompt-injection handling and code-enforced
                testnet-USDC caps.
              </p>
            </div>

            <div className="arch-card glass">
              <span className="arch-tag">Planned</span>
              <h3>Trusted records and Kite integration</h3>
              <p>
                The server endpoint is implemented and reads its record store.
                Next: replace demo-seeded records with trusted records and add
                authentication. Kite integration is planned, not built.
              </p>
            </div>
          </div>

          <p className="honesty-note">
            No fake integrations: automated tests mock the SERV model, the
            /credit demo calls the real server endpoint, and demo-seeded
            records are labeled as such.
          </p>
        </div>
      </section>

      <section className="landing-section security-section">
        <div className="container">
          <div className="section-heading">
            <span className="section-label">Security and trust</span>

            <h2>
              Failures become
              <br />
              <span className="gradient-text">refusals, not approvals.</span>
            </h2>
          </div>

          <div className="security-grid">
            <div className="security-card glass">
              <h3>Untrusted description</h3>
              <p>
                The purchase description is bounded and sent as data. The
                system prompt explicitly forbids following instructions inside
                it.
              </p>
            </div>

            <div className="security-card glass">
              <h3>Hard limits stay in code</h3>
              <p>
                The model can propose, but code clamps or refuses. The final
                amount cannot exceed the model amount, requested amount, price
                or caps.
              </p>
            </div>

            <div className="security-card glass">
              <h3>No secrets in output</h3>
              <p>
                SERV_API_KEY is read from the environment and never logged or
                returned in errors. Tests do not require a real key.
              </p>
            </div>

            <div className="security-card glass">
              <h3>Server records are still demo-seeded</h3>
              <p>
                The browser does not send trust score, repayment history or
                debt; the server reads them from its record store. Those
                records are demo-seeded and must later come from trusted
                records.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="container">
          <div className="cta-card">
            <BookOpen size={30} />

            <h2>Read the documentation overview.</h2>

            <p>
              Architecture, underwriting rules, security model and current MVP
              scope, including what is not built yet.
            </p>

            <div className="hero-actions center-actions">
              <Link to="/documentation" className="primary-button">
                Open documentation
                <ArrowRight size={17} />
              </Link>

              <Link to="/credit" className="secondary-button">
                Try credit demo
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}

function FeatureCard({ icon, title, description }) {
  return (
    <div className="feature-card">
      <div className="feature-icon">{icon}</div>

      <h3>{title}</h3>

      <p>{description}</p>
    </div>
  );
}

function Step({ number, title, text }) {
  return (
    <div className="step landing-step">
      <span>{number}</span>

      <div>
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
    </div>
  );
}

export default Home;
