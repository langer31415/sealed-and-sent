# Legal checklist: Sealed & Sent

This is practical guidance, not legal advice. Before you launch publicly, especially if you plan to make money from the site, have a lawyer in your country review it.

## 1. Copying the features, not the brand (done in the code)

Copyright and trademark law protect a company's **expression and identity**. They don't protect the **idea** of a service. Digital invitations, envelope animations, RSVP tracking, meal choices and CSV export are common, unprotectable features.

| Fine to use (what this project does) | Keep away from |
|---|---|
| The same *kinds* of features | Their name, logo, colours used as a brand, domain or slogans |
| Your own original templates (all drawn in code in `public/render.js`) | Their card designs, illustrations, envelope liner artwork or photos |
| Your own wording on every page | Their marketing copy, help articles, terms or privacy text |
| Open-source fonts and libraries with permissive licences | Their fonts, if licensed, and their CSS or JavaScript files |
| Saying "an alternative to online invitation services" | Using their brand name in your ads, domain or SEO keywords in a way that suggests a connection |

The footer and the Terms already say the site is independent and not affiliated with any other invitation service.

## 2. Your own name: check it before you use it publicly

- "Sealed & Sent" is a placeholder. **I have not checked whether anyone else uses or has registered it.**
- Search the USPTO trademark database (tmsearch.uspto.gov), the UK IPO, EUIPO and plain Google for the name in classes 9, 35, 41 and 42 (software, online services, event services).
- Check that the domain and social media handles are available.
- If you want to own the brand, consider registering a trademark (in the US the fee is about US$350 per class).

## 3. Fill in the blanks in the Terms and Privacy pages

`public/terms.html` and `public/privacy.html` have highlighted `[blanks]` for:
- your name or company and postal address
- a contact email, and a copyright-agent email
- your governing law and court venue
- your liability cap
- the Netlify data region
- the "last updated" date

## 4. Running it as a business

- **Business entity:** an LLC or limited company separates your personal assets from the service's liabilities.
- **DMCA safe harbor (US):** because users post their own text, register a DMCA designated agent with the US Copyright Office (dmca.copyright.gov; about US$6, renewed every 3 years). Section 6 of the Terms already describes the notice process.
- **Taxes and payments:** only relevant once you charge anything, for example for premium templates.

## 5. Privacy compliance (most already built in)

- [x] Data minimisation: no accounts, no tracking, no analytics, no cookies.
- [x] Automatic deletion 12 months after the event date (`RETAIN_DAYS` in `lib/core.mjs`), by a daily job (`netlify/functions/cleanup.mjs`). After deploying, check that the job appears as scheduled in Netlify.
- [x] Hosts can delete everything, and removing a guest also erases their reply.
- [x] Guests see only their own invitation; dashboard keys are stored as SHA-256 hashes.
- [x] `Referrer-Policy: no-referrer` stops invitation links leaking to other sites.
- [ ] **Google Fonts and GDPR:** a German court fined a site for loading Google Fonts from Google's servers (LG München, 2022). If you serve EU users, self-host the fonts: download the .woff2 files (all are under the SIL Open Font License), put them in `public/fonts/`, replace the `@import` in `app.css` with `@font-face` rules, then remove the Google Fonts line from the privacy page and `fonts.googleapis.com`/`fonts.gstatic.com` from the CSP in `netlify.toml`. Do the same for jsPDF if you like (`npm i jspdf`, then copy `dist/jspdf.umd.min.js` into `public/`).
- [ ] Sign Netlify's Data Processing Agreement (available in the Netlify dashboard under team settings).
- [ ] If you add analytics, advertising or email sending later, update the privacy notice, and add a consent banner for any non-essential cookies.

## 6. Sending invitations by email (if you add it later)

Right now hosts send links themselves, so the service doesn't send any email. If you add sending:
- Follow the CAN-SPAM Act (US) and PECR/GDPR (UK/EU): identify the sender, include a physical address in non-personal or marketing mail, and never send marketing to guests.
- Send only the invitation the host asked for. Never add guests to your own mailing list.
- Use a reputable provider and set up SPF, DKIM and DMARC on your domain.

### WhatsApp

- The site only opens WhatsApp with a message written; the host sends it from their own account. No WhatsApp Business account or API is involved.
- Message only people you know and who would expect to hear from you. WhatsApp's terms don't allow bulk or automated messages from personal accounts, and it can ban accounts that send them.
- The buttons use the plain word "WhatsApp", with no logo. If you want the logo, follow Meta's brand guidelines, and don't suggest that WhatsApp endorses the site.
- Sending messages automatically would need the WhatsApp Business Platform, approved message templates, guest opt-in and, usually, per-message fees.

## 7. Third-party licences used

| Component | Licence | Requirement |
|---|---|---|
| jsPDF 2.5.1 | MIT | Keep its copyright notice; it's included in the minified file |
| Fraunces, Inter, Cormorant Garamond, Great Vibes, Josefin Sans, Abril Fatface | SIL Open Font License 1.1 | Free for commercial use; don't sell the fonts on their own |
| @netlify/blobs | MIT | None |
| Card templates and envelope artwork | Original, written for this project | Yours |

## 8. Accessibility

Accessibility laws such as the ADA (US), the European Accessibility Act (EU, from June 2025) and the Equality Act (UK) can apply to consumer web services. The site uses labelled inputs, keyboard-focusable controls, 44px touch targets, a reduced-motion mode, and alt text on the invitation card. Test it with a screen reader before you launch.
