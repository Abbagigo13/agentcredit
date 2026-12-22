import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ShieldCheck, Search, Menu, X } from 'lucide-react';

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') setMenuOpen(false);
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <nav className="navbar" aria-label="Primary">
      <div className="nav-inner">
        <Link to="/" className="logo" onClick={closeMenu}>
          <div className="logo-icon" aria-hidden="true">
            <ShieldCheck size={19} />
          </div>

          <span>
            Agent<span>Credit</span>
          </span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <div
          id="primary-navigation"
          className={`nav-links${menuOpen ? ' open' : ''}`}
        >
          <NavLink
            to="/"
            end
            onClick={closeMenu}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            Home
          </NavLink>

          <NavLink
            to="/agents"
            onClick={closeMenu}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            Agents
          </NavLink>

          <NavLink
            to="/trust-checker"
            onClick={closeMenu}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            Trust Checker
          </NavLink>

          <NavLink
            to="/credit"
            onClick={closeMenu}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            Credit Demo
          </NavLink>

          <NavLink
            to="/documentation"
            onClick={closeMenu}
            className={({ isActive }) => (isActive ? 'active' : '')}
          >
            Documentation
          </NavLink>
        </div>

        <Link to="/trust-checker" className="nav-button" onClick={closeMenu}>
          <Search size={16} aria-hidden="true" />
          Check Agent
        </Link>
      </div>
    </nav>
  );
}

export default Navbar;
