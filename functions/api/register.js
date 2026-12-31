import {json,fail,sameOrigin} from "./_utils.js";
import {signPayload} from "./_signed.js";
import {ensureCampaignSchema} from "./_campaign-db.js";

function makeParticipationCode() {
 const bytes = crypto.getRandomValues(new Uint8Array(4));
 return "ZYN-" + Array.from(bytes, b => b.toString(16).padStart(2,"0")).join("").toUpperCase();
}

export async function onRequestPost({request,env}) {
 if(!sameOrigin(request)) return fail("طلب غير صالح.",403);
 if(!env.CAMPAIGN_DB) return fail("قاعدة بيانات الحملة غير مربوطة بعد.",503);
 let form;
 try { form=await request.formData(); } catch { return fail("بيانات المشاركة غير صالحة."); }
 const name=String(form.get("name")||"").trim().normalize("NFC");
 const piUsername=String(form.get("pi_username")||"").trim().replace(/^@/,"").toLowerCase();
 const wallet=String(form.get("wallet")||"").trim().toUpperCase();
 const proof=form.get("proof");
 const attested=String(form.get("attested")||"") === "true";
 const visitedStore=String(form.get("visited_store")||"") === "true";
 const submittedRating=String(form.get("submitted_rating")||"") === "true";
 if(name.length<2||name.length>80) return fail("الاسم يجب أن يكون بين حرفين و80 حرفاً.");
 if(!/^[a-zA-Z0-9_]{3,40}$/.test(piUsername)) return fail("اسم Pi Username غير صالح.");
 if(!/^G[A-Z2-7]{55}$/.test(wallet)) return fail("عنوان محفظة Pi غير صحيح. أدخل العنوان العام الكامل الذي يبدأ بحرف G.");
 if(!(proof instanceof File)||proof.size<1||proof.size>5*1024*1024) return fail("أرفق صورة إثبات لا تتجاوز 5 ميغابايت.");
 if(!["image/jpeg","image/png","image/webp"].includes(proof.type)) return fail("صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WEBP.");
 if(!visitedStore||!submittedRating) return fail("يجب تأكيد زيارة المتجر وإرسال تقييم النجوم قبل التسجيل.");
 if(!attested) return fail("يجب تأكيد صحة البيانات والإقرارات.");
 if(!env.CAMPAIGN_SIGNING_SECRET||String(env.CAMPAIGN_SIGNING_SECRET).length<32) return fail("خدمة إصدار الرموز غير مهيأة بعد.",503);
 try {
  await ensureCampaignSchema(env.CAMPAIGN_DB);
  const digest=await crypto.subtle.digest("SHA-256",await proof.arrayBuffer());
  const evidenceHash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  const issuedAt=new Date().toISOString();
  const participationCode=makeParticipationCode();
  const payload={v:3,name,pi_username:piUsername,wallet,participation_code:participationCode,issued_at:issuedAt,expires_at:new Date(Date.now()+30*24*60*60*1000).toISOString(),nonce:crypto.randomUUID(),evidence_sha256:evidenceHash,claim:"user_attested_store_review",claims:{store_visited:visitedStore,rating_submitted:submittedRating}};
  await signPayload(payload,env.CAMPAIGN_SIGNING_SECRET);

  const results=await env.CAMPAIGN_DB.batch([
   env.CAMPAIGN_DB.prepare(
    "INSERT INTO campaign_participants (wallet,name,pi_username,participation_code,created_at,assigned_to) SELECT ?,?,?,?,?,next_assignee FROM campaign_counter WHERE id=1 AND remaining>0 AND NOT EXISTS (SELECT 1 FROM campaign_evidence WHERE sha256=?) ON CONFLICT(wallet) DO NOTHING"
   ).bind(wallet,name,piUsername,participationCode,issuedAt,evidenceHash),
   env.CAMPAIGN_DB.prepare(
    "INSERT INTO campaign_evidence (sha256,wallet,evidence_type,created_at) SELECT ?,?,'store_support',? WHERE changes()>0"
   ).bind(evidenceHash,wallet,issuedAt),
   env.CAMPAIGN_DB.prepare(
    "UPDATE campaign_counter SET remaining=remaining-1,next_assignee=CASE next_assignee WHEN 'A' THEN 'F' ELSE 'A' END,updated_at=? WHERE id=1 AND remaining>0 AND changes()>0"
   ).bind(issuedAt)
  ]);
  const inserted=Number(results?.[0]?.meta?.changes||0);
  if(inserted<1) {
   const existing=await env.CAMPAIGN_DB.prepare("SELECT 1 AS found FROM campaign_participants WHERE wallet=?").bind(wallet).first();
   if(existing) return fail("هذه المحفظة مسجلة مسبقاً في الحملة.",409);
   const duplicateProof=await env.CAMPAIGN_DB.prepare("SELECT 1 AS found FROM campaign_evidence WHERE sha256=?").bind(evidenceHash).first();
   if(duplicateProof) return fail("تم استخدام صورة الإثبات نفسها في مشاركة سابقة.",409);
   return fail("اكتمل العدد المستهدف للمشاركين.",409);
  }
  const participant=await env.CAMPAIGN_DB.prepare("SELECT assigned_to FROM campaign_participants WHERE wallet=?").bind(wallet).first();
  const assignedTo=participant?.assigned_to;
  if(!["A","F"].includes(assignedTo)) return fail("تعذر تثبيت جهة معالجة المشاركة. حاول مجدداً.",503);
  return json({ok:true,registered:true,status:"registered",name,pi_username:piUsername,wallet,participation_code:participationCode,assigned_to:assignedTo,issued_at:issuedAt,reward_pi:0.5,review_required:true},201);
 } catch {
  return fail("تعذر تسجيل المشاركة حالياً. تحقق من ربط قاعدة البيانات ثم حاول مجدداً.",503);
 }
}
