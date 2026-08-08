# GST Invoice Generator

Single-page, no-login, no-backend GST invoice generator for Indian micro-businesses. Everything runs in the browser.

## Run locally

```bash
npm install
npm run dev
```

## Build for deployment

```bash
npm run build
```

Deploy the `dist/` folder to Netlify, Vercel, or any static host — no server or environment variables needed.

## Features

- Invoice form with business/customer details and line items
- Auto-calculated CGST/SGST and grand total
- UPI QR code generated client-side from the total amount
- PDF download of the invoice (client-side, via jsPDF)
- Keyboard-first item entry: type a name, Enter → qty, Enter → price, Enter → item added, focus returns to a new row
- English / Hindi UI toggle
- Works offline after first load (service worker caches the app shell)
