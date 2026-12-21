/**
 * Safe, additive migration helper. It copies legacy MongoDB collections into
 * a staging database using an explicit map. It does NOT delete or modify source data.
 * Usage: LEGACY_MONGODB_URI=... TARGET_MONGODB_URI=... node scripts/migrate-legacy.mjs
 */
import { MongoClient } from 'mongodb';
const sourceUri=process.env.LEGACY_MONGODB_URI;const targetUri=process.env.TARGET_MONGODB_URI;
const sourceDbName=process.env.LEGACY_DB||'sree_laxmi_automobiles_legacy';const targetDbName=process.env.TARGET_DB||'sree_laxmi_automobiles';
if(!sourceUri||!targetUri){console.error('Set LEGACY_MONGODB_URI and TARGET_MONGODB_URI.');process.exit(1)}
// Update source collection names after reviewing the real legacy database export.
const collectionMap={
 sales:'module_records', service_bills:'module_services', retreads:'module_retread',
 purchases:'module_purchases', suppliers:'module_suppliers', accounts:'module_accounts',
 account_payments:'module_accounts', vendor_payments:'module_suppliers', workers:'module_workers',
 enquiries:'module_leads', daily_movement:'module_daily-movement', price_items:'module_price-list',
 opening_stock:'module_stock-month', other_sales:'module_other-products', expenses:'module_expenses',
 gst_filings:'module_gst-filing', quotations:'module_quotation', targets:'module_targets',
 vendor_bills:'module_purchases', worker_advances:'module_attendance', worker_settlements:'module_attendance'
};
const first=(...values)=>values.find(v=>v!==undefined&&v!==null&&v!=='');
function normalize(doc,sourceName){
 const common={date:first(doc.date,doc.bill_date,doc.created_at),reference:first(doc.invoice_no,doc.bill_no,doc.quote_no,doc.order_no,doc.reference),customer:first(doc.customer_name,doc.customer,doc.party),supplier:first(doc.supplier_name,doc.supplier,doc.vendor),amount:first(doc.total_amount,doc.total,doc.amount,doc.price),quantity:first(doc.quantity,doc.qty,doc.on_hand),status:first(doc.status,doc.bill_status),notes:first(doc.notes,doc.description,doc.remarks)};
 if(sourceName==='price_items'||sourceName==='opening_stock')return {...common,title:first(doc.tyre_name,doc.name,doc.product_name),brand:doc.brand,size:first(doc.tyre_size,doc.size),amount:first(doc.price,doc.rate,doc.amount)};
 return {...common,title:first(doc.title,doc.name,doc.description,doc.invoice_no,doc.bill_no)};
}
const source=new MongoClient(sourceUri);const target=new MongoClient(targetUri);
try{await source.connect();await target.connect();const from=source.db(sourceDbName),to=target.db(targetDbName);let copied=0;
 for(const [oldName,newName] of Object.entries(collectionMap)){const exists=await from.listCollections({name:oldName},{nameOnly:true}).hasNext();if(!exists)continue;const rows=await from.collection(oldName).find({}).toArray();if(!rows.length){console.log(`${oldName}: empty`);continue;}const dest=to.collection(newName);const existing=await dest.countDocuments({migrationSource:oldName});if(existing){console.log(`${oldName}: skipped; ${existing} migrated records already present`);continue;}const mapped=rows.map(doc=>{const {_id,...rest}=doc;return {...rest,...normalize(rest,oldName),legacyId:String(_id),migrationSource:oldName,migratedAt:new Date()}});await dest.insertMany(mapped,{ordered:false});copied+=mapped.length;console.log(`${oldName} -> ${newName}: ${mapped.length} records`)}
 console.log(`Finished. ${copied} documents copied. Source database was not changed.`);
}catch(e){console.error(e);process.exitCode=1}finally{await source.close();await target.close()}
