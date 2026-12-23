
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getSession } from '@/lib/auth';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const session = await getSession();

    if (!session || session.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Admin authentication required' },
        { status: 401 }
      );
    }

    const db = await getDb();

    // Test MongoDB connectivity
    const result = await db.command({ ping: 1 });

    return NextResponse.json({
      success: true,
      message: 'MongoDB connection successful!',
      database: db.databaseName,
      ping: result.ok === 1 ? 'Passed' : 'Failed',
    });

  } catch (error) {
    console.error('[MongoDB Diagnostic]', error);

    return NextResponse.json(
      {
        success: false,
        message: 'MongoDB connection failed',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
