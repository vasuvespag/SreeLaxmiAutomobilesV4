import {NextResponse} from 'next/server';import {getDb} from '@/lib/db';import {getSession} from '@/lib/auth';
export const runtime='nodejs';
export async function GET(){const s=await getSession();if(!s)return NextResponse.json({error:'Unauthorized'},{status:401});const db=await getDb();const names=['records','purchases','expenses','cash-book','leads','services','retread'];const counts:any={};for(const n of names)counts[n]=await db.collection(`module_${n}`).countDocuments({});
 const sum=async(n:string)=>{const a=await db.collection(`module_${n}`).aggregate([{$group:{_id:null,total:{$sum:{$convert:{input:'$amount',to:'double',onError:0,onNull:0}}}}}]).toArray();return a[0]?.total||0};
 const sales=await sum('records'),purchases=await sum('purchases'),expenses=(await sum('expenses'))+(await sum('cash-book')); 
 const monthStart=new Date();monthStart.setDate(1);monthStart.setHours(0,0,0,0);
 const monthly=await db.collection('module_records').aggregate([{$match:{createdAt:{$gte:new Date(new Date().getFullYear(),new Date().getMonth()-5,1)}}},{$group:{_id:{$dateToString:{format:'%Y-%m',date:'$createdAt'}},total:{$sum:{$convert:{input:'$amount',to:'double',onError:0,onNull:0}}}}},{$sort:{_id:1}}]).toArray();
 const recent=await db.collection('module_records').find({}).sort({createdAt:-1}).limit(6).toArray();return NextResponse.json({counts,summary:{sales,purchases,expenses,estimatedProfit:sales-purchases-expenses},monthly:monthly.map(x=>({month:x._id,total:x.total})),recent:recent.map(x=>({...x,_id:String(x._id)}))});}
