import { lazy, Suspense, useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { inr, ROOM_TYPE_LABELS, FURNISHING_LABELS, TENANT_LABELS, timeAgo, formatDate } from '../lib/format';
import { thumb } from '../lib/img';
import { useTitle } from '../lib/useTitle';
import { useToggleSave } from '../lib/useToggleSave';
import { useAuth } from '../context/AuthContext';
import { useFeedback } from '../context/FeedbackContext';
import { ListingPhoto } from '../components/ListingCard';
import { PlanGlyph } from '../components/FloorPlan';
import { IconChat, IconCheck, IconFlag, IconHeart, IconPin, IconTrash } from '../components/Icons';
import { Alert, Avatar, EmptyState, Field, Loading } from '../components/ui';

const MapView = lazy(() => import('../components/MapView'));

const REPORT_REASONS = ['Spam or scam', 'Wrong details', 'Already rented', 'Inappropriate content', 'Other'];

function Gallery({ listing }) {
  const [photo, setPhoto] = useState(0);
  const images = listing.images || [];
  return (
    <div className={`gallery ${images.length > 1 ? 'has-side' : ''}`}>
      <div className="gallery-main">
        {images.length > 0
          ? <img src={thumb(images[photo], 1400)} alt={`${listing.title}, photo ${photo + 1} of ${images.length}`} />
          : <ListingPhoto listing={listing} />}
      </div>
      {images.length > 1 && (
        <div className={`gallery-side ${images.length > 4 ? 'many' : ''}`}>
          {images.map((src, i) => (
            <button key={src} type="button" aria-label={`Show photo ${i + 1}`} aria-current={i === photo} onClick={() => setPhoto(i)}>
              <img src={thumb(src, 400)} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ListingDetail() {
  const { id } = useParams();
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [visitNote, setVisitNote] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [notice, setNotice] = useState('');
  const { user } = useAuth();
  const { toast, confirm } = useFeedback();
  const navigate = useNavigate();
  const toggleSave = useToggleSave((l, saved) => setListing((x) => ({ ...x, is_saved: saved })));
  useTitle(listing?.title);

  useEffect(() => {
    setLoading(true); setError('');
    api(`/api/listings/${id}`).then((d) => setListing(d.listing)).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="container"><Loading /></div>;
  if (error) {
    return (
      <div className="container page">
        <EmptyState title="Listing not found" action={<Link to="/search" className="btn">Back to search</Link>}>{error}</EmptyState>
      </div>
    );
  }

  const l = listing;
  const isMine = user && user.id === l.user_id;
  const isOwner = isMine || (user && user.role === 'admin');
  const needAuth = () => { if (!user) { navigate('/login'); return true; } return false; };

  const startChat = async () => {
    if (needAuth()) return;
    try {
      const { conversation } = await api('/api/conversations', { method: 'POST', body: { listing_id: l.id } });
      navigate(`/chats/${conversation.id}`);
    } catch (e) { toast(e.message, 'error'); }
  };

  const requestVisit = async (e) => {
    e.preventDefault();
    if (needAuth()) return;
    try {
      await api('/api/visits', { method: 'POST', body: { listing_id: l.id, scheduled_at: visitDate, note: visitNote } });
      setNotice('Visit requested. The owner has been notified and can confirm it.');
      setVisitDate(''); setVisitNote('');
    } catch (err) { toast(err.message, 'error'); }
  };

  const deleteListing = async () => {
    const ok = await confirm({
      title: 'Delete this listing?', body: `“${l.title}” will be removed permanently.`, confirmLabel: 'Delete listing', danger: true,
    });
    if (!ok) return;
    try {
      await api(`/api/listings/${l.id}`, { method: 'DELETE' });
      toast('Listing deleted');
      navigate('/dashboard');
    } catch (e) { toast(e.message, 'error'); }
  };

  const submitReport = async (e) => {
    e.preventDefault();
    if (needAuth()) return;
    try {
      await api(`/api/listings/${l.id}/report`, { method: 'POST', body: { reason: reportReason, details: reportDetails } });
      setShowReport(false); setReportDetails('');
      toast('Thanks. Our moderators will review this listing.');
    } catch (err) { toast(err.message, 'error'); }
  };

  return (
    <>
      <div className="container page">
        <Gallery key={l.id} listing={l} />
        <div className="detail">
          <div>
            <div className="detail-title">
              <h1>{l.title}</h1>
              <p><IconPin size={18} /> {l.area}, {l.city} · listed {timeAgo(l.created_at)}</p>
            </div>

            <dl className="facts">
              {l.bhk && (
                <div className="fact-size">
                  <PlanGlyph bhk={l.bhk} size={48} />
                  <div><dt>Size</dt><dd>{l.bhk}</dd></div>
                </div>
              )}
              <div><dt>Room type</dt><dd>{ROOM_TYPE_LABELS[l.room_type]}</dd></div>
              <div><dt>Furnishing</dt><dd>{FURNISHING_LABELS[l.furnishing]}</dd></div>
              <div><dt>Looking for</dt><dd>{TENANT_LABELS[l.tenant_preference]}</dd></div>
              {l.available_from && <div><dt>Available from</dt><dd>{formatDate(l.available_from)}</dd></div>}
            </dl>

            {l.description && <p className="prose">{l.description}</p>}

            {l.amenities && l.amenities.length > 0 && (
              <section className="detail-block">
                <h2>What's included</h2>
                <ul className="amenities">{l.amenities.map((a) => <li key={a}><IconCheck /> {a}</li>)}</ul>
              </section>
            )}

            <section className="detail-block">
              <h2>Location</h2>
              <Suspense fallback={<div className="map" />}>
                <MapView lat={l.lat} lng={l.lng} label={`${l.area}, ${l.city}`} />
              </Suspense>
            </section>

            {!isMine && (
              <section className="detail-block">
                <h2>Before you visit</h2>
                <ul className="know-list">
                  <li>Chat first. Genuine owners expect questions about flatmates, rules and bills.</li>
                  <li>Never pay a token amount or deposit before you have seen the place.</li>
                </ul>
              </section>
            )}
          </div>

          <aside className="panel booking" id="contact">
            <div className="booking-price">{inr(l.rent)}<small> a month</small></div>
            {l.deposit ? <p className="booking-deposit">{inr(l.deposit)} deposit</p> : null}
            <div className="person">
              <Avatar name={l.owner_name} src={l.owner_avatar} />
              <div>
                <Link to={`/u/${l.user_id}`} className="text-link">{l.owner_name || 'Roomie user'}</Link>
                <span>{isMine ? 'This is your listing' : 'Listed this room'}</span>
              </div>
            </div>

            {isMine ? (
              <div className="booking-actions">
                <Link to="/dashboard" className="btn btn-outline">Manage in dashboard</Link>
                <button className="btn btn-ghost" onClick={deleteListing}><IconTrash size={18} /> Delete</button>
              </div>
            ) : isOwner ? (
              <Link to="/admin" className="btn btn-outline btn-block">Open moderation</Link>
            ) : (
              <>
                <div className="booking-actions">
                  <button className="btn" onClick={startChat}><IconChat /> Chat with owner</button>
                  <button className="btn btn-outline" aria-pressed={!!l.is_saved} onClick={() => toggleSave(l)}>
                    <IconHeart /> {l.is_saved ? 'Saved' : 'Save'}
                  </button>
                </div>

                <form className="visit-form" onSubmit={requestVisit}>
                  <h3>Request a visit</h3>
                  {notice && <Alert kind="ok">{notice}</Alert>}
                  <Field label="Preferred date and time">
                    <input className="input" type="datetime-local" value={visitDate} onChange={(e) => setVisitDate(e.target.value)} required />
                  </Field>
                  <Field label="Note for the owner (optional)">
                    <input className="input" placeholder="Weekday evenings work best" value={visitNote} onChange={(e) => setVisitNote(e.target.value)} />
                  </Field>
                  <button className="btn btn-outline btn-block" type="submit">Request visit</button>
                </form>

                <div className="report">
                  <button type="button" aria-expanded={showReport} onClick={() => setShowReport(!showReport)}>
                    <IconFlag size={17} /> Report this listing
                  </button>
                  {showReport && (
                    <form className="report-form" onSubmit={submitReport}>
                      <Field label="What's wrong?">
                        <select className="select" value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
                          {REPORT_REASONS.map((r) => <option key={r}>{r}</option>)}
                        </select>
                      </Field>
                      <Field label="Details (optional)">
                        <textarea className="textarea" placeholder="Anything we should know?" value={reportDetails} onChange={(e) => setReportDetails(e.target.value)} />
                      </Field>
                      <button className="btn btn-danger" type="submit">Submit report</button>
                    </form>
                  )}
                </div>
              </>
            )}
          </aside>
        </div>
      </div>

      {!isOwner && (
        <div className="mobile-bar">
          <strong>{inr(l.rent)}<small> a month</small></strong>
          <button className="btn" onClick={startChat}><IconChat /> Chat</button>
        </div>
      )}
    </>
  );
}
