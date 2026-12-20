import { Link } from 'react-router-dom';
import { CITIES } from '../../lib/format';
import { COFFEE_LABEL, COFFEE_URL } from '../../lib/config';
import { openCookieSettings } from '../../lib/consent';
import { LogoMark } from '../FloorPlan';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-about">
          <span className="logo"><LogoMark /> Roomie</span>
          <p>Rooms and flatmates across India, posted by real people.</p>
          {COFFEE_URL && <a href={COFFEE_URL} target="_blank" rel="noopener noreferrer">{COFFEE_LABEL}</a>}
        </div>
        <nav aria-label="Cities">
          <h2>Cities</h2>
          {CITIES.map((c) => <Link key={c} to={`/search?city=${encodeURIComponent(c)}`}>{c}</Link>)}
        </nav>
        <nav aria-label="Legal">
          <h2>Legal</h2>
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/cookies">Cookies</Link>
          <button type="button" onClick={openCookieSettings}>Cookie settings</button>
        </nav>
      </div>
    </footer>
  );
}
