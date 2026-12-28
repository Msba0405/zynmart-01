import {json,fail,sameOrigin} from "./_utils.js";
import {signPayload} from "./_signed.js";
export async function onRequestPost({request,env}){
 if(!sameOrigin(request))return fail("طلب غير صالح.",403);
 let form;try{form=await request.formData()}catch{return fail("بيانات المشاركة غير صالحة.")};
 const name=String(form.get("name")||"").trim().normalize("NFC");
 const wallet=String(form.get("wallet")||"").trim().toUpperCase();
 const proof=form.get("proof");
 const attested=String(form.get("attested")||"") === "true";
 if(name.length<2||name.length>80)return fail("الاسم يجب أن يكون بين حرفين و80 حرفاً.");
 if(!/^G[A-Z2-7]{55}$/.test(wallet))return fail("عنوان محفظة Pi غير صحيح. أدخل العنوان العام الكامل الذي يبدأ بحرف G.");
 if(!(proof instanceof File)||proof.size<1||proof.size>5*1024*1024)return fail("أرفق صورة إثبات لا تتجاوز 5 ميغابايت.");
 if(!["image/jpeg","image/png","image/webp"].includes(proof.type))return fail("صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WEBP.");
 if(!attested)return fail("يجب تأكيد إتمام تقييم المتجر بخمس نجوم.");
 if(!env.CAMPAIGN_SIGNING_SECRET||String(env.CAMPAIGN_SIGNING_SECRET).length<32)return fail("خدمة إصدار الرموز غير مهيأة بعد.",503);
 // A persistent KV registry is required to reject a wallet already registered.
 if(!env.CAMPAIGN_REGISTRY_KV)return fail("منع تكرار المحافظ غير مفعّل بعد. يلزم ربط مساحة KV باسم CAMPAIGN_REGISTRY_KV في Cloudflare.",503);
 const key="wallet:"+wallet;
 try{
  const existing=await env.CAMPAIGN_REGISTRY_KV.get(key);
  if(existing)return fail("هذه المحفظة مسجلة مسبقاً في الحملة. لا يمكنها إنشاء مشاركة ثانية.",409);
  // Process evidence in memory only; only its digest is included in the signed record.
  const digest=await crypto.subtle.digest("SHA-256",await proof.arrayBuffer());
  const evidenceHash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  const issuedAt=new Date().toISOString();
  const payload={v:2,name,wallet,issued_at:issuedAt,expires_at:new Date(Date.now()+30*24*60*60*1000).toISOString(),nonce:crypto.randomUUID(),evidence_sha256:evidenceHash,claim:"user_attested_five_star_review"};
  const code=await signPayload(payload,env.CAMPAIGN_SIGNING_SECRET);
  const record={name,wallet,code,issued_at:issuedAt,expires_at:payload.expires_at,evidence_sha256:evidenceHash,status:"pending_manual_review"};
  // KV stores one registration per wallet; the token is never returned to the participant.
  await env.CAMPAIGN_REGISTRY_KV.put(key,JSON.stringify(record),{expirationTtl:60*24*60*60});
  return json({ok:true,verified:true,name,wallet,issued_at:issuedAt},201);
 }catch{return fail("تعذر تسجيل المشاركة حالياً. حاول مرة أخرى لاحقاً.",503)}
}