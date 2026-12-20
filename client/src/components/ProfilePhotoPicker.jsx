import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { Alert, Avatar } from './ui';

// Profile photo: upload one from the device or take a selfie. Calls
// onSave(url) with the uploaded photo's address.
export default function ProfilePhotoPicker({ name, url, onSave }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [cameraOn, setCameraOn] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileRef = useRef(null);

  const releaseCamera = () => {
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };
  const stopCamera = () => { releaseCamera(); setCameraOn(false); };
  useEffect(() => releaseCamera, []);

  useEffect(() => {
    if (!cameraOn) return;
    videoRef.current.srcObject = streamRef.current;
    videoRef.current.play().catch(() => {});
  }, [cameraOn]);

  const startCamera = async () => {
    setError('');
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      setCameraOn(true);
    } catch {
      setError('The camera is not available. Check the browser permission, or upload a photo instead.');
    }
  };

  const upload = async (file) => {
    setBusy(true); setError('');
    try {
      const fd = new FormData();
      fd.append('images', file);
      const { urls } = await api('/api/upload', { method: 'POST', formData: fd });
      if (!urls || !urls[0]) throw new Error('The photo did not upload. Please try again.');
      await onSave(urls[0]);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const onFile = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Choose an image file.'); return; }
    upload(file);
  };

  const capture = async () => {
    const video = videoRef.current;
    if (!video.videoWidth) { setError('The camera is still starting. Try again in a second.'); return; }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
    stopCamera();
    if (blob) upload(new File([blob], 'selfie.jpg', { type: 'image/jpeg' }));
    else setError('The photo could not be taken. Please try again.');
  };

  return (
    <div className="field" role="group" aria-label="Profile photo">
      <span className="field-label">Profile photo</span>
      <div className="photo-picker">
        <Avatar name={name} src={url} size="lg" />
        <div>
          <div className="chips">
            <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => fileRef.current.click()}>
              {busy ? 'Uploading…' : url ? 'Change photo' : 'Upload a photo'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" disabled={busy || cameraOn} onClick={startCamera}>Take a selfie</button>
          </div>
          <p className="field-hint">JPG, PNG, WebP or GIF, up to 5 MB.</p>
        </div>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={onFile} />
      </div>
      {cameraOn && (
        <div className="camera">
          <video ref={videoRef} autoPlay playsInline muted />
          <div className="chips">
            <button type="button" className="btn btn-sm" onClick={capture}>Take photo</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={stopCamera}>Cancel</button>
          </div>
        </div>
      )}
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
