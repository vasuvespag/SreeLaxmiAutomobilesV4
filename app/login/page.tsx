'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {ArrowRight, Gauge, ShieldCheck} from 'lucide-react';

export default function Login(){
 const [username,setUsername]=useState('');
 const [password,setPassword]=useState('');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const router=useRouter();
 async function submit(e:React.FormEvent){
  e.preventDefault();setBusy(true);setError('');
  try{
   const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:username.trim().toLowerCase(),password})});
   const d=await r.json();if(!r.ok)throw new Error(d.error||'Sign in failed');
   router.replace('/admin');
  }catch(e:any){setError(e.message||'Unable to sign in');}finally{setBusy(false);}
 }
 return <main className="login-page">
  <section className="login-art" style={{backgroundImage:'url(/login-2560x1440.jpg)'}}>
   <div className="brand" style={{padding:0,border:0}}>
    <div className="brand-mark"><Gauge size={22}/></div>
    <div><div className="brand-name">SREE LAXMI</div><div className="brand-sub">AUTOMOBILES</div></div>
   </div>
   <div>
    <div className="eyebrow">SREE LAXMI AUTOMOBILES · BUSINESS MANAGEMENT</div>
    <h1>Built around your business. Ready for every day.</h1>
    <p>Sales, stock, workshop operations, purchasing and accounts — together in one workspace.</p>
   </div>
   <div style={{fontSize:10,color:'#d4d4d8',letterSpacing:'.5px'}}>SECURE STAFF ACCESS · SREE LAXMI AUTOMOBILES</div>
  </section>
  <section className="login-form-side">
   <form className="login-card" onSubmit={submit}>
    <div className="stat-icon" style={{width:42,height:42,marginBottom:22}}><ShieldCheck size={19}/></div>
    <div className="eyebrow">ADMIN LOGIN</div>
    <h2>Welcome back</h2>
    <p>Sign in to manage the public website and store content.</p>
    <div className="form-field"><label htmlFor="username">USERNAME</label><input id="username" className="field" value={username} onChange={e=>setUsername(e.target.value)} placeholder="Enter username" autoComplete="username" required/></div>
    <div className="form-field"><label htmlFor="password">PASSWORD</label><input id="password" className="field" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter password" autoComplete="current-password" required/></div>
    {error&&<div className="notice">{error}</div>}
    <button className="btn" style={{width:'100%',justifyContent:'center',marginTop:8,padding:12}} disabled={busy}>{busy?'Signing in…':'Sign in'} <ArrowRight size={15}/></button>
    <div style={{display:'flex',alignItems:'center',gap:7,marginTop:22,color:'#71717a',fontSize:10}}><ShieldCheck size={14}/> Protected administrator and staff access</div>
   </form>
  </section>
 </main>;
}
