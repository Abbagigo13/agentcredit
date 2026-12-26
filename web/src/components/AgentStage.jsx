import { useEffect, useRef } from 'react';
import './AgentStage.css';

// Copied from the demo records in agent/data/credit-records.json
const AGENTS = [
  {
    id: '10', name: 'Steady', color: '#8b7cf6', fact: 'Trust 79 · 6 on-time repayments',
    shape: 'M38 16 H62 Q90 16 90 44 V66 Q90 94 62 94 H38 Q10 94 10 66 V44 Q10 16 38 16 Z',
    lines: { idle: 'What are we buying today?', thinking: 'Take your time.', approve: () => 'Thanks. I always pay back.', reduce: (n) => `${n} USDC works for me.`, refuse: 'Fair enough. Not this one.' },
  },
  {
    id: '20', name: 'Risky', color: '#f2766b', fact: 'Trust 9 · no history',
    shape: 'M50 12 L90 34 V76 L50 98 L10 76 V34 Z',
    lines: { idle: 'Trust me… please?', thinking: 'Come on, come on…', approve: () => 'Wait, really?!', reduce: (n) => `${n} USDC? Better than nothing.`, refuse: 'I need to earn more trust.' },
  },
  {
    id: '101', name: 'Newcomer', color: '#4fd1c5', fact: 'Trust 65 · no history yet',
    shape: 'M50 14 A41 41 0 1 1 49.9 14 Z',
    lines: { idle: 'Hi! I am new here.', thinking: 'My first check!', approve: (n) => `${n} USDC! I will pay it back.`, reduce: (n) => `Only ${n} USDC? I will take it!`, refuse: 'Aww. Maybe next time.' },
  },
  {
    id: '102', name: 'Stretched', color: '#f6c453', fact: 'Trust 72 · owes 9.5 of 10', sleepy: true,
    shape: 'M18 32 C30 10 70 10 82 32 C100 52 96 94 50 94 C4 94 0 52 18 32 Z',
    lines: { idle: 'I already owe a lot…', thinking: 'Is there any room left?', approve: (n) => `${n} USDC. Phew.`, reduce: (n) => `Just ${n} USDC. That is my limit.`, refuse: 'Yeah… I expected that.' },
  },
  {
    id: '103', name: 'Late Payer', color: '#6ea8fe', fact: 'Trust 58 · 3 late payments',
    shape: 'M26 92 C4 92 0 62 20 52 C12 26 40 10 52 26 C68 8 94 26 82 50 C104 58 96 92 74 92 Z',
    lines: { idle: 'Sorry, running late…', thinking: 'I will pay on time now.', approve: () => 'A second chance! Thank you.', reduce: (n) => `${n} USDC. I understand.`, refuse: 'My late payments caught up.' },
  },
  {
    id: '104', name: 'Defaulter', color: '#9ca3af', fact: 'Trust 61 · 1 unpaid loan',
    shape: 'M12 20 L50 10 L88 20 V54 Q86 82 50 98 Q14 82 12 54 Z',
    lines: { idle: 'About that old loan…', thinking: 'Please forget the past.', approve: () => 'Really?', reduce: (n) => `${n} USDC?`, refuse: 'I never paid one back.' },
  },
];

const MOUTHS = {
  idle: 'M38 66 Q50 72 62 66',
  thinking: 'M42 68 L58 66',
  approve: 'M32 62 Q50 84 68 62',
  reduce: 'M36 70 Q44 64 52 69 T68 67',
  refuse: 'M36 74 Q50 58 64 74',
};

function Face({ agent, mood }) {
  return (
    <svg viewBox="0 0 100 100" className="agent-face" aria-hidden="true">
      <line x1="50" y1="26" x2="50" y2="5" stroke={agent.color} strokeWidth="4" />
      <circle className="agent-light" cx="50" cy="5" r="4" fill={agent.color} />
      <path d={agent.shape} fill={agent.color} />
      <g className="agent-look" fill="#111018">
        <g className="agent-eyes">
          <ellipse cx="37" cy="48" rx="6" ry={agent.sleepy ? 3 : 8} />
          <ellipse cx="63" cy="48" rx="6" ry={agent.sleepy ? 3 : 8} />
        </g>
      </g>
      <path d={MOUTHS[mood]} fill="none" stroke="#111018" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export default function AgentStage({ selectedId, loading, result, onSelect }) {
  const stage = useRef(null);

  // Point each character's eyes towards the mouse or finger.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    function look(event) {
      stage.current?.querySelectorAll('.agent-face').forEach((face) => {
        const box = face.getBoundingClientRect();
        const dx = event.clientX - (box.left + box.width / 2);
        const dy = event.clientY - (box.top + box.height / 2);
        const distance = Math.hypot(dx, dy) || 1;
        face.style.setProperty('--look-x', `${(dx / distance) * 5}px`);
        face.style.setProperty('--look-y', `${(dy / distance) * 4}px`);
      });
    }

    window.addEventListener('pointermove', look);
    return () => window.removeEventListener('pointermove', look);
  }, []);

  return (
    <div ref={stage} className="agent-stage" role="group" aria-label="Choose a sample agent">
      <p className="agent-note agent-title">Sample agents with made-up records</p>
      {AGENTS.map((agent) => {
        const selected = selectedId === agent.id;
        let mood = 'idle';
        if (selected && loading) mood = 'thinking';
        else if (selected && String(result?.agentId) === agent.id) {
          mood = MOUTHS[result.decision] ? result.decision : 'idle';
        }

        const line = agent.lines[mood];
        const speech = typeof line === 'function' ? line(result.amount) : line;

        return (
          <button
            key={agent.id}
            type="button"
            className={`agent-card ${selected ? 'selected' : ''} ${mood}`}
            style={{ '--agent': agent.color }}
            aria-pressed={selected}
            disabled={loading}
            onClick={() => onSelect(agent.id)}
          >
            <span className={`agent-bubble ${selected ? 'show' : ''}`} key={mood}>
              {speech}
            </span>
            <Face agent={agent} mood={mood} />
            <strong>{agent.name} #{agent.id}</strong>
            <span>{agent.fact}</span>
          </button>
        );
      })}
      <p className="agent-note">Speech bubbles are character lines, not SERV’s reasons.</p>
    </div>
  );
}