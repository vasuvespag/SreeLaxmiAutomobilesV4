import {NextResponse} from 'next/server';
import {get} from '@vercel/blob';
import {ObjectId} from 'mongodb';
import {getSession} from '@/lib/auth';
import {getDb} from '@/lib/db';
import {parseExcel} from '@/lib/pricelist';
export const runtime='nodejs';
export const maxDuration=60;
export async function POST(req:Request){
 const s=await getSession();
 if(!s||s.role!=='admin') return NextResponse.json({error:'Administrator access required'},{status:403});
 try{
  const body=await req.json();
  const pathname=String(body.pathname||'');
  const brand=String(body.brand||'').trim();
  const category=String(body.category||'PCR').trim();
  if(!pathname.startsWith('business-documents/price-lists/')) return NextResponse.json({error:'Invalid price-list file reference.'},{status:400});
  if(!/\\.(xlsx|xls)$/i.test(pathname)) return NextResponse.json({error:'Select an Excel workbook (.xlsx or .xls). CSV files use the CSV preview workflow.'},{status:415});
  const db=await getDb();
  const doc=await db.collection('documents').findOne({pathname,module:'price-lists'});
  if(!doc) return NextResponse.json({error:'Uploaded file metadata was not found. Upload the workbook again.'},{status:404});
  const blob=await get(pathname,{access:'private'});
  if(!blob) return NextResponse.json({error:'Private Blob file was not found.'},{status:404});
  const buffer=Buffer.from(await new Response(blob.stream).arrayBuffer());
  const sheets=parseExcel(buffer,brand||'Unassigned',category,doc.fileName||pathname.split('/').pop()||'workbook.xlsx');
  const rows=sheets.flatMap(x=>x.rows);
  if(!rows.length) return NextResponse.json({error:'No tyre rows detected. Check that the workbook has headers for tyre size, pattern or price.'},{status:422});
  const upload=await db.collection('priceListUploads').insertOne({brand,category,fileName:doc.fileName||pathname.split('/').pop(),extension:pathname.toLowerCase().endsWith('.xls')?'xls':'xlsx',blobPath:pathname,blobUrl:doc.url,status:'preview',uploadedBy:s.username,createdAt:new Date(),rowCount:rows.length,sourceDocumentId:doc._id});
  await db.collection('priceListStaging').insertMany(rows.map(row=>({...row,uploadId:String(upload.insertedId),createdAt:new Date()})));
  return NextResponse.json({uploadId:String(upload.insertedId),rows:rows.slice(0,500),totalRows:rows.length,columns:Object.keys(rows[0]?.prices||{}),sheets:sheets.map(x=>({name:x.sheet,count:x.rows.length})),brand,category});
 }catch(e:any){console.error('[pricelists/process-upload]',e);return NextResponse.json({error:e?.message||'Could not extract Excel workbook.'},{status:500});}
}
