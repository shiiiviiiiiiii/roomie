import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTitle } from '../lib/useTitle';
import AuthLayout from '../components/AuthLayout';
import { Alert, Field } from '../components/ui';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [reset, setReset] = useState(null); // { ok, text } after asking for a reset link
  const { login, resetPassword } = useAuth();
  useTitle('Log in');

  const forgot = async () => {
    if (!email.trim()) { setReset({ ok: false, text: 'Enter your email above first, then ask for the link again.' }); return; }
    try {
      await resetPassword(email);
      setReset({ ok: true, text: `If ${email.trim()} has an account, a reset link is on its way.` });
    } catch (e) { setReset({ ok: false, text: e.message }); }
  };

  return (
    <AuthLayout
      title="Welcome back"
      intro="Log in to manage your listings, chats and visits."
      aside="Your next room is in here somewhere."
      submitLabel="Log in"
      onSubmit={() => login(email, password)}
      footer={<>New to Roomie? <Link to="/signup" className="text-link">Create an account</Link></>}
    >
      <Field label="Email">
        <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Field>
      <Field label="Password">
        <input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </Field>
      <div><button type="button" className="text-link" onClick={forgot}>Forgot your password?</button></div>
      {reset && <Alert kind={reset.ok ? 'ok' : 'error'}>{reset.text}</Alert>}
    </AuthLayout>
  );
}
