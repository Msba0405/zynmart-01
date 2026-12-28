const enc=new TextEncoder();
const b64url=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const fromB64url=value=>Uint8Array.from(atob(value.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-value.length%4)%4)),c=>c.charCodeAt(0));
async function key(secret){return crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"])}
export async function signPayload(payload,secret){const body=b64url(enc.encode(JSON.stringify(payload)));const signature=await crypto.subtle.sign("HMAC",await key(secret),enc.encode(body));return body+"."+b64url(signature)}
export async function verifyCode(code,secret){
 if(typeof code!=="string"||code.length>3000||!code.includes("."))return null;
 const [body,signature,...extra]=code.split(".");if(!body||!signature||extra.length)return null;
 try{
  const valid=await crypto.subtle.verify("HMAC",await key(secret),fromB64url(signature),enc.encode(body));
  if(!valid)return null;
  const payload=JSON.parse(new TextDecoder().decode(fromB64url(body)));
  if(![1,2].includes(payload.v)||typeof payload.name!=="string"||typeof payload.wallet!=="string"||!/^G[A-Z2-7]{55}$/.test(payload.wallet))return null;
  if(!payload.expires_at||Date.parse(payload.expires_at)<=Date.now())return null;
  if(payload.v===2&&(!/^[a-f0-9]{64}$/.test(payload.evidence_sha256||"")||payload.claim!=="user_attested_five_star_review"))return null;
  return payload;
 }catch{return null}
}