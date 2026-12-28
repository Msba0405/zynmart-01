import {json,fail,sameOrigin} from "./_utils.js";
import {signPayload} from "./_signed.js";
import {ensureCampaignSchema} from "./_campaign-db.js";

export async function onRequestPost({request,env}) {
 if(!sameOrigin(request)) return fail("طلب غير صالح.",403);
 if(!env.CAMPAIGN_DB) return fail("قاعدة بيانات الحملة غير مربوطة بعد.",503);
 let form;
 try { form=await request.formData(); } catch { return fail("بيانات المشاركة غير صالحة."); }
 const name=String(form.get("name")||"").trim().normalize("NFC");
 const wallet=String(form.get("wallet")||"").trim().toUpperCase();
 const proof=form.get("proof");
 const attested=String(form.get("attested")||"") === "true";
 if(name.length<2||name.length>80) return fail("الاسم يجب أن يكون بين حرفين و80 حرفاً.");
 if(!/^G[A-Z2-7]{55}$/.test(wallet)) return fail("عنوان محفظة Pi غير صحيح. أدخل العنوان العام الكامل الذي يبدأ بحرف G.");
 if(!(proof instanceof File)||proof.size<1||proof.size>5*1024*1024) return fail("أرفق صورة إثبات لا تتجاوز 5 ميغابايت.");
 if(!["image/jpeg","image/png","image/webp"].includes(proof.type)) return fail("صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WEBP.");
 if(!attested) return fail("يجب تأكيد إتمام تقييم المتجر بخمس نجوم.");
 if(!env.CAMPAIGN_SIGNING_SECRET||String(env.CAMPAIGN_SIGNING_SECRET).length<32) return fail("خدمة إصدار الرموز غير مهيأة بعد.",503);
 try {
  await ensureCampaignSchema(env.CAMPAIGN_DB);
  const digest=await crypto.subtle.digest("SHA-256",await proof.arrayBuffer());
  const evidenceHash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  const issuedAt=new Date().toISOString();
  const payload={v:2,name,wallet,issued_at:issuedAt,expires_at:new Date(Date.now()+30*24*60*60*1000).toISOString(),nonce:crypto.randomUUID(),evidence_sha256:evidenceHash,claim:"user_attested_five_star_review"};
  await signPayload(payload,env.CAMPAIGN_SIGNING_SECRET);

  const results=await env.CAMPAIGN_DB.batch([
   env.CAMPAIGN_DB.prepare(
    "INSERT INTO campaign_participants (wallet,name,created_at) SELECT ?,?,? WHERE (SELECT remaining FROM campaign_counter WHERE id=1)>0 ON CONFLICT(wallet) DO NOTHING"
   ).bind(wallet,name,issuedAt),
   env.CAMPAIGN_DB.prepare(
    "UPDATE campaign_counter SET remaining=remaining-1,updated_at=? WHERE id=1 AND remaining>0 AND changes()>0"
   ).bind(issuedAt)
  ]);
  const inserted=Number(results?.[0]?.meta?.changes||0);
  if(inserted<1) {
   const existing=await env.CAMPAIGN_DB.prepare("SELECT 1 AS found FROM campaign_participants WHERE wallet=?").bind(wallet).first();
   if(existing) return fail("هذه المحفظة مسجلة مسبقاً في الحملة.",409);
   return fail("اكتمل العدد المستهدف للمشاركين.",409);
  }
  return json({ok:true,verified:true,name,wallet,issued_at:issuedAt},201);
 } catch {
  return fail("تعذر تسجيل المشاركة حالياً. تحقق من ربط قاعدة البيانات ثم حاول مجدداً.",503);
 }
}
