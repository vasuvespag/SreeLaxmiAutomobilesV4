import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { createSession } from '@/lib/auth';
export const runtime='nodejs';
export async function POST(req:Request){
 const {username,password}=await req.json().catch(()=>({username:'',password:''}));
 const expectedUser=process.env.ADMIN_USERNAME||'admin'; const expectedPass=process.env.ADMIN_PASSWORD||'';
 const validUser=String(username||'').trim().toLowerCase()===expectedUser.toLowerCase();
 const validPass=expectedPass.startsWith('$2')?await bcrypt.compare(String(password||''),expectedPass):String(password||'')===expectedPass;
 if(!expectedPass||!validUser||!validPass) return NextResponse.json({error:'Invalid username or password'},{status:401});
 const token=await createSession(expectedUser); const res=NextResponse.json({ok:true,user:{username:expectedUser,role:'admin'}});
 res.cookies.set('sla_session',token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:60*60*12}); return res;
}
