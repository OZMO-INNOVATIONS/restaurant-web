# Irani Restaurant Shangumugham — Flagship Website

Editorial hospitality website and 3-step table reservation request flow for **Irani Restaurant Shangumugham**, Thiruvananthapuram, Kerala.

---

## Project Structure

```text
/
├── index.html              Semantic HTML5 entry, SEO/JSON-LD, native dialogs, booking <template>
├── README.md               Operations, configuration, photography & go-live documentation
├── assets/
│   ├── icons/              Favicon (favicon.svg)
│   ├── images/             Art-directed SVG placeholders + og-irani.png (replace with real photos)
│   └── menu/               Place full menu PDF here (e.g. irani-menu.pdf)
├── css/
│   ├── style.css           Cascade layers, design tokens, base, layout, sections
│   ├── booking.css         Reservation flow, accessible calendar, native <dialog> & lightbox
│   └── responsive.css      Mobile-first min-width enhancements, hover guards, print styles
└── js/
    ├── config.js           Single source of truth for facts, menu, images, and booking settings
    ├── main.js             Hydration, menu filter, experience stage, lightbox, lazy booking loader
    ├── animations.js       GSAP + ScrollTrigger reveals (respects prefers-reduced-motion)
    ├── booking.js          Lazy-loaded 3-step reservation request controller (inline + dialog)
    ├── calendar.js         Keyboard-accessible date picker grid & quick date helpers
    └── ics.js              Client-side RFC 5545 .ics calendar file generator (IST + late-night aware)
```

---

## 1. Editing Restaurant Content & Facts

All restaurant copy, ratings, address, phone, menu items, specialities, and gallery entries live in **`js/config.js`**.

- **Restaurant details**: edit `CONFIG.restaurant` (`address`, `phoneDisplay`, `phoneHref`, `hoursNote`, `averageSpend`, `googleRating`, `googleReviewCount`).
  - Also update the matching values in the `<script type="application/ld+json">` block inside `index.html` so structured data stays in sync.
- **Menu items & prices**: edit `CONFIG.menu.items`. Each item supports an optional `price` string (e.g. `"₹280"`). Leave `price: ""` to hide prices cleanly.
- **Full Menu PDF**: drop a PDF into `assets/menu/irani-menu.pdf` and set:
  ```js
  menuPdfUrl: "assets/menu/irani-menu.pdf"
  ```
  When `menuPdfUrl` is empty (`""`), the **View Full Menu** link automatically opens WhatsApp with `"Hi, could you share the menu?"` so the button is never dead.

---

## 2. Swapping in Real Photography

Currently, the site uses refined art-directed SVG placeholders (`type: "art-directed-placeholder"`) in `assets/images/`.

To replace a placeholder with real photography:
1. Export optimised **AVIF**, **WebP**, and **JPEG** versions into `assets/images/` (keep dimensions proportional to the slot).
2. Update the corresponding slot in `CONFIG.images` (or `menu.items[i].image`, `specialities[i].image`, `experiences[i].image`, `gallery[i].image`) inside `js/config.js`:
   ```js
   hero: {
     src: "assets/images/hero-mandi.jpg",
     mobileSrc: "assets/images/hero-mandi-mobile.jpg",
     avif: "assets/images/hero-mandi.avif",
     webp: "assets/images/hero-mandi.webp",
     alt: "Traditional Arabian Mandi platter served warm at Irani Restaurant Shangumugham",
     width: 1600,
     height: 1000,
     focalPoint: "50% 45%",
     type: "restaurant-photo"
   }
   ```
3. Also update the hero `<link rel="preload">` and static `<picture>` fallback in `index.html`, and replace `assets/images/og-irani.png` with a 1200×630 JPEG/PNG restaurant photograph for social link previews.

### Photographer Shot List
1. **Hero Mandi platter** — wide horizontal spread (`16:10` desktop) + tight vertical crop (`4:5` mobile).
2. **Alfaham on the grill** — glowing charcoal embers, smoke rising (`16:10`).
3. **Grilled fish** — coastal whole-fish grill preparation (`16:10`).
4. **Beef speciality** — Beef Biryani / slow-cooked beef dish close-up (`16:10` & `4:3`).
5. **Rooftop at dusk** — warm evening lighting, open-air tables (`4:5`).
6. **Shangumugham beach walkway** — nearby coastal street / evening walk atmosphere (`16:10`).
7. **Interior dining room** — clean wide shot of family and group table layout (`4:3`).
8. **Plating details** — whole spices, saffron rice, clay-oven naan texture (`1:1`).
9. **Exterior signage** — restaurant entrance along Airport Road / Walking Street (`16:10`).
10. **Reservation section rooftop/dusk frame** — calm twilight table setting (`4:5`).

---

## 3. Configuring the Table Reservation System

Edit `CONFIG.booking` inside `js/config.js`:

```js
booking: {
  mode: "whatsapp",            // "whatsapp" | "endpoint"
  whatsappNumber: "919633437333",
  endpointUrl: "",             // Formspree / Netlify Forms / custom API URL
  maxPartySize: 12,
  advanceDays: 30,
  slotIntervalMinutes: 30,
  firstSlot: "12:00",          // CONFIRM WITH OWNER
  lastSlot: "00:30",           // derived from 1:30 AM listed close; CONFIRM WITH OWNER
  minLeadMinutes: 60,
  closedDates: []              // e.g. ["2026-12-25", "2027-01-01"]
}
```

- **Slot times**: `firstSlot` and `lastSlot` accept `"HH:MM"` 24-hour strings. When `lastSlot` is earlier than `firstSlot` (e.g. `"00:30"`), the generator automatically treats after-midnight slots as **Late night** belonging to that evening's service (labelled e.g. `12:30 AM (late night)`), and `.ics` calendar exports advance the actual calendar date by +1 day automatically.
- **Same-day lead time**: `minLeadMinutes` hides today's slots sooner than `now + minLeadMinutes` (default `60` minutes).
- **Closed dates**: add `"YYYY-MM-DD"` strings to `closedDates` to block holidays or private-event dates in the calendar and quick chips.
- **Party limit**: `maxPartySize` (default `12`) caps the stepper and shows an inline call notice with a `tel:` button if someone attempts `13+`.

### Submission Modes: WhatsApp vs Endpoint

1. **WhatsApp mode (`mode: "whatsapp"`)** — default:
   - Formats a clean plain-text request summary (guests, date, preferred time, seating, name, `+91` phone, optional email/occasion/notes) and opens `https://wa.me/919633437333?text=...` in a new tab.
   - Displays `"Request received"` with the note `"Please press Send in WhatsApp to complete your request."`

2. **Endpoint mode (`mode: "endpoint"`)**:
   - Sends a `POST` request with `Content-Type: application/json` and `Accept: application/json` (10-second timeout via `AbortController`).
   - If `endpointUrl` is left empty, the form **automatically falls back to WhatsApp mode** so the submit button is never dead.

#### JSON Payload Sent to Endpoint
```json
{
  "restaurant": "Irani Restaurant Shangumugham",
  "guests": 4,
  "date": "2026-12-20",
  "time": "8:00 PM",
  "time24": "20:00",
  "seating": "Rooftop",
  "fullName": "Guest Name",
  "phone": "+919876543210",
  "email": "guest@example.com",
  "occasion": "Family",
  "notes": "Corner table if possible"
}
```

#### Connecting Formspree
1. Create a new form at [formspree.io](https://formspree.io) and copy the endpoint URL (e.g. `https://formspree.io/f/xxxxxxxx`).
2. Set `mode: "endpoint"` and `endpointUrl: "https://formspree.io/f/xxxxxxxx"` in `js/config.js`.

#### Connecting a Netlify Function / Custom API
1. Point `endpointUrl` to your JSON-accepting POST route (e.g. `/.netlify/functions/reserve` or `/api/reserve`).
2. Return HTTP `200`–`299` JSON on success; any non-2xx response or timeout > 10s triggers the built-in error state while preserving all entered user input and offering **Retry**, **Call Now**, and **Open WhatsApp** fallbacks.

---

## 4. Local Preview & Deployment

This is a zero-build static site (ES modules + CSS3 + vanilla JS).

### Local Development
Serve over HTTP (ES modules require an HTTP server rather than `file://`):
```bash
python3 -m http.server 8080
```
Then visit `http://localhost:8080`.

### Deployment
Upload the project root directly to any static host:
- **Vercel / Netlify / Cloudflare Pages**: set output directory to `.` with no build command.
- **GitHub Pages**: publish from the root branch.

---

## 5. Go-Live Checklist

- [ ] **Confirm booking window with owner**: verify `firstSlot` (`12:00`), `lastSlot` (`00:30`), `minLeadMinutes` (`60`), and exact opening/closing hours in `CONFIG.restaurant.hoursNote`.
- [ ] **Confirm contact & rating figures**: verify `+91 96334 37333`, WhatsApp number, `4.3 / 501` Google rating, and `₹200–₹400` average spend in `js/config.js` and `index.html` JSON-LD.
- [ ] **Replace placeholder images**: swap all SVG placeholders in `assets/images/` with real AVIF/WebP/JPEG photographs and update `assets/images/og-irani.png` + `canonical` URL in `index.html`.
- [ ] **Attach Menu PDF (optional)**: add PDF to `assets/menu/` and set `CONFIG.restaurant.menuPdfUrl`.
- [ ] **Connect booking endpoint (optional)**: if moving from WhatsApp to server/Formspree, set `mode: "endpoint"` and `endpointUrl` in `js/config.js`, then test both success and offline error states.
- [ ] **Validate & audit**: run W3C HTML Validator, test keyboard-only booking + `.ics` calendar import (including a late-night slot), and run Lighthouse on mobile & desktop.
# restaurant-web
