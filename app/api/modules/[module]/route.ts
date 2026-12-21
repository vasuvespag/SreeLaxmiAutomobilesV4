
import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { moduleById } from '@/lib/modules';

export const runtime = 'nodejs';

async function authorize() {
  return await getSession();
}

// GET: Fetch module records
export async function GET(
  req: Request,
  { params }: { params: Promise<{ module: string }> }
) {
  const session = await authorize();

  if (!session) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const { module } = await params;

  if (!moduleById(module) || module === 'dashboard') {
    return NextResponse.json(
      { error: 'Unknown module' },
      { status: 404 }
    );
  }

  const u = new URL(req.url);

  const q = (u.searchParams.get('q') || '').trim();

  const limit = Math.min(
    Number(u.searchParams.get('limit') || 100),
    250
  );

  const page = Math.max(
    Number(u.searchParams.get('page') || 1),
    1
  );

  const filter: any = {};

  if (q) {
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    filter.$or = [
      { title: { $regex: safe, $options: 'i' } },
      { customer: { $regex: safe, $options: 'i' } },
      { supplier: { $regex: safe, $options: 'i' } },
      { reference: { $regex: safe, $options: 'i' } },
      { notes: { $regex: safe, $options: 'i' } }
    ];
  }

  const db = await getDb();

  // RETREAD PRICE LIST MODULE
  if (module === 'retread') {
    const active = await db
      .collection('retread_price_lists')
      .findOne(
        { status: 'active' },
        { sort: { importedAt: -1 } }
      );

    // Handle missing active price list
    if (!active) {
      return NextResponse.json({
        items: [],
        total: 0,
        page,
        limit,
        priceBasis: 'netRate'
      });
    }

    const rows = (active.rows || []).map(
      (r: any, i: number) => ({
        ...r,
        _id: `${String(active._id)}-${i}`,
        title: `${r.tyreSize}${r.pattern ? ` · ${r.pattern}` : ''}`,
        amount: Number(r.netRate),
        date: active.effectiveDate,
        status: 'Active',
        supplier: active.supplier,
        priceBasis: 'netRate'
      })
    );

    const filtered = q
      ? rows.filter((r: any) =>
          [
            r.tyreSize,
            r.pattern,
            r.category,
            r.supplier
          ].some((v: any) =>
            String(v || '')
              .toLowerCase()
              .includes(q.toLowerCase())
          )
        )
      : rows;

    return NextResponse.json({
      items: filtered.slice(
        (page - 1) * limit,
        page * limit
      ),
      total: filtered.length,
      page,
      limit,
      priceBasis: 'netRate'
    });
  }

  // STANDARD MODULE RECORDS
  const c = db.collection(`module_${module}`);

  const [items, total] = await Promise.all([
    c.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),

    c.countDocuments(filter)
  ]);

  return NextResponse.json({
    items: items.map(x => ({
      ...x,
      _id: String(x._id)
    })),
    total,
    page,
    limit
  });
}

// POST: Create a new module record
export async function POST(
  req: Request,
  { params }: { params: Promise<{ module: string }> }
) {
  const s = await authorize();

  if (!s) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const { module } = await params;

  if (!moduleById(module) || module === 'dashboard') {
    return NextResponse.json(
      { error: 'Unknown module' },
      { status: 404 }
    );
  }

  const body = await req.json().catch(() => null);

  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body)
  ) {
    return NextResponse.json(
      { error: 'Invalid record' },
      { status: 400 }
    );
  }

  const { _id, ...data } = body;

  const now = new Date();

  const record = {
    ...data,
    createdAt: now,
    updatedAt: now,
    createdBy: s.username
  };

  const db = await getDb();

  const result = await db
    .collection(`module_${module}`)
    .insertOne(record);

  return NextResponse.json(
    {
      item: {
        ...record,
        _id: String(result.insertedId)
      }
    },
    { status: 201 }
  );
}

// PATCH: Update an existing module record
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ module: string }> }
) {
  const s = await authorize();

  if (!s) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const { module } = await params;

  if (!moduleById(module) || module === 'dashboard') {
    return NextResponse.json(
      { error: 'Unknown module' },
      { status: 404 }
    );
  }

  const body = await req.json().catch(() => null);

  if (
    !body ||
    typeof body !== 'object' ||
    !body._id ||
    !ObjectId.isValid(body._id)
  ) {
    return NextResponse.json(
      { error: 'Valid record ID required' },
      { status: 400 }
    );
  }

  const { _id, ...data } = body;

  delete data.createdAt;
  delete data.createdBy;

  const db = await getDb();

  const result = await db
    .collection(`module_${module}`)
    .findOneAndUpdate(
      { _id: new ObjectId(_id) },
      {
        $set: {
          ...data,
          updatedAt: new Date(),
          updatedBy: s.username
        }
      },
      { returnDocument: 'after' }
    );

  if (!result) {
    return NextResponse.json(
      { error: 'Record not found' },
      { status: 404 }
    );
  }

  return NextResponse.json({
    item: {
      ...result,
      _id: String(result._id)
    }
  });
}

// DELETE: Delete an existing module record
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ module: string }> }
) {
  const s = await authorize();

  if (!s) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const { module } = await params;

  if (!moduleById(module) || module === 'dashboard') {
    return NextResponse.json(
      { error: 'Unknown module' },
      { status: 404 }
    );
  }

  const id = new URL(req.url).searchParams.get('id');

  if (!id || !ObjectId.isValid(id)) {
    return NextResponse.json(
      { error: 'Valid record ID required' },
      { status: 400 }
    );
  }

  const db = await getDb();

  const result = await db
    .collection(`module_${module}`)
    .deleteOne({
      _id: new ObjectId(id)
    });

  return NextResponse.json(
    {
      deleted: result.deletedCount === 1
    },
    {
      status: result.deletedCount ? 200 : 404
    }
  );
}
