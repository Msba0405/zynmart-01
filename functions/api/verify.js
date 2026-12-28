import {json,fail,body,sameOrigin} from "./_utils.js";
import {verifyCode} from "./_signed.js";
export async function onRequestPost({request,env}){
 if(!sameOrigin(request))return fail("طلب غير صالح.",403);
 const d=await body(request);if(!d||typeof d.code!=="string")return fail("أدخل رمز المشاركة.");
 if(!env.CAMPAIGN_SIGNING_SECRET||String(env.CAMPAIGN_SIGNING_SECRET).length<32)return fail("خدمة التحقق غير مهيأة.",503);
 const payload=await verifyCode(d.code.trim(),env.CAMPAIGN_SIGNING_SECRET);
 if(!payload)return json({valid:false,error:"الرمز غير صحيح أو منتهي الصلاحية."},200);
 return json({valid:true,name:payload.name,wallet:payload.wallet,issued_at:payload.issued_at,expires_at:payload.expires_at,evidence_attached:payload.v===2,evidence_sha256:payload.v===2?payload.evidence_sha256:undefined});
}