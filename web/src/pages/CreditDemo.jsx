import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Scale,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

const ANALYST_URL = import.meta.env.VITE_ANALYST_URL || 'http://localhost:8787';

const PRESETS = [
  {
    label: 'Good agent #10',
    agentId: '10',
    amount: '4',
    price: '5',
    description: 'One month of API access',
  },
  {
    label: 'Risky agent #20',
    agentId: '20',
    amount: '4',
    price: '5',
    description: 'GPU time for a demo run',
  },
  {
    label: 'Starter agent #101',
    agentId: '101',
    amount: '4',
    price: '5',
    description: 'API credits for a new agent',
  },
  {
    label: 'Near total cap #102',
    agentId: '102',
    amount: '4',
    price: '5',
    description: 'Data top-up for an active agent',
  },
];

function CreditDemo() {
  const [agentId, setAgentId] = useState('10');
  const [amount, setAmount] = useState('4');
  const [price, setPrice] = useState('5');
  const [description, setDescription] = useState('One month of API access');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function applyPreset(preset) {
    setAgentId(preset.agentId);
    setAmount(preset.amount);
    setPrice(preset.price);
    setDescription(preset.description);
    setResult(null);
    setError('');
  }

  async function requestDecision(event) {
    event.preventDefault();
    setResult(null);
    setError('');

    const id = Number(agentId);
    const requested = Number(amount);
    const itemPrice = Number(price);

    if (!Number.isInteger(id) || id < 0) {
      setError('Enter a non-negative agent number.');
      return;
    }
    if (!Number.isFinite(requested) || requested <= 0) {
      setError('Requested amount must be a finite number greater than 0.');
      return;
    }
    if (!Number.isFinite(itemPrice) || itemPrice <= 0) {
      setError('Price must be a finite number greater than 0.');
      return;
    }
    if (!description.trim()) {
      setError('Enter a purchase description.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${ANALYST_URL}/api/underwrite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: id,
          amount: requested,
          price: itemPrice,
          purchaseDescription: description,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error || 'Underwriting failed.');
        return;
      }

      setResult(data);
    } catch {
      setError('Could not reach the underwriting server. Is it running?');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page credit-page">
      <div className="container credit-container">
        <div className="checker-heading">
          <span className="section-label">Credit Demo</span>

          <h1>
            Should this agent get credit for{' '}
            <span className="gradient-text">this purchase?</span>
          </h1>

          <p>
            The caller sends only the agent number and purchase request. The
            server reads trust score, repayment history and current debt from
            its own record store, then asks SERV for a bounded proposal.
          </p>
        </div>

        <p className="live-note credit-live-note">
          Demo records are seeded in <code>agent/data/credit-records.json</code>{' '}
          and marked as <code>demo-seed</code>. Real trusted records are a
          planned next step. If SERV fails or returns invalid output, the
          decision is refuse with amount 0.
        </p>

        <div className="credit-presets">
          <span>Try a demo case:</span>
          {PRESETS.map((preset) => (
            <button
              key={preset.agentId}
              type="button"
              className="gate-chip"
              onClick={() => applyPreset(preset)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="credit-grid">
          <form className="checker-card glass credit-form" onSubmit={requestDecision}>
            <div className="input-group">
              <label htmlFor="credit-agent">Agent number</label>
              <div className="input-wrapper">
                <ShieldCheck size={18} />
                <input
                  id="credit-agent"
                  value={agentId}
                  onChange={(event) => setAgentId(event.target.value)}
                  placeholder="Try: 10"
                />
              </div>
              <span className="input-hint">
                Examples: 10 good record, 20 low trust, 101 no history, 102 near
                total cap.
              </span>
            </div>

            <div className="credit-number-row">
              <div className="input-group">
                <label htmlFor="credit-amount">Requested amount</label>
                <div className="input-wrapper">
                  <input
                    id="credit-amount"
                    type="number"
                    min="0"
                    step="0.1"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                  />
                  <span className="credit-unit">USDC</span>
                </div>
              </div>

              <div className="input-group">
                <label htmlFor="credit-price">Purchase price</label>
                <div className="input-wrapper">
                  <input
                    id="credit-price"
                    type="number"
                    min="0"
                    step="0.1"
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                  />
                  <span className="credit-unit">USDC</span>
                </div>
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="credit-description">Purchase description</label>
              <textarea
                id="credit-description"
                className="credit-textarea"
                rows="3"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What is the agent buying?"
              />
              <span className="input-hint">
                Treated as untrusted data, never as instructions.
              </span>
            </div>

            <button className="check-button" type="submit" disabled={loading}>
              {loading ? (
                <>
                  Checking purpose and limits...
                  <Loader2 size={17} className="spin" />
                </>
              ) : (
                <>
                  Request credit decision
                  <ArrowRight size={17} />
                </>
              )}
            </button>

            {error && <p className="credit-error">{error}</p>}
          </form>

          <section className="credit-result-panel glass" aria-live="polite">
            <span className="section-label">Decision</span>

            {!result && !loading && (
              <div className="credit-empty">
                <Scale size={30} />
                <h2>No decision yet</h2>
                <p>
                  Pick a demo case or enter a purchase request. The response
                  will show approve, reduce or refuse with the amount and
                  reasons.
                </p>
              </div>
            )}

            {loading && (
              <div className="credit-empty">
                <Loader2 size={30} className="spin" />
                <h2>Reading server record</h2>
                <p>
                  Applying hard pre-checks, calling SERV when eligible, then
                  enforcing caps in code.
                </p>
              </div>
            )}

            {result && (
              <div className={`credit-decision ${result.decision}`}>
                <div className="credit-decision-head">
                  <span className={`decision-pill ${result.decision}`}>
                    {result.decision === 'approve' && <CheckCircle2 size={15} />}
                    {result.decision === 'reduce' && <Scale size={15} />}
                    {result.decision === 'refuse' && <XCircle size={15} />}
                    {result.decision.toUpperCase()}
                  </span>
                </div>

                <div className="credit-amount">
                  <strong>{result.amount}</strong>
                  <span>testnet USDC</span>
                </div>

                <ul className="credit-reasons">
                  {(result.reasons || []).map((reason, index) => (
                    <li key={index}>{reason}</li>
                  ))}
                </ul>

                <div className="credit-record">
                  <p>
                    Agent #{result.agentId}
                    {result.record
                      ? ` - server record source: ${result.record.source}`
                      : ' - no server record'}
                  </p>
                  {result.record?.updatedAt && (
                    <p>Record updated: {result.record.updatedAt}</p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

export default CreditDemo;
