import { Link } from 'react-router-dom';

// ---------------------------------------------------------------------------
// Roomie's signature: flats drawn as floor plans.
// <PlanGlyph bhk="2BHK" /> is the small symbol used next to a flat size;
// <HeroPlan /> is the large, clickable flat on the home page.
// ---------------------------------------------------------------------------

const bed = (x, y, w = 11, h = 15) => (
  <g key={`${x}-${y}`} className="plan-furniture">
    <rect x={x} y={y} width={w} height={h} rx="1.5" />
    <path d={`M${x} ${y + 5}h${w}`} />
  </g>
);

const GLYPHS = {
  '1RK': {
    walls: 'M26 56H8V8h48v48H40',
    door: 'M40 56V42a14 14 0 0 0-14 14',
    beds: [[13, 13]],
    extra: 'M42 8v12h14',
  },
  '1BHK': {
    walls: 'M38 56H8V8h48v48h-5M31 8v17M31 37v19',
    door: 'M51 56V43a13 13 0 0 0-13 13',
    beds: [[13, 13]],
    extra: 'M44 8v10h12',
  },
  '2BHK': {
    walls: 'M38 56H8V8h48v48h-5M31 8v8M31 26v12M31 48v8M8 32h23',
    door: 'M51 56V43a13 13 0 0 0-13 13',
    beds: [[12, 12], [12, 36]],
    extra: 'M44 8v10h12',
  },
  '3BHK': {
    walls: 'M38 56H8V8h48v48h-5M30 8v8M30 26v12M30 48v8M8 32h22M36 8v7M36 24v6h20',
    door: 'M51 56V43a13 13 0 0 0-13 13',
    beds: [[12, 12], [12, 36], [41, 11]],
    extra: '',
  },
};

export function PlanGlyph({ bhk, size = 28, className = '' }) {
  const g = GLYPHS[bhk] || GLYPHS['1RK'];
  const detailed = size >= 32; // furniture turns to mush at text size
  return (
    <svg className={`plan-glyph ${className}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path className="plan-walls" d={g.walls} />
      <path className="plan-door" d={g.door} />
      {detailed && g.beds.map(([x, y]) => bed(x, y))}
      {detailed && g.extra && <path className="plan-furniture" d={g.extra} />}
    </svg>
  );
}

export function LogoMark({ size = 26 }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 26 26" aria-hidden="true">
      <path d="M8 23H3V3h20v20h-1" strokeWidth="3.200" />
      <path d="M22 23V10A13 13 0 0 0 9 23" strokeWidth="2.200" />
    </svg>
  );
}

function Room({ to, className, label, sub, x, y, children }) {
  return (
    <Link to={to} className={`room ${className}`} aria-label={`${label}${sub ? `, ${sub}` : ''}`}>
      {children}
      <text className="room-label" x={x} y={y}>{label}</text>
      {sub && <text className="room-sub" x={x} y={y + 24}>{sub}</text>}
    </Link>
  );
}

// `from` maps a room type to a short "from ₹9k" string (or undefined).
export function HeroPlan({ from = {}, interactive = true }) {
  const content = (
    <>
      <g className="hero-walls">
        <path pathLength="1" d="M404 436H24V24h512v412h-34" />
        <path pathLength="1" d="M24 230h236" />
        <path pathLength="1" d="M260 24v78M260 160v142M260 360v76" />
        <path pathLength="1" d="M390 24v72M390 148v12h146" />
      </g>
      <g className="hero-lines">
        <path d="M502 436v-98a98 98 0 0 0-98 98" />
        <path d="M260 102h-54a56 56 0 0 0 54 58M260 360h-54a56 56 0 0 1 54-58" />
        <path d="M80 20v8M196 20v8M20 290v84M28 290v84M540 220v130M532 220v130" />
      </g>
    </>
  );
  const R = interactive ? Room : ({ className, children }) => <g className={`room ${className}`}>{children}</g>;
  return (
    <svg
      className={`hero-plan ${interactive ? 'is-interactive' : ''}`}
      viewBox="0 0 560 460"
      role={interactive ? 'group' : 'presentation'}
      aria-label={interactive ? 'Floor plan. Choose a room type to search' : undefined}
      aria-hidden={interactive ? undefined : true}
    >
      <R to="/search?room_type=entire_place" className="room-entire" label="Entire place" sub={from.entire_place} x={284} y={204}>
        <path className="room-floor" d="M260 24h276v412H260Z" />
        <g className="hero-furniture">
          <path d="M410 40h110v34H444v30h-34Z" /><circle cx="466" cy="57" r="8" /><circle cx="492" cy="57" r="8" />
          <rect x="286" y="290" width="38" height="112" rx="6" /><path d="M286 346h26M312 290v112" />
          <rect x="346" y="322" width="34" height="48" rx="3" />
          <circle cx="470" cy="282" r="25" /><path d="M456 246h28M456 318h28M434 268v28M506 268v28" />
        </g>
      </R>
      <R to="/search?room_type=private_room" className="room-private" label="Private room" sub={from.private_room} x={44} y={176}>
        <path className="room-floor" d="M24 24h236v206H24Z" />
        <g className="hero-furniture">
          <rect x="44" y="40" width="72" height="96" rx="5" /><rect x="54" y="48" width="52" height="20" rx="5" /><path d="M44 80h72" />
          <rect x="146" y="40" width="70" height="26" rx="2" /><circle cx="181" cy="82" r="10" />
        </g>
      </R>
      <R to="/search?room_type=shared_room" className="room-shared" label="Shared room" sub={from.shared_room} x={44} y={384}>
        <path className="room-floor" d="M24 230h236v206H24Z" />
        <g className="hero-furniture">
          <rect x="44" y="250" width="46" height="88" rx="5" /><rect x="51" y="257" width="32" height="17" rx="4" /><path d="M44 284h46" />
          <rect x="136" y="250" width="46" height="88" rx="5" /><rect x="143" y="257" width="32" height="17" rx="4" /><path d="M136 284h46" />
          <rect x="102" y="250" width="22" height="22" rx="2" />
        </g>
      </R>
      {content}
    </svg>
  );
}
