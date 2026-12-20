import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useTitle } from '../lib/useTitle';
import { useAuth } from '../context/AuthContext';
import { useFeedback } from '../context/FeedbackContext';
import ProfilePhotoPicker from '../components/ProfilePhotoPicker';
import { Alert, Avatar, Field, Loading, Switch } from '../components/ui';

const LocationPicker = lazy(() => import('../components/LocationPicker'));

export default function Profile() {
  const { user, setUser } = useAuth();
  const { toast } = useFeedback();
  const [form, setForm] = useState({
    name: user.name || '', phone: user.phone || '', occupation: user.occupation || '', bio: user.bio || '',
    alerts_enabled: user.alerts_enabled, alert_area: user.alert_area || '',
    alert_lat: user.alert_lat, alert_lng: user.alert_lng,
  });
  const [stats, setStats] = useState({});
  const [error, setError] = useState('');
  useTitle('Your profile');

  useEffect(() => {
    const count = (key, path, read) => api(path).then((d) => setStats((s) => ({ ...s, [key]: read(d) }))).catch(() => {});
    count('listings', '/api/listings?mine=1&limit=1', (d) => d.total);
    count('saved', '/api/listings/saved/mine', (d) => d.listings.length);
    count('chats', '/api/conversations', (d) => d.conversations.length);
  }, []);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const bind = (k) => ({ value: form[k], onChange: (e) => set({ [k]: e.target.value }) });
  const patchMe = async (body) => {
    const { user: u } = await api('/api/auth/me', { method: 'PATCH', body });
    setUser(u);
  };

  const submit = async (e) => {
    e.preventDefault(); setError('');
    const on = form.alerts_enabled;
    if (on && form.alert_lat == null) { setError('Drop a pin for your alert area, or turn new room alerts off.'); return; }
    try {
      await patchMe({
        name: form.name, phone: form.phone, occupation: form.occupation, bio: form.bio, alerts_enabled: on,
        alert_area: form.alert_area.trim() || null, alert_lat: on ? form.alert_lat : null, alert_lng: on ? form.alert_lng : null,
      });
      toast('Profile saved');
    } catch (err) { setError(err.message); }
  };

  const stat = (key, label, to) => (
    <Link to={to}><strong>{stats[key] ?? '–'}</strong> {label}</Link>
  );

  return (
    <div className="container page">
      <div className="page-head">
        <h1>Your profile</h1>
        <Link to={`/u/${user.id}`} className="text-link">See your public profile</Link>
      </div>
      <div className="profile">
        <aside className="profile-card" aria-label="Profile preview">
          <Avatar name={form.name} src={user.avatar_url} size="lg" />
          <h2>{form.name || 'Your name'}</h2>
          <p>{form.occupation || 'Add your occupation'}</p>
          <p className="bio">{form.bio || 'Add a few lines about yourself so flatmates know who they are talking to.'}</p>
          <div className="profile-stats">
            {stat('listings', 'listings', '/dashboard')}{stat('saved', 'saved', '/dashboard?tab=saved')}{stat('chats', 'chats', '/chats')}
          </div>
        </aside>
        <form className="form" onSubmit={submit}>
          {!user.avatar_url && <Alert kind="info">Add a profile photo. Owners reply faster when they can see who is asking.</Alert>}
          <ProfilePhotoPicker name={form.name} url={user.avatar_url} onSave={async (url) => { await patchMe({ avatar_url: url }); toast('Photo updated'); }} />
          <Field label="Full name"><input className="input" required autoComplete="name" maxLength={100} {...bind('name')} /></Field>
          <div className="form-row">
            <Field label="Phone"><input className="input" type="tel" autoComplete="tel" maxLength={20} {...bind('phone')} /></Field>
            <Field label="Occupation"><input className="input" maxLength={100} {...bind('occupation')} /></Field>
          </div>
          <Field label="About you">
            <textarea className="textarea" maxLength={2000} placeholder="Work hours, habits, what you're looking for…" {...bind('bio')} />
          </Field>
          <p className="field-hint">Signed in as {user.email}. Your email and phone are never shown to other people.</p>

          <section className="form form-section">
            <Switch
              label="New room alerts" description="Get an alert when a room is posted within 10 km of your pin."
              checked={form.alerts_enabled} onChange={(v) => set({ alerts_enabled: v })}
            />
            {form.alerts_enabled && (
              <Suspense fallback={<Loading label="Loading map" />}>
                <LocationPicker
                  label="Where are you looking?" lat={form.alert_lat} lng={form.alert_lng}
                  onPick={(lat, lng) => { set({ alert_lat: lat, alert_lng: lng }); setError(''); }}
                />
                <Field label="Name for this area (optional)">
                  <input className="input" placeholder="Gachibowli, Hyderabad" maxLength={120} {...bind('alert_area')} />
                </Field>
              </Suspense>
            )}
          </section>
          {error && <Alert>{error}</Alert>}
          <div><button className="btn" type="submit">Save profile</button></div>
        </form>
      </div>
    </div>
  );
}
