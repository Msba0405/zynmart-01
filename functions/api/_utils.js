export const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...headers}});
export const fail=(message,status=400)=>json({error:message},status);
export const sameOrigin=request=>{const origin=request.headers.get("Origin");return !!origin&&origin===new URL(request.url).origin;};
export async function body(request){try{return await request.json()}catch{return null}}
export const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
export async function sha256(value){return hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value)))}
export function cookie(request,name){const raw=request.headers.get("Cookie")||"";for(const part of raw.split(";")){const i=part.trim().indexOf("=");if(i>0&&part.trim().slice(0,i)===name)return part.trim().slice(i+1)}return null}
export async function requireAdmin(request,env){if(!env.DB)return {error:fail("قاعدة البيانات غير مربوطة بعد.",503)};const token=cookie(request,"zyn_admin");if(!token)return {error:fail("يلزم تسجيل دخول الإدارة.",401)};const hash=await sha256(token);const row=await env.DB.prepare("SELECT token_hash FROM admin_sessions WHERE token_hash=? AND expires_at>?").bind(hash,Math.floor(Date.now()/1000)).first();if(!row)return {error:fail("انتهت جلسة الإدارة. سجّل الدخول مجدداً.",401)};return {ok:true,hash};}
export function randomToken(){const b=new Uint8Array(32);crypto.getRandomValues(b);return hex(b)}
export function cookieHeader(value,maxAge){return `zyn_admin=${value}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;}