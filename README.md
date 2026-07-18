# WINPY Photobooth — TrustWork

QR-triggered, subdomain-branded photobooth. Guest scans a QR code specific to
a client (e.g. `itc.trustwork.com`), lands on a branded page, uploads a photo,
picks a themed frame, and "prints" it — currently a dummy save to disk
(`/uploads`), ready to swap for a real database later.

## Run it locally (Ubuntu, same pattern as your Odoo/WordPress setup)

```bash
cd photobooth
npm install
node server.js
```

Then open:
```
http://localhost:3000/?hotel=itc
http://localhost:3000/?hotel=ashoka
http://localhost:3000/?hotel=cisco
```
The `?hotel=` query param simulates the subdomain for local testing — on the
live site, the subdomain itself (e.g. `itc.trustwork.com`) is detected
automatically, no query param needed.

## How hotel/client branding works

The frontend reads `window.location.hostname`:
- `itc.trustwork.com` → shows "ITC"
- `ashoka.trustwork.com` → shows "Ashoka"
- Falls back to the `?hotel=` query param when testing on `localhost`

Known display names are mapped in `public/index.html` under `KNOWN_NAMES` —
add new clients there as you onboard them (otherwise it just capitalizes
whatever subdomain it sees, e.g. `minda` → "Minda").

## File naming convention (dummy save)

Saved into `/uploads`:
- Original upload: `hotelname-YYYYMMDD-HHmmss-original.jpg`
- Final printed/framed version: `hotelname-YYYYMMDD-HHmmss-print.jpg`

This lets you track photos per hotel just from the filename until a database
is added.

## Where to plug in a database later

Both save points are marked `// ---- DUMMY SAVE ----` in `server.js`:
- `POST /api/upload` — right after the original photo is written to disk
- `POST /api/print` — right after the final framed image is written to disk

Replace those with an `INSERT` into your DB (hotel, filename, timestamp,
and — once you add it — the consent flag you mentioned).

## Deploying to your real subdomains (itc.trustwork.com etc.)

1. Deploy this Node app to your VPS (same server your other client sites run on).
2. Add a wildcard DNS record in GoDaddy: `A  *  <your VPS IP>` (see earlier
   subdomain setup) — this makes any `*.trustwork.com` reach your server.
3. On the server, use one nginx config (not one per client, since this is a
   single app that reads the subdomain itself):

```nginx
server {
    server_name *.trustwork.com;
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
    }
}
```

4. Generate a QR code per client pointing to their subdomain
   (e.g. `https://itc.trustwork.com`) — any free QR generator works, since
   it's just a URL.

## Still to add (flagged in your requirements, not built yet)

- Consent checkbox after upload (you mentioned adding this later)
- Real database instead of filesystem dummy-save
- Camera capture option (currently gallery upload only, as requested)
