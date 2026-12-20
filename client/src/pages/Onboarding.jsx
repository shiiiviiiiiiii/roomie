import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useTitle } from '../lib/useTitle';
import { useAuth } from '../context/AuthContext';
import ProfilePhotoPicker from '../components/ProfilePhotoPicker';
import { Alert, Avatar, Field } from '../components/ui';

// First-run profile for new accounts. The photo is required.
export default function Onboarding() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: user.name || '', phone: user.phone || '', occupation: user.occupation || '', bio: user.bio || '',
  });
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useTitle('Set up your profile');

  const bind = (k) => ({ value: form[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) });

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Add your name.'); return; }
    if (!avatarUrl) { setError('Add a profile photo to continue. You can upload one or take a selfie.'); return; }
    setSaving(true); setError('');
    try {
      const { user: u } = await api('/api/auth/me', {
        method: 'PATCH',
        body: {
          name: form.name.trim(),
          phone: form.phone.trim() || null,
          occupation: form.occupation.trim() || null,
          bio: form.bio.trim() || null,
          avatar_url: avatarUrl,
          profile_completed: true,
        },
      });
      setUser(u);
      navigate('/');
    } catch (err) { setError(err.message); setSaving(false); }
  };

  return (
    <div className="auth onboarding">
      <div className="auth-side">
        <p>Flatmates like to know who is moving in.</p>
        <div className="profile-card" aria-label="Profile preview">
          <Avatar name={form.name} src={avatarUrl} size="lg" />
          <h2>{form.name || 'Your name'}</h2>
          <p>{form.occupation || 'Your occupation'}</p>
          <p className="bio">{form.bio || 'A few lines about you will appear here.'}</p>
        </div>
      </div>
      <div className="auth-main">
        <div className="auth-card">
          <h1>Set up your profile</h1>
          <p>Only your name and photo are required.</p>
          <form className="form" onSubmit={save} noValidate>
            <ProfilePhotoPicker name={form.name} url={avatarUrl} onSave={(url) => { setAvatarUrl(url); setError(''); }} />
            <Field label="Full name"><input className="input" autoComplete="name" maxLength={100} {...bind('name')} /></Field>
            <div className="form-row">
              <Field label="Phone (optional)"><input className="input" type="tel" autoComplete="tel" placeholder="+91" maxLength={20} {...bind('phone')} /></Field>
              <Field label="Job (optional)"><input className="input" autoComplete="organization-title" maxLength={100} {...bind('occupation')} /></Field>
            </div>
            <Field label="About you (optional)"><textarea className="textarea" maxLength={2000} placeholder="Work hours, habits, what you're looking for…" {...bind('bio')} /></Field>
            {error && <Alert>{error}</Alert>}
            <button className="btn btn-block" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save and continue'}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
