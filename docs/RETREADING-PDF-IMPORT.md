# Retreading PDF import workflow

1. Sign in with an administrator account and open Retreading.
2. Upload a supplier PDF. The file is stored in private Vercel Blob storage.
3. The app retrieves the private PDF server-side and extracts text with `pdf-parse`.
4. Extracted rows are saved as a draft in MongoDB `retread_price_imports` and shown in an editable preview.
5. Review tyre size, category, pattern, tread charges, SGST, CGST and Nett Rate.
6. Confirm to create a new active record in `retread_price_lists`; the previous active list is archived.

`netRate` is the default searchable price and is copied to `searchablePrice`. Supplier effective date and original file reference are retained. The included parser handles text-based PDFs; scanned image PDFs require OCR and are reported as unsupported rather than silently imported.

Required environment variables remain `MONGODB_URI`, `MONGODB_DB`, `AUTH_SECRET`, and the Vercel Blob variables already configured for private uploads. The `pdf-parse` dependency is installed during deployment from `package.json`.
