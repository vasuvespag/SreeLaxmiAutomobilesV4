/** Upload a copied legacy NAS folder to a connected private Vercel Blob store.
 * Usage: BLOB_READ_WRITE_TOKEN=... MONGODB_URI=... node scripts/upload-legacy-files.mjs ./legacy-files
 * The source folder is read-only from this script; it is never changed or deleted.
 */
import { put } from '@vercel/blob';
import { MongoClient } from 'mongodb';
import { createHash } from 'node:crypto';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve(process.argv[2]||'');
if(!process.argv[2]){console.error('Usage: node scripts/upload-legacy-files.mjs <path-to-copied-NAS-folder>');process.exit(1)}
if(!process.env.BLOB_READ_WRITE_TOKEN||!process.env.MONGODB_URI){console.error('Set BLOB_READ_WRITE_TOKEN and MONGODB_URI.');process.exit(1)}
const client=new MongoClient(process.env.MONGODB_URI);const dbName=process.env.MONGODB_DB||'sree_laxmi_automobiles';
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())out.push(...await walk(p));else if(e.isFile())out.push(p)}return out}
try{await client.connect();const db=client.db(dbName);const files=await walk(root);let uploaded=0,skipped=0;for(const filePath of files){const rel=path.relative(root,filePath).split(path.sep).join('/');const bytes=await readFile(filePath);const checksum=createHash('sha256').update(bytes).digest('hex');if(await db.collection('documents').findOne({checksum})){skipped++;continue;}const blob=await put(`legacy-archive/${rel}`,bytes,{access:'private',addRandomSuffix:true,contentType:'application/octet-stream'});const info=await stat(filePath);await db.collection('documents').insertOne({pathname:blob.pathname,url:blob.url,fileName:path.basename(filePath),relativePath:rel,contentType:'application/octet-stream',size:info.size,checksum,module:'legacy-archive',migrationSource:'NAS',uploadedAt:new Date()});uploaded++;console.log(`Uploaded ${rel}`)}console.log(`Complete. Uploaded ${uploaded}; skipped duplicates ${skipped}. Source files were not modified.`)}catch(e){console.error(e);process.exitCode=1}finally{await client.close()}
