import { lazy, Suspense } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useParams,
} from 'react-router-dom';

import Navbar from './components/Navbar';

const Home = lazy(() => import('./pages/Home'));
const Agents = lazy(() => import('./pages/Agents'));
const TrustChecker = lazy(() => import('./pages/TrustChecker'));
const Documentation = lazy(() => import('./pages/Documentation'));
const CreditDemo = lazy(() => import('./pages/CreditDemo'));

function AgentRedirect() {
  const { agentId } = useParams();

  return (
    <Navigate
      to={`/trust-checker?agent=${encodeURIComponent(agentId)}`}
      replace
    />
  );
}

function PageLoading() {
  return (
    <main className="page">
      <div className="container">
        <div className="result-card loading-card" role="status" aria-live="polite">
          <span className="loading-dot" aria-hidden="true" />
          <div>
            <h2>Loading page</h2>
            <p>Fetching the page bundle.</p>
          </div>
        </div>
      </div>
    </main>
  );
}

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <Navbar />

        <Suspense fallback={<PageLoading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/agents" element={<Agents />} />
            <Route path="/agents/:agentId" element={<AgentRedirect />} />
            <Route path="/trust-checker" element={<TrustChecker />} />
            <Route path="/credit" element={<CreditDemo />} />
            <Route path="/documentation" element={<Documentation />} />
          </Routes>
        </Suspense>
      </div>
    </BrowserRouter>
  );
}

export default App;
