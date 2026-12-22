import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <Link to="/" className="logo">
            <span className="logo-icon">
              <ShieldCheck size={17} />
            </span>
            <span>
              Agent<span>Credit</span>
            </span>
          </Link>
          <p className="footer-note">
            Testnet MVP. The underwriting endpoint is implemented; trusted
            records and authentication are next. Kite integration is planned,
            not built.
          </p>
        </div>

        <nav className="footer-links" aria-label="Footer">
          <Link to="/">Home</Link>
          <Link to="/agents">Agents</Link>
          <Link to="/trust-checker">Trust Checker</Link>
          <Link to="/credit">Credit Demo</Link>
          <Link to="/documentation">Documentation</Link>
        </nav>
      </div>
    </footer>
  );
}

export default SiteFooter;
