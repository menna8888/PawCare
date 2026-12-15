# PawCare – Landing Page (rebuilt from the Figma frame)
HTML + CSS + vanilla JS only. Open `index.html` (or run `python3 -m http.server`).

## Design reference
- Desktop frame: **1280 × 4888 px** (light `#F7F7F7`, dark `#23262D`). Every element uses the exact Figma coordinates (`style="left/top"` in `index.html`).
- 821–1279px: the whole 1280px design is scaled down proportionally (JS). ≤820px: sections stack (mobile layout).
- Theme colours are CSS variables at the top of `css/style.css` (`:root` = light, `[data-theme="dark"]` = dark). Theme button is the floating circle (bottom-right); saved as `pawcare-theme`.
- Fonts (Google Fonts): Manrope, Raleway, EB Garamond, Playfair Display (+SC), Old Standard TT. "Roslindale" is not on Google Fonts, so Playfair Display is the fallback (put a licensed Roslindale in `--rf` if available).

## For teammates (other pages)
- Reuse the `:root` variables, the theme script in `<head>`, and `.toast`.
- `my-pets.html` + `css/my-pets.css` + `js/my-pets.js`: pet profiles (add/edit/remove, saved per user in localStorage). Reads the session from `auth.js`.
- `my-account.html` + `css/my-account.css` + `js/my-account.js`: edit name/phone, change password, reminder toggles, delete account (all in localStorage via `auth.js`). Login required.
- Linking a finished page: open `js/main.js`, fill the `PAGES` object (e.g. `'login':'login.html'`). Links with `data-page` update automatically; until then they show a "coming soon" message.
- Footer contact details and social links are demo content (socials point to ASPCA).

## Privacy Policy page
- `privacy-policy.html` + `css/privacy.css` (loads after `style.css` and reuses its variables, header button, footer and theme toggle). Linked from the footer via `PAGES` in `js/main.js`.
- `js/main.js` is now safe to include on any page: each feature only runs if its elements exist. Links like `index.html#about` from other pages now scroll to the right section.
- Policy content assumes: Alexandria, Egypt; Egypt's Personal Data Protection Law (No. 151/2020); payment online (through a payment company, card details never stored by PawCare) or at the salon (cash/card); free cancellation 24h+ before, 50% kept for late online-paid cancellations; demo contact details from the footer. Written in plain language on purpose.

## Book Now page
- `booking.html` + `css/booking.css` + `js/booking.js` (reuses the styles in `css/my-appointments.css`). Login required.
- Accepts `?service=` and `?pet=`. Saves to `pawcare.appointments.<email>`, so bookings show in My Appointments.
- Prices follow the My Appointments sample data (Teeth Care, 150 EGP, is a new demo price). Online payment is a demo choice only.
