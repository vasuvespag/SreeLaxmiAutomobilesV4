import { NextResponse } from 'next/server';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { getSession } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_FILE_SIZE = 25 * 1024 * 1024;
const ALLOWED_FILE = /\.(xlsx|xls|csv|doc|docx|pdf|png|jpe?g|webp|gif)$/i;
const ALLOWED_MODULE = /^[a-z0-9-]{1,60}$/i;

function jsonError(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status });
}

export async function POST(request: Request) {
  try {
    // The browser calls this route for a short-lived Blob upload token.
    // Vercel Blob also calls it after upload completion; handleUpload validates
    // that callback and invokes onUploadCompleted.
    const body = (await request.json()) as HandleUploadBody;

    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const session = await getSession();
        if (!session || session.role !== 'admin') {
          throw new Error('You must be logged in as an administrator to upload files.');
        }

        let payload: { module?: string } = {};
        try { payload = JSON.parse(clientPayload || '{}'); } catch {
          throw new Error('Invalid upload metadata. Please retry the upload.');
        }
        const module = String(payload.module || 'general');
        if (!ALLOWED_MODULE.test(module)) throw new Error('Invalid upload module.');
        if (!pathname.startsWith(`business-documents/${module}/`)) {
          throw new Error('Invalid upload destination.');
        }
        if (!ALLOWED_FILE.test(pathname)) {
          throw new Error('Unsupported file type. Use Excel, CSV, Word, PDF or an image.');
        }

        return {
          allowedContentTypes: [
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'application/vnd.ms-excel', 'text/csv',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif',
            'application/octet-stream',
          ],
          maximumSizeInBytes: MAX_FILE_SIZE,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ module, username: session.username }),
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        if (!tokenPayload) throw new Error('Missing upload metadata.');
        const metadata = JSON.parse(tokenPayload) as { module: string; username: string };
        const db = await getDb();
        await db.collection('documents').updateOne(
          { pathname: blob.pathname },
          { $setOnInsert: {
            pathname: blob.pathname,
            url: blob.url,
            fileName: blob.pathname.split('/').pop() || 'uploaded-file',
            contentType: blob.contentType || 'application/octet-stream',
            module: metadata.module,
            uploadedBy: metadata.username,
            uploadedAt: new Date(),
          } },
          { upsert: true },
        );
      },
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error('[api/upload] Upload token or completion failed:', error);
    const message = error instanceof Error ? error.message : 'File upload failed.';
    const status = /administrator|logged in|unauthorized/i.test(message) ? 401 : 400;
    return jsonError(message, status);
  }
}
