const $=s=>document.querySelector(s);
const notice=(msg,error=false)=>{const n=$('#notice');n.textContent=msg;n.className='notice show'+(error?' error':'');};
const REGISTRY_KEY='zynmart_registered_wallets_v1';
const normalizedWallet=value=>String(value||'').trim().toUpperCase();
const readRegisteredWallets=()=>{try{const value=JSON.parse(localStorage.getItem(REGISTRY_KEY)||'[]');return Array.isArray(value)?value:[]}catch{return []}};
const isWalletRegistered=value=>!!value&&readRegisteredWallets().includes(normalizedWallet(value));
const walletInput=$('#registration [name="wallet"]');
const duplicateState=$('#duplicate-state');
const submitButton=$('#submit');
const remainingCount=$('#remaining-count');
const updateCounter=async()=>{try{const response=await fetch('/api/counter',{cache:'no-store'});const result=await response.json();if(!response.ok||!Number.isFinite(Number(result.remaining)))throw new Error('counter unavailable');remainingCount.textContent=String(result.remaining);}catch{remainingCount.textContent='—';}};
const updateDuplicateState=()=>{const duplicate=isWalletRegistered(walletInput.value);duplicateState.hidden=!duplicate;if(duplicate){duplicateState.textContent='هذه المحفظة سبق أن شاركت من هذا المتصفح.';submitButton.disabled=true;}else{duplicateState.textContent='';submitButton.disabled=false;}return duplicate;};
walletInput.addEventListener('input',updateDuplicateState);walletInput.addEventListener('change',updateDuplicateState);
// Opening the store is navigation only; it is not treated as proof of browsing or rating.
updateCounter();setInterval(updateCounter,20000);
$('#registration').addEventListener('submit',async e=>{
 e.preventDefault();const form=e.currentTarget,button=$('#submit'),proof=$('#proof').files[0];
 if(updateDuplicateState()){notice('هذه المحفظة سبق أن شاركت من هذا المتصفح.',true);return;}
 if(!proof){notice('أرفق صورة الإثبات أولاً.',true);return;}
 if(!['image/jpeg','image/png','image/webp'].includes(proof.type)||proof.size>5*1024*1024){notice('الصورة يجب أن تكون JPG أو PNG أو WEBP وبحجم لا يتجاوز 5 ميغابايت.',true);return;}
 button.disabled=true;button.querySelector('span').textContent='جارٍ فحص المشاركة…';
 try{
  const response=await fetch('/api/register',{method:'POST',body:new FormData(form)});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||'تعذر إتمام المشاركة. حاول لاحقاً.');
  try{const wallets=readRegisteredWallets(),normalized=normalizedWallet(result.wallet);if(!wallets.includes(normalized)){wallets.push(normalized);localStorage.setItem(REGISTRY_KEY,JSON.stringify(wallets));}}catch{}
  $('#receipt-code').textContent=result.participation_code||'—';
  $('#receipt-assignee').textContent=result.assigned_to==='A'?'A':'F';
  $('#receipt-name').textContent='الاسم: '+result.name;
  $('#receipt-username').textContent='Pi Username: '+result.pi_username;
  $('#receipt-wallet').textContent='محفظة Pi: '+result.wallet;
  $('#share-status').textContent='تم تسجيل الطلب بعد فحوصات البيانات والملف. لا يعني ذلك تحققاً آلياً من التصفح أو نشر التقييم. مكافأة 0.5 Pi تُصرف يدوياً وفق شروط الحملة.';
  form.hidden=true;$('#receipt').hidden=false;await updateCounter();
  $('#receipt').scrollIntoView({behavior:'smooth',block:'center'});
 }catch(err){notice(err.message,true);button.disabled=false;button.querySelector('span').textContent='تأكيد المشاركة';}
});
$('#copy-telegram-message').addEventListener('click',async()=>{const mark=$('#receipt-assignee').textContent;const message=`${mark} | مشاركة جديدة\nرقم المشاركة: ${$('#receipt-code').textContent}\nالاسم: ${$('#receipt-name').textContent.replace(/^الاسم: /,'')}\nPi Username: ${$('#receipt-username').textContent.replace(/^Pi Username: /,'')}\nمحفظة Pi: ${$('#receipt-wallet').textContent.replace(/^محفظة Pi: /,'')}\nالمكافأة: 0.5 π\nحالة التسجيل: مسجل`;const button=$('#copy-telegram-message');try{await navigator.clipboard.writeText(message);button.textContent='تم نسخ الرسالة';}catch{button.textContent='تعذر النسخ — انسخ البيانات يدوياً';}});\n$('#copy-code').addEventListener('click',async()=>{const code=$('#receipt-code').textContent;try{await navigator.clipboard.writeText(code);$('#copy-code').textContent='تم نسخ الرقم';}catch{$('#copy-code').textContent='تعذر النسخ';}});
$('#finish').addEventListener('click',()=>{$('#receipt').hidden=true;$('#registration').reset();$('#registration').hidden=false;$('#notice').textContent='انتهت الجلسة. شكراً لمشاركتك.';$('#notice').className='notice show';$('#submit').disabled=false;$('#submit').querySelector('span').textContent='تأكيد المشاركة';window.scrollTo({top:0,behavior:'smooth'});});
