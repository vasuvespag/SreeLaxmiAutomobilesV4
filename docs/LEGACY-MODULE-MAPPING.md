# Legacy application to fresh cloud module map

The map below is based on the supplied Sree Laxmi Automobiles source application's page routes and MongoDB collection usage. It is a migration planning map, not proof that every legacy workflow has already been ported.

| Legacy page / data area | New cloud module | Notes |
|---|---|---|
| Dashboard | Dashboard | New dashboard KPIs and charts; KPI definitions need reconciliation against legacy reports. |
| Joining forms / enquiries | Joining & Enquiries; Leads | Public enquiry route also writes to Leads. |
| Bookings | Bookings | Generic record management baseline. |
| Sales | Sales & Invoices | Legacy `sales` collection. Invoice numbering, print layouts and payment rules require porting. |
| Quotations | Quotations | Legacy `quotations` collection. |
| Daily movement | Daily Movement | Legacy `daily_movement` collection. |
| Price search / price list | Price & Product Lookup; Price Lists | Legacy `price_items`, `price_files`, `price_column_prefs`, `categories`, `chart_items` and related collections. Fitment-specific search needs porting. |
| Purchases | Purchases | Legacy `purchases` and vendor bill/payment collections. |
| Suppliers | Suppliers | Legacy `suppliers`, vendor terms and vendor payment data. |
| Services | Workshop Services | Legacy `service_bills` and service master data. |
| Workers / attendance | Workers & Attendance; Attendance | Legacy `workers`, `worker_advances`, `worker_settlements` and attendance-related records. |
| Retread | Retread Management | Legacy `retreads`, `retread_prices`, `retread_price_files` and retread purchase records. |
| Other products | Other Products | Legacy other-product master and sales collections. |
| Accounts | Customer Accounts | Legacy `accounts` and `account_payments`. |
| Cash book | Cash Book & Expenses | Legacy cash movement and expense sources. |
| Expenses | Expense Register | Legacy `expenses`. |
| Bank statement / reconciliation | Bank Statements; Bank Reconciliation | Legacy statement imports and matching logic need validation and porting. |
| GST filing / audit / HSN | GST & Returns; GST Audit; HSN & Tax Master | Legacy `gst_filings`, HSN master and GST audit logic need exact tax validation. |
| E-way bills | E-way Bills | Legacy e-way bill routes and documents. |
| Leads | Leads & Follow-ups | Legacy `enquiries` and follow-up fields. |
| Marketing / videos / mascot | Marketing; Video Studio; Mascot & Brand Assets | External AI, media and messaging integrations require provider credentials and separate implementation. |
| Plain memo | Plain Memos | Legacy non-tax memo flow. |
| Admin / system check | Administration; System Health | New starter uses environment-configured single admin login; legacy multi-user permissions must be ported before production. |
| Backup / month end / target alerts | Backup & Data; Month-End Closing; Targets & Alerts | New module scaffolds; full backup, month-end and target calculations must be ported and tested. |

## Legacy collection migration mapping

`scripts/migrate-legacy.mjs` includes initial collection mapping examples for `sales`, `service_bills`, `retreads`, `purchases`, `suppliers`, `accounts`, `account_payments`, `vendor_payments`, `workers`, `enquiries`, `daily_movement`, `price_items`, `opening_stock`, `other_sales`, `expenses`, `gst_filings`, `quotations`, `targets`, `vendor_bills`, `worker_advances` and `worker_settlements`.

The source database also contains operational collections such as `users`, `settings`, `counters`, `bill_audit`, `price_files`, `categories`, `chart_items`, `retread_prices`, `vendor_terms`, `services`, `hsn_items`, and others. These must be inventoried and migrated deliberately. Do not copy `users.password_hash` into the new environment; create new credentials and role assignments instead. Preserve counters and invoice numbering only after reviewing collision and continuity rules.

## What is not yet a one-for-one port

The new project provides a fresh cloud application shell, authentication baseline, dashboard, generic module CRUD, CSV export, spreadsheet import and Blob uploads. It does not yet reproduce all specialised business logic in the legacy app. In particular, invoice/tax computation, stock costing, serial-number tracking, retread profitability, supplier payment cycles, bank reconciliation, GST returns, e-way bill generation, AI/WhatsApp integrations and detailed permissions need separate implementation and acceptance testing against real legacy data.
