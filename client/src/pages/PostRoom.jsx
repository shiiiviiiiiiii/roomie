import { lazy, Suspense, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import {
  CITIES, BHK_OPTIONS, ROOM_TYPE_LABELS, FURNISHING_LABELS, TENANT_LABELS, AMENITY_OPTIONS, inr, formatDate,
} from '../lib/format';
import { thumb } from '../lib/img';
import { useTitle } from '../lib/useTitle';
import ListingCard from '../components/ListingCard';
import { IconClose, IconPhoto } from '../components/Icons';
import { Alert, ChipGroup, Field, Loading } from '../components/ui';

const LocationPicker = lazy(() => import('../components/LocationPicker'));

const STEPS = ['Basics', 'Rent & terms', 'Details', 'Photos', 'Review'];
const MAX_PHOTOS = 8;

export default function PostRoom() {
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const navigate = useNavigate();
  useTitle('Post a room');

  const [form, setForm] = useState({
    title: '', city: CITIES[0], area: '', address: '',
    room_type: 'private_room', bhk: '1BHK',
    rent: '', deposit: '', furnishing: 'furnished',
    tenant_preference: 'any', available_from: '',
    description: '', amenities: [], images: [], lat: null, lng: null,
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const input = (k, props = {}) => (
    <input className="input" value={form[k]} onChange={(e) => set(k, e.target.value)} {...props} />
  );
  const toggleAmenity = (a) => setForm((f) => ({
    ...f, amenities: f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a],
  }));

  const stepError = () => {
    if (step === 0 && !form.title.trim()) return 'Add a title for your listing.';
    if (step === 0 && !form.area.trim()) return 'Add the area or locality.';
    if (step === 0 && form.lat == null) return 'Drop a pin on the map so flatmates can find your area.';
    if (step === 1 && !(Number(form.rent) > 0)) return 'Add the monthly rent.';
    if (step === 3 && !form.images.length) return 'Add at least one photo. Listings need one to be published.';
    return '';
  };

  const next = (e) => {
    e.preventDefault();
    const problem = stepError();
    setError(problem);
    if (problem) return;
    if (step === STEPS.length - 1) publish();
    else setStep(step + 1);
  };
  const goTo = (i) => { setError(''); setStep(i); };

  const uploadPhotos = async (files) => {
    if (!files.length) return;
    setUploading(true); setError('');
    try {
      const fd = new FormData();
      [...files].slice(0, MAX_PHOTOS).forEach((f) => fd.append('images', f));
      const { urls } = await api('/api/upload', { method: 'POST', formData: fd });
      setForm((f) => ({ ...f, images: [...f.images, ...urls].slice(0, MAX_PHOTOS) }));
    } catch (e) { setError(e.message); }
    finally { setUploading(false); }
  };

  const publish = async () => {
    setSaving(true); setError('');
    try {
      const { listing } = await api('/api/listings', {
        method: 'POST',
        body: { ...form, rent: Number(form.rent), deposit: form.deposit ? Number(form.deposit) : null },
      });
      navigate(`/listing/${listing.id}`);
    } catch (e) { setError(e.message); setSaving(false); }
  };

  const summary = [
    ['Location', `${form.area}, ${form.city}`],
    ['Rent', form.rent ? `${inr(form.rent)} a month` : '—'],
    ['Deposit', form.deposit ? inr(form.deposit) : 'None'],
    ['Offering', `${ROOM_TYPE_LABELS[form.room_type]}, ${form.bhk}`],
    ['Furnishing', FURNISHING_LABELS[form.furnishing]],
    ['Looking for', TENANT_LABELS[form.tenant_preference]],
    ['Available from', form.available_from ? formatDate(form.available_from) : 'Not set'],
    ['Amenities', form.amenities.join(', ') || 'None'],
    ['Photos', form.images.length],
  ];

  return (
    <div className="container page">
      <div className="page-head">
        <div>
          <h1>Post a room</h1>
          <p>It takes about two minutes. Your listing goes live immediately.</p>
        </div>
      </div>

      <div className="post">
        <form onSubmit={next} noValidate>
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s} className={i === step ? 'current' : i < step ? 'done' : ''}>
                <button type="button" disabled={i >= step} aria-current={i === step ? 'step' : undefined} aria-label={`Step ${i + 1}: ${s}`} onClick={() => goTo(i)}>
                  {i + 1}<span>. {s}</span>
                </button>
              </li>
            ))}
          </ol>

          <div className="form post-form">
            {step === 0 && (
              <>
                <Field label="Listing title">{input('title', { placeholder: 'Sunny private room in 2BHK, Koramangala', maxLength: 120 })}</Field>
                <div className="form-row">
                  <Field label="City">
                    <select className="select" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value, lat: null, lng: null }))}>
                      {CITIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </Field>
                  <Field label="Area or locality">{input('area', { placeholder: 'Koramangala 5th Block' })}</Field>
                </div>
                <Suspense fallback={<Loading label="Loading map" />}>
                  <LocationPicker
                    label="Pin on the map" city={form.city} lat={form.lat} lng={form.lng} note="People see a 600 m circle, not the exact spot."
                    onPick={(lat, lng) => { setForm((f) => ({ ...f, lat, lng })); setError(''); }}
                  />
                </Suspense>
                <Field label="Street address (optional)" hint="Private. Only you can see it; share it in chat when you're ready.">
                  {input('address', { placeholder: 'Flat, building, street' })}
                </Field>
                <ChipGroup label="What are you offering?" options={Object.entries(ROOM_TYPE_LABELS)} value={form.room_type} onChange={(v) => set('room_type', v)} />
                <ChipGroup label="Flat size" plans options={BHK_OPTIONS.map((b) => [b, b])} value={form.bhk} onChange={(v) => set('bhk', v)} />
              </>
            )}

            {step === 1 && (
              <>
                <div className="form-row">
                  <Field label="Monthly rent (₹)">{input('rent', { type: 'number', min: 1, inputMode: 'numeric', placeholder: '12000' })}</Field>
                  <Field label="Security deposit (₹, optional)">{input('deposit', { type: 'number', min: 0, inputMode: 'numeric', placeholder: '24000' })}</Field>
                </div>
                <ChipGroup label="Furnishing" options={Object.entries(FURNISHING_LABELS)} value={form.furnishing} onChange={(v) => set('furnishing', v)} />
                <ChipGroup label="Looking for" options={Object.entries(TENANT_LABELS)} value={form.tenant_preference} onChange={(v) => set('tenant_preference', v)} />
                <Field label="Available from (optional)">{input('available_from', { type: 'date' })}</Field>
              </>
            )}

            {step === 2 && (
              <>
                <Field label="Description">
                  <textarea
                    className="textarea" value={form.description} onChange={(e) => set('description', e.target.value)}
                    placeholder="What makes this place good? Light, commute, flatmates, house rules…"
                  />
                </Field>
                <ChipGroup label="Amenities" multiple options={AMENITY_OPTIONS.map((a) => [a, a])} value={form.amenities} onChange={toggleAmenity} />
              </>
            )}

            {step === 3 && (
              <>
                <label
                  className={`dropzone ${dragging ? 'over' : ''}`}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setDragging(false); uploadPhotos(e.dataTransfer.files); }}
                >
                  <input type="file" accept="image/*" multiple disabled={uploading} onChange={(e) => { uploadPhotos(e.target.files); e.target.value = ''; }} />
                  <IconPhoto size={34} />
                  <strong>{uploading ? 'Uploading…' : 'Add photos'}</strong>
                  <span>Drop them here or click to choose. Up to {MAX_PHOTOS}, 5 MB each.</span>
                </label>
                {form.images.length > 0 ? (
                  <div className="photo-grid">
                    {form.images.map((src, i) => (
                      <figure key={src}>
                        <img src={thumb(src, 400)} alt={`Photo ${i + 1}`} />
                        {i === 0 && <figcaption>Cover</figcaption>}
                        <button type="button" className="icon-btn" aria-label={`Remove photo ${i + 1}`} onClick={() => set('images', form.images.filter((x) => x !== src))}>
                          <IconClose size={17} />
                        </button>
                      </figure>
                    ))}
                  </div>
                ) : <p className="muted">At least one photo is needed. The first one is the cover.</p>}
              </>
            )}

            {step === 4 && (
              <>
                <h2>{form.title}</h2>
                <dl className="summary">
                  {summary.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
                </dl>
                {form.description && <p className="prose">{form.description}</p>}
              </>
            )}

            {error && <Alert>{error}</Alert>}
          </div>

          <div className="step-nav">
            <button type="button" className="btn btn-outline" disabled={step === 0} onClick={() => goTo(step - 1)}>Back</button>
            <button type="submit" className="btn" disabled={saving || uploading}>
              {step < STEPS.length - 1 ? 'Continue' : saving ? 'Publishing…' : 'Publish listing'}
            </button>
          </div>
        </form>

        <aside className="post-preview" aria-label="Preview">
          <p>How it will look in search</p>
          <ListingCard preview listing={{ ...form, title: form.title || 'Your listing title', area: form.area || 'Area' }} />
        </aside>
      </div>
    </div>
  );
}
