// Photos may only come from the hosts Roomie uploads to or seeds from. Any other
// address would let someone log the IP of everyone who views their listing.
const IMAGE_HOSTS = [
  'res.cloudinary.com',
  'images.unsplash.com',
  'picsum.photos',
  'storage.googleapis.com',
  'firebasestorage.googleapis.com',
];

function isAllowedImageUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && IMAGE_HOSTS.includes(url.host) && !url.username && !url.password;
  } catch {
    return false;
  }
}

module.exports = { isAllowedImageUrl, IMAGE_HOSTS };
