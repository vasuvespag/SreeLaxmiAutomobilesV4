# Sree Laxmi Automobiles — Vercel Test Website

Fresh Next.js 16 / React 19 / TypeScript project, designed for a **separate Vercel test deployment**. It does not change or connect to `sreelaxmiautomobiles.com` or the existing LAN application.

## Included test scope

- Public landing page with responsive header, service highlights, enquiry form, weekly pamphlet showcase, embedded Google Map, directions link, contact section and Admin Login link.
- Floating DIYU chatbot UI with sample responses. It is deliberately labelled as a demo and is **not connected to the live Emergent LLM service**.
- Protected Admin Login using the existing server-side session implementation and environment-configured credentials.
- Three admin sections: Price List Management, Vehicle-wise Tyre Search, and Pamphlet Management.
- Sample price/fitment/pamphlet data for demonstration. Price List Management accepts Excel (`.xls`, `.xlsx`), Word (`.doc`, `.docx`), PDF and common image files.

## Important test-build limitations

This is a UI/flow test build, not a production data migration. Admin demo records are stored in browser localStorage. Price-list file uploads use the protected upload API and Vercel Blob; connect a Blob store to the Vercel project (or set `BLOB_READ_WRITE_TOKEN`) to enable actual file storage. Uploaded file metadata is also shown in the browser demo. Pamphlet uploads still store the selected filename only. The sample Alto fitments and prices are illustrative and must not be used to sell or confirm vehicle compatibility. Enquiry submission shows a demo confirmation and is not sent to the existing Leads CRM. DIYU returns scripted sample answers, not AI answers. The production build must connect the original verified fitment/price-list datasets, secure file storage, live lead endpoint, and the original chatbot backend before domain cutover.

## Deploy to Vercel

1. Extract this ZIP and push the contents of `sla-vercel-fresh` to a new, separate GitHub repository.
2. In Vercel, import that repository. Framework preset: **Next.js**; Root Directory: `.`.
3. Set Node.js 22 or newer.
4. Add these environment variables in Vercel Project Settings → Environment Variables:
   - `ADMIN_USERNAME` — e.g. `admin`
   - `ADMIN_PASSWORD` — a strong unique test password (plain text supported by this starter; bcrypt hash supported too)
   - `AUTH_SECRET` — a long random secret (32+ characters)
6. In Vercel Storage, create and connect a **Blob** store to this project to enable actual price-list file uploads. Alternatively, configure `BLOB_READ_WRITE_TOKEN`.
5. Deploy. Open the test deployment URL. Public landing page is `/`; admin login is `/login`; admin workspace is `/admin`.
7. Do **not** add `sreelaxmiautomobiles.com` as a domain for this test deployment. Keep the production domain and current DNS untouched.

Example local environment file: copy `.env.example` to `.env.local`, then replace all placeholder secrets. Never commit `.env.local`.

## Build locally

```bash
npm ci
npm run build
npm run start
```

## Next production phase

After the test deployment is approved, wire the admin modules to persistent protected APIs/database and Blob storage, import the original fitment and price list data, integrate the live Leads CRM through the secured Cloudflare Tunnel/API path, and connect DIYU to the existing `/api/public/chat` backend with its required server-side secret. Verify the original Google Maps URL/address and real phone/WhatsApp details before public launch.
