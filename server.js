// TrustWork / WINPY Photobooth — backend
// Handles: (1) original photo upload, (2) final framed "print" image
// Both are dummy-saved to disk for now — swap saveToDisk() for a DB/S3 call later.

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Increase body size limit to accept base64 canvas images for the "print" step
app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(UPLOAD_DIR));

// ---------- filename helper: hotelname-YYYYMMDD-HHmmss.jpg ----------
function buildFilename(hotel, suffix) {
  const safeHotel = (hotel || 'demo').toLowerCase().replace(/[^a-z0-9]/g, '');
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const tag = suffix ? `-${suffix}` : '';
  return `${safeHotel}-${date}-${time}${tag}.jpg`;
}

// ---------- 1) Original photo upload (from gallery) ----------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const hotel = req.query.hotel || req.body.hotel || 'demo';
    cb(null, buildFilename(hotel, 'original'));
  }
});
const upload = multer({ storage, limits: { fileSize: 12 * 1024 * 1024 } });

app.post('/api/upload', upload.single('photo'), (req, res) => {
  if (!req.file) return res.status(400).json({ ok: false, error: 'No photo received' });
  // ---- DUMMY SAVE ----
  // TODO: once DB is added, insert a row here: { hotel, filename, uploadedAt, consentGiven: false }
  res.json({
    ok: true,
    filename: req.file.filename,
    url: `/uploads/${req.file.filename}`
  });
});

// ---------- 2) Final framed image, saved on "Print" ----------
app.post('/api/print', (req, res) => {
  const { hotel, imageDataUrl } = req.body || {};
  if (!imageDataUrl) return res.status(400).json({ ok: false, error: 'No image data received' });

  const base64Data = imageDataUrl.replace(/^data:image\/\w+;base64,/, '');
  const filename = buildFilename(hotel, 'print');
  const filepath = path.join(UPLOAD_DIR, filename);

  fs.writeFile(filepath, base64Data, 'base64', (err) => {
    if (err) return res.status(500).json({ ok: false, error: 'Save failed' });
    // ---- DUMMY SAVE ----
    // TODO: once DB is added, insert a row here: { hotel, filename, printedAt }
    res.json({ ok: true, filename, url: `/uploads/${filename}` });
  });
});

app.listen(PORT, () => {
  console.log(`WINPY Photobooth server running at http://localhost:${PORT}`);
  console.log(`Try:  http://localhost:${PORT}/?hotel=itc`);
});
