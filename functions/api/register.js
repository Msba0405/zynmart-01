import {json,fail,body,sameOrigin} from "./_utils.js";
import {signPayload} from "./_signed.js";
export async function onRequestPost({request,env}){
 if(!sameOrigin(request))return fail("طلب غير صالح.",403);
 const d=await body(request);if(!d)return fail("بيانات غير صالحة.");
 const name=String(d.name||"").trim().normalize("NFC");
 const wallet=String(d.wallet||"").trim().toUpperCase();
 if(name.length<2||name.length>80)return fail("الاسم يجب أن يكون بين حرفين و80 حرفاً.");
 if(!/^G[A-Z2-7]{55}$/.test(wallet))return fail("عنوان محفظة Pi غير صحيح. أدخل العنوان العام الكامل الذي يبدأ بحرف G.");
 if(!env.CAMPAIGN_SIGNING_SECRET||String(env.CAMPAIGN_SIGNING_SECRET).length<32)return fail("خدمة إنشاء الرموز غير مهيأة بعد. يرجى المحاولة لاحقاً.",503);
 const payload={v:1,name,wallet,issued_at:new Date().toISOString(),expires_at:new Date(Date.now()+30*24*60*60*1000).toISOString(),nonce:crypto.randomUUID()};
 try{const code=await signPayload(payload,env.CAMPAIGN_SIGNING_SECRET);return json({ok:true,code},201)}
 catch{return fail("تعذر إنشاء رمز المشاركة حالياً.",503)}
}