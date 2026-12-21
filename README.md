# Sree Laxmi Automobiles — Vercel Test Application

## Price List module (MongoDB Atlas + Vercel Blob)

The Price List workspace is available at `/admin/pricelists` after administrator login.

### Implemented workflow
1. Admin selects brand and category and uploads a source file.
2. Original source is stored in private Vercel Blob.
3. Server extracts tabular data from Excel/CSV, PDF text, Word documents and OCR text from images.
4. Parsed records are staged in MongoDB and shown in an import preview.
5. Admin confirms import and selects the active price column.
6. Active records for that brand/category are replaced. The previous active records are archived as a snapshot in `priceListHistory`.
7. Active catalogue and upload history are available in the admin workspace.

### Collections
`brands`, `priceListUploads`, `priceListStaging`, `tyrePrices`, `priceListHistory`, `priceListAudit`.

### Environment variables
Copy `.env.example` values into Vercel Project Settings → Environment Variables:
- `MONGODB_URI`
- `MONGODB_DB`
- `AUTH_SECRET`
- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`
- `BLOB_READ_WRITE_TOKEN` (or connect Vercel Blob and allow Vercel OIDC)

Use MongoDB Atlas network access compatible with Vercel and a dedicated least-privilege database user. Do not commit credentials.

### File extraction notes
- Excel `.xlsx` / `.xls` and CSV: worksheet/row extraction.
- Word `.docx` / `.doc`: officeparser text extraction; table layout should be checked in preview.
- PDF: embedded text extraction. Scanned PDF pages require OCR conversion to image before parsing; the preview will show an extraction error if no rows are found.
- Images: Tesseract.js OCR (English trained data). Always verify tyre sizes and prices before confirming import.
- Maximum source file size: 25 MB.

### Price replacement policy
The selected brand/category's active `tyrePrices` are replaced after confirmation. The old active rows are copied to `priceListHistory` before replacement. This provides rollback/audit material while keeping only the newest active catalogue in the live collection.

### Important
This test build is not a completed production migration of every legacy module. Validate extraction against actual supplier files, especially PDFs/images and complex multi-column workbooks, before using it for real pricing. Do not import sample data into the production database.
