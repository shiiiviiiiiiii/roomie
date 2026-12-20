// The visitor's IP address, used for rate limiting.
//
// Netlify sets x-nf-client-connection-ip itself. The first x-forwarded-for entry
// is whatever the caller sent, so trusting it first would let anyone dodge the
// limits by inventing a new address for each request.
function clientIp(headers = {}) {
  const direct = headers['x-nf-client-connection-ip'];
  if (typeof direct === 'string' && direct.trim()) return direct.trim();
  const hops = String(headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean);
  return hops.at(-1) || '127.0.0.1'; // the last hop was added by the nearest proxy
}

module.exports = { clientIp };
