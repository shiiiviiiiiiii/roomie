import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  loadConsent,
  saveConsent,
  OPEN_COOKIE_SETTINGS_EVENT,
} from '../lib/consent';
import { Switch } from './ui';

const DESCRIPTIONS = {
  necessary: 'Required for the site to work — signing you in, remembering your session and keeping forms secure. Always on.',
  preferences: 'Remembers choices like your city filter and display settings between visits.',
  analytics: 'Helps us understand which pages are used so we can improve Roomie. No advertising use.',
  marketing: 'Used to show you relevant Roomie updates and offers on other sites.',
};

export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const dialogRef = useRef(null);
  const [prefs, setPrefs] = useState({ preferences: false, analytics: false, marketing: false });

  useEffect(() => {
    // First visit (no stored consent) → show the banner.
    if (!loadConsent()) setShowBanner(true);
    const open = () => {
      const stored = loadConsent();
      if (stored) setPrefs({ preferences: stored.preferences, analytics: stored.analytics, marketing: stored.marketing });
      setShowBanner(false);
      setShowModal(true);
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, open);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, open);
  }, []);

  const choose = (choices) => {
    saveConsent(choices);
    setShowBanner(false);
    setShowModal(false);
  };

  const acceptAll = () => choose({ preferences: true, analytics: true, marketing: true });
  const rejectNonEssential = () => choose({ preferences: false, analytics: false, marketing: false });
  const saveChoices = () => choose(prefs);

  useEffect(() => {
    if (showModal && dialogRef.current) dialogRef.current.showModal();
  }, [showModal]);

  return (
    <>
      {showBanner && !showModal && (
        <div className="cookie-banner" role="region" aria-label="Cookie consent">
          <p>
            <strong>We use cookies.</strong> Necessary ones keep Roomie working. With your permission
            we&apos;d also use preferences, analytics and marketing cookies.{' '}
            <Link to="/cookies">Cookie Policy</Link>
          </p>
          <div className="cookie-actions">
            <button className="btn btn-sm" onClick={acceptAll}>Accept all</button>
            <button className="btn btn-sm" onClick={rejectNonEssential}>Reject non-essential</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowModal(true)}>Customise</button>
          </div>
        </div>
      )}

      {showModal && (
        <dialog
          ref={dialogRef}
          className="dialog"
          aria-labelledby="cookie-title"
          onCancel={(e) => { e.preventDefault(); setShowModal(false); }}
          onClick={(e) => { if (e.target === dialogRef.current) setShowModal(false); }}
        >
          <div className="dialog-body">
            <h2 id="cookie-title">Cookie preferences</h2>
            <p className="muted">
              Choose which cookies Roomie may use. You can change your mind at any time
              from the &ldquo;Cookie settings&rdquo; link in the footer.
            </p>
            <Switch label="Necessary" description={DESCRIPTIONS.necessary} checked disabled onChange={() => {}} />
            {['preferences', 'analytics', 'marketing'].map((key) => (
              <Switch
                key={key}
                label={key[0].toUpperCase() + key.slice(1)}
                description={DESCRIPTIONS[key]}
                checked={prefs[key]}
                onChange={(v) => setPrefs((p) => ({ ...p, [key]: v }))}
              />
            ))}
            <div className="dialog-actions">
              <button className="btn btn-outline" onClick={rejectNonEssential}>Reject non-essential</button>
              <button className="btn btn-outline" onClick={acceptAll}>Accept all</button>
              <button className="btn" onClick={saveChoices}>Save choices</button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
