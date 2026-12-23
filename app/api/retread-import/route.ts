
import { NextResponse } from 'next/server';
import { get } from '@vercel/blob';
import { getSession } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const maxDuration = 60;

function parseRows(text: string) {
  const rows: any[] = [];
  const normalized = text.replace(/\r/g, ' ');

  const rowPattern =
    /(?:^|\n)\s*(\d{1,3})\s+((?:\d{1,2}\.\d{2}\s*[xX]\s*\d{1,2}|\d{3}\/\d{2}R\d{2}(?:\.\d+)?))\s+([\s\S]*?)(?=\n\s*\d{1,3}\s+(?:\d{1,2}\.\d{2}\s*[xX]\s*\d{1,2}|\d{3}\/\d{2}R\d{2}(?:\.\d+)?)|\n\s*Terms|$)/gi;

  const n = (v: string) => Number(v.replace(/,/g, ''));

  for (const m of normalized.matchAll(rowPattern)) {
    const sno = Number(m[1]);
    const size = m[2].replace(/\s*[xX]\s*/, ' × ');
    const segment = m[3].replace(/\s+/g, ' ').trim();

    const values = [
      ...segment.matchAll(/(?<![A-Za-z])\d[\d,]*(?:\.\d{1,2})?/g)
    ].map(x => x[0]);

    const numeric = values
      .map(n)
      .filter(v => Number.isFinite(v) && v > 0);

    if (numeric.length < 4) continue;

    const treadCharges = numeric[0];
    const sgst = numeric[1];
    const cgst = numeric[2];
    const netRate = numeric[numeric.length - 1];

    const pattern = segment
      .replace(/\d[\d,]*(?:\.\d{1,2})?/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const category = sno <= 7
      ? 'LCV Pattern'
      : 'Truck Pattern';

    rows.push({
      sno,
      tyreSize: size,
      pattern,
      category,
      treadCharges,
      sgst,
      cgst,
      netRate,
      searchablePrice: netRate,
      currency: 'INR',
      reviewStatus: 'needs-review'
    });
  }

  return rows;
}

export async function POST(req: Request) {
  try {
    // Administrator authentication
    const session = await getSession();

    if (!session || session.role !== 'admin') {
      return NextResponse.json(
        { error: 'Administrator login required.' },
        { status: 401 }
      );
    }

    
const body = await req.json().catch(() => null);

if (!body || typeof body.action !== 'string') {
  return NextResponse.json(
    { error: 'A valid import action is required.' },
    { status: 400 }
  );
}

const db = await getDb();

// Only PDF extraction requires a Blob pathname.
if (
  body.action === 'extract' &&
  (typeof body.pathname !== 'string' || !body.pathname.trim())
) {
  return NextResponse.json(
    { error: 'A private Blob pathname is required.' },
    { status: 400 }
  );
}


    // EXTRACT PDF
    if (body.action === 'extract') {
      // Support both existing retread documents and documents
      // uploaded through the price-lists module.
      const document = await db.collection('documents').findOne({
        pathname: body.pathname,
        module: { $in: ['retread', 'price-lists'] }
      });

      if (!document) {
        return NextResponse.json(
          {
            error:
              'Uploaded retreading PDF was not found in document records.'
          },
          { status: 404 }
        );
      }

      if (
        !String(document.fileName || '')
          .toLowerCase()
          .endsWith('.pdf')
      ) {
        return NextResponse.json(
          {
            error:
              'Retreading extraction currently supports PDF files.'
          },
          { status: 415 }
        );
      }

      // Retrieve private Blob file
      const blob = await get(body.pathname, {
        access: 'private'
      });

      if (!blob) {
        return NextResponse.json(
          {
            error: 'Private Blob file could not be retrieved.'
          },
          { status: 404 }
        );
      }

      // Read uploaded PDF
      const chunks: Buffer[] = [];

      for await (const chunk of blob.stream as any) {
        chunks.push(Buffer.from(chunk));
      }

      const pdfBuffer = Buffer.concat(chunks);

      // Import the PDF parser implementation directly.
      // This avoids loading the package's debug/test entry point.
      const pdfModule = await import('pdf-parse/lib/pdf-parse.js');
      const pdf = pdfModule.default;

      const parsed = await pdf(pdfBuffer);

      const rows = parseRows(parsed.text || '');

      if (!rows.length) {
        return NextResponse.json(
          {
            error:
              'No price rows could be extracted from this PDF. It may be a scanned image; OCR is not yet enabled for this file.'
          },
          { status: 422 }
        );
      }

      // Create review draft
      const draft = {
        sourcePathname: body.pathname,
        sourceFileName: document.fileName,
        supplier: 'Anand & Co.',
        effectiveDate: '2018-04-05',
        priceBasis: 'netRate',
        currency: 'INR',
        rows,
        extractedAt: new Date(),
        extractedBy: session.username,
        status: 'draft',
        extractionNotes:
          'Extracted from supplier PDF; review all values before importing.'
      };

      const result = await db
        .collection('retread_price_imports')
        .insertOne(draft);

      return NextResponse.json(
        {
          draftId: String(result.insertedId),
          supplier: draft.supplier,
          effectiveDate: draft.effectiveDate,
          rows,
          extractedCount: rows.length,
          warnings:
            rows.length !== 22
              ? [
                  `Expected 22 rows from this supplier document; extracted ${rows.length}. Review before importing.`
                ]
              : []
        },
        { status: 201 }
      );
    }

    // CONFIRM IMPORT
    if (body.action === 'confirm') {
      const { ObjectId } = await import('mongodb');

      if (
        typeof body.draftId !== 'string' ||
        !ObjectId.isValid(body.draftId) ||
        !Array.isArray(body.rows) ||
        !body.rows.length
      ) {
        return NextResponse.json(
          {
            error: 'Valid draft and reviewed rows are required.'
          },
          { status: 400 }
        );
      }

      const rows = body.rows.map((r: any) => ({
        sno: Number(r.sno),
        tyreSize: String(r.tyreSize || '').trim(),
        pattern: String(r.pattern || '').trim(),
        category: String(r.category || 'Uncategorised'),
        treadCharges: Number(r.treadCharges),
        sgst: Number(r.sgst),
        cgst: Number(r.cgst),
        netRate: Number(r.netRate),
        searchablePrice: Number(r.netRate),
        currency: 'INR'
      }));

      if (
        rows.some(
          (r: any) =>
            !r.tyreSize ||
            !Number.isFinite(r.netRate) ||
            r.netRate <= 0 ||
            !Number.isFinite(r.treadCharges)
        )
      ) {
        return NextResponse.json(
          {
            error:
              'Every row needs a tyre size and valid positive Nett Rate.'
          },
          { status: 400 }
        );
      }

      const draftId = new ObjectId(body.draftId);

      const draft = await db
        .collection('retread_price_imports')
        .findOne({
          _id: draftId,
          status: 'draft'
        });

      if (!draft) {
        return NextResponse.json(
          {
            error:
              'Import draft not found or already processed.'
          },
          { status: 404 }
        );
      }

      const now = new Date();

      // Insert new active price list
      const active = await db
        .collection('retread_price_lists')
        .insertOne({
          supplier: draft.supplier,
          effectiveDate: draft.effectiveDate,
          sourcePathname: draft.sourcePathname,
          sourceFileName: draft.sourceFileName,
          priceBasis: 'netRate',
          rows,
          status: 'active',
          importedAt: now,
          importedBy: session.username
        });

      // Archive previous active lists
      await db.collection('retread_price_lists').updateMany(
        {
          status: 'active',
          _id: { $ne: active.insertedId }
        },
        {
          $set: {
            status: 'archived',
            archivedAt: now,
            archivedBy: session.username
          }
        }
      );

      // Update draft status
      await db.collection('retread_price_imports').updateOne(
        { _id: draftId },
        {
          $set: {
            status: 'imported',
            reviewedRows: rows,
            importedAt: now,
            importedBy: session.username,
            activePriceListId: active.insertedId
          }
        }
      );

      return NextResponse.json(
        {
          success: true,
          imported: rows.length,
          priceBasis: 'netRate',
          activePriceListId: String(active.insertedId),
          message:
            'Retreading price list imported. Nett Rate is the default searchable price.'
        },
        { status: 201 }
      );
    }

    return NextResponse.json(
      { error: 'Unsupported action.' },
      { status: 400 }
    );

  } catch (error) {
    console.error('[api/retread-import]', error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Retreading import failed.'
      },
      { status: 500 }
    );
  }
}
