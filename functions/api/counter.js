import {json,fail} from "./_utils.js";
import {ensureCampaignSchema} from "./_campaign-db.js";

export async function onRequestGet({env}) {
  if (!env.CAMPAIGN_DB) return fail("قاعدة بيانات الحملة غير مربوطة بعد.",503);
  try {
    await ensureCampaignSchema(env.CAMPAIGN_DB);
    const row = await env.CAMPAIGN_DB.prepare(
      "SELECT total_count FROM campaign_counter WHERE id = 1"
    ).first();
    const count = Number(row?.total_count ?? 0);
    return json({ok:true,count,display:String(count).padStart(4,"0"),open:true});
  } catch {
    return fail("تعذر قراءة عداد المشاركين حالياً.",503);
  }
}
