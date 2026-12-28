import {json,fail} from "./_utils.js";
import {ensureCampaignSchema} from "./_campaign-db.js";

export async function onRequestGet({env}) {
  if (!env.CAMPAIGN_DB) return fail("قاعدة بيانات الحملة غير مربوطة بعد.",503);
  try {
    await ensureCampaignSchema(env.CAMPAIGN_DB);
    const row = await env.CAMPAIGN_DB.prepare(
      "SELECT remaining FROM campaign_counter WHERE id = 1"
    ).first();
    return json({ok:true,remaining:Number(row?.remaining ?? 1000),target:1000});
  } catch {
    return fail("تعذر قراءة عداد المشاركين حالياً.",503);
  }
}
