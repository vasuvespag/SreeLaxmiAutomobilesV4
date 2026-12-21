# Sree Laxmi Automobiles data migration checklist

## Source extraction
- [ ] Record current app version and source database name.
- [ ] Take `mongodump --uri "$SOURCE_URI" --db "$SOURCE_DB" --out ./mongo-export`.
- [ ] Export/copy the complete NAS Excel and document folders without changing originals.
- [ ] Record file counts, sizes and date range; calculate checksums for archival copies.

## Target preparation
- [ ] Create a separate MongoDB Atlas staging database.
- [ ] Restore source dump into staging; retain original collection names.
- [ ] Inventory collections, document counts, field names and sample documents.
- [ ] Map each source collection to a new module collection and define field transforms.

## Validation before cutover
- [ ] Compare sales/purchase totals by month.
- [ ] Compare customer and supplier balances.
- [ ] Compare item/tyre stock quantities and valuation.
- [ ] Compare retread work in progress and job ledger.
- [ ] Compare GST taxable values, tax amounts and HSN summaries.
- [ ] Check invoice and e-way bill references for duplicates.
- [ ] Confirm Excel formulas, date formats, merged cells and multi-sheet data.
- [ ] Confirm uploaded documents open correctly and are associated with the right record.
- [ ] Business owner signs off; retain source system read-only through the agreed rollback window.
