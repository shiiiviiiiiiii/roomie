import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { HeroPlan } from './FloorPlan';
import { GoogleMark } from './Icons';
import { Alert } from './ui';

// Shared shell for login and signup: Google button, form, error and busy state.
export default function AuthLayout({ title, intro, aside, submitLabel, onSubmit, footer, children }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const run = async (action) => {
    setError(''); setBusy(true);
    try {
      const profile = await action();
      navigate(profile && profile.profile_completed === false ? '/welcome' : '/');
    }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="auth">
      <div className="auth-side">
        <p>{aside}</p>
        <HeroPlan interactive={false} />
      </div>
      <div className="auth-main">
        <div className="auth-card">
          <h1>{title}</h1>
          <p>{intro}</p>
          {error && <Alert>{error}</Alert>}
          <button className="btn btn-outline btn-block" type="button" onClick={() => run(loginWithGoogle)} disabled={busy}>
            <GoogleMark /> Continue with Google
          </button>
          <div className="or-divider">or</div>
          <form className="form" onSubmit={(e) => { e.preventDefault(); run(onSubmit); }}>
            {children}
            <button className="btn btn-block" type="submit" disabled={busy}>{submitLabel}</button>
          </form>
          <p className="auth-switch">{footer}</p>
        </div>
      </div>
    </div>
  );
}
