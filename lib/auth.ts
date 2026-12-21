import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
function getSecret() {
  if (process.env.NODE_ENV === 'production' && !process.env.AUTH_SECRET) throw new Error('AUTH_SECRET must be configured in production');
  return new TextEncoder().encode(process.env.AUTH_SECRET || 'local-development-only-secret-change-this');
}
export async function createSession(username: string) { return new SignJWT({ username, role: username === (process.env.ADMIN_USERNAME || 'admin') ? 'admin' : 'staff' }).setProtectedHeader({alg:'HS256'}).setIssuedAt().setExpirationTime('12h').sign(getSecret()); }
export async function getSession() { const token = (await cookies()).get('sla_session')?.value; if (!token) return null; try { const {payload} = await jwtVerify(token, getSecret()); return payload as {username:string;role:string}; } catch { return null; } }
