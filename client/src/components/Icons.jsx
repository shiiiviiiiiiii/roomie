// One small stroke-icon set, drawn on a 24px grid.
const icon = (children) => function Icon({ size = 20, ...rest }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}
    >
      {children}
    </svg>
  );
};

export const IconSearch = icon(<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>);
export const IconHeart = icon(<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" />);
export const IconBell = icon(<><path d="M6 10a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z" /><path d="M10 19.5a2.2 2.2 0 0 0 4 0" /></>);
export const IconChat = icon(<path d="M4 5h16v11H9.5L5 20v-4H4Z" />);
export const IconCalendar = icon(<><path d="M4 6h16v14H4ZM4 10.5h16M8 3.5V7M16 3.5V7" /></>);
export const IconFlag = icon(<path d="M5 21V4h13l-2.5 4.5L18 13H5" />);
export const IconCheck = icon(<path d="m5 12.5 4.5 4.5L19 7.5" />);
export const IconAlert = icon(<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.8v5M12 16v.1" /></>);
export const IconClose = icon(<path d="m6 6 12 12M18 6 6 18" />);
export const IconMenu = icon(<path d="M4 8h16M4 16h16" />);
export const IconPlus = icon(<path d="M12 5v14M5 12h14" />);
export const IconArrow = icon(<path d="M5 12h14M13 6l6 6-6 6" />);
export const IconBack = icon(<path d="M19 12H5M11 6l-6 6 6 6" />);
export const IconPin = icon(<><path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.200-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></>);
export const IconFilter = icon(<path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 4.800v4.400M9 14.800v4.400" />);
export const IconTrash = icon(<path d="M5 7h14M9.500 7V4.500h5V7M7 7l.8 12.500h8.400L17 7" />);
export const IconSend = icon(<path d="M5 12 4 4.500 20.500 12 4 19.500 5 12Zm0 0h7" />);
export const IconPhoto = icon(<><path d="M4 5h16v14H4Z" /><circle cx="9" cy="10" r="1.600" /><path d="m4.500 18 5-4.500 3 2.500 3.500-4 4 4" /></>);
export const IconHome = icon(<path d="M4 11 12 4.500 20 11v9H4ZM10 20v-5.500h4V20" />);

export function GoogleMark({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#4285F4" d="M45.100 24.500c0-1.600-.1-3.100-.4-4.500H24v8.500h11.800a10.100 10.100 0 0 1-4.400 6.600v5.500h7.100c4.200-3.800 6.600-9.500 6.600-16.100Z" />
      <path fill="#34A853" d="M24 46c5.900 0 10.900-2 14.500-5.400l-7.100-5.500c-2 1.300-4.500 2.100-7.400 2.100-5.700 0-10.500-3.900-12.300-9H4.400v5.700A22 22 0 0 0 24 46Z" />
      <path fill="#FBBC05" d="M11.700 28.200a13.200 13.200 0 0 1 0-8.400v-5.700H4.400a22 22 0 0 0 0 19.800l7.300-5.700Z" />
      <path fill="#EA4335" d="M24 10.800c3.200 0 6.100 1.100 8.400 3.300l6.300-6.300A22 22 0 0 0 4.400 14.100l7.300 5.700c1.800-5.200 6.600-9 12.300-9Z" />
    </svg>
  );
}
