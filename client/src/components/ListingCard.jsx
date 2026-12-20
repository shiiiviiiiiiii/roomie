import { Link } from 'react-router-dom';
import { inr, ROOM_TYPE_LABELS, FURNISHING_LABELS } from '../lib/format';
import { thumb } from '../lib/img';
import { IconHeart } from './Icons';
import { PlanGlyph } from './FloorPlan';

export function ListingPhoto({ listing, index = 0, ...rest }) {
  const src = listing.images && listing.images[index];
  if (src) return <img src={thumb(src, 800)} alt="" loading="lazy" {...rest} />;
  return <div className="photo-blank"><PlanGlyph bhk={listing.bhk} size={96} /></div>;
}

export default function ListingCard({ listing, onToggleSave, preview }) {
  const body = (
    <>
      <div className="listing-photo"><ListingPhoto listing={listing} /></div>
      <div className="listing-price">{listing.rent ? inr(listing.rent) : '₹—'}<small> a month</small></div>
      <h3 className="listing-title">{listing.title}</h3>
      <p className="listing-place">{[listing.area, listing.city].filter(Boolean).join(', ')}</p>
      <p className="listing-facts">
        <PlanGlyph bhk={listing.bhk} size={24} />
        <span>{[listing.bhk, ROOM_TYPE_LABELS[listing.room_type], FURNISHING_LABELS[listing.furnishing]].filter(Boolean).join(' · ')}</span>
      </p>
    </>
  );
  if (preview) return <div className="listing">{body}</div>;
  return (
    <article className="listing">
      <Link to={`/listing/${listing.id}`} className="listing-link">{body}</Link>
      {onToggleSave && (
        <button
          type="button"
          className="save-btn"
          aria-pressed={!!listing.is_saved}
          aria-label={listing.is_saved ? `Remove ${listing.title} from saved` : `Save ${listing.title}`}
          onClick={() => onToggleSave(listing)}
        >
          <IconHeart />
        </button>
      )}
    </article>
  );
}

export function ListingGridSkeleton({ count = 8 }) {
  return (
    <div className="listing-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="listing skeleton">
          <div className="listing-photo" /><div className="sk-line w40" /><div className="sk-line" /><div className="sk-line w60" />
        </div>
      ))}
    </div>
  );
}
