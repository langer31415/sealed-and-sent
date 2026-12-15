# Sealed & Sent

Free invitation maker with PDF and image download, plus digital invitations with an envelope reveal and online RSVP tracking. No accounts, no ads, no tracking.

## Pages
- `/` is the invitation maker, with six original templates and eight colours. It exports a 5×7 or A5 PDF, US Letter or A4 sheets with two cards and crop marks, or a PNG image. Everything runs in the browser.
- `/manage.html#<eventId>.<adminKey>` is the host dashboard, with the RSVP tracker, guest list, personal links, invitation editor, CSV export, closing RSVPs and deleting the event.
  It also opens WhatsApp with a ready-written invitation or reminder for each party.
- `/invite.html?e=<eventId>&g=<guestId>` is a guest's personal invitation, with the envelope, the card, the RSVP form and an add-to-calendar button.
- `/terms.html` and `/privacy.html` are templates. Fill in the blanks; see `LEGAL-CHECKLIST.md`.

## How it works
- `lib/core.mjs` holds all the API logic: validation, secret keys, retention and deletion. It doesn't depend on any particular storage.
- `netlify/functions/api.mjs` serves `/api/*` in production, backed by Netlify Blobs, so you don't need a database.
- `netlify/functions/cleanup.mjs` runs daily and erases events past their retention period.
- WhatsApp uses plain `https://wa.me/` click-to-chat links, so there is no API key, and the host presses send. Numbers need a country code. The host can edit the wording.
- `dev-server.mjs` runs the same API locally, with a JSON file as the store.

## Run locally
```
node dev-server.mjs
```
Then open http://localhost:8787. Run the tests with `npm test`.

## Deploy (Netlify free tier)
1. Push this folder to a Git repository, or use `netlify deploy`.
2. In Netlify, create a site from it. The settings come from `netlify.toml`: publish `public`, functions `netlify/functions`.
3. Netlify Blobs needs no setup.
4. Add your own domain under Domain settings.
