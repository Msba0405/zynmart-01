const $=s=>document.querySelector(s);
const notice=(msg,error=false)=>{const n=$('#notice');n.textContent=msg;n.className='notice show'+(error?' error':'');};
const REGISTRY_KEY='zynmart_registered_wallets_v1';
const normalizedWallet=value=>String(value||'').trim().toUpperCase();
const readRegisteredWallets=()=>{try{const value=JSON.parse(localStorage.getItem(REGISTRY_KEY)||'[]');return Array.isArray(value)?value:[]}catch{return []}};
const isWalletRegistered=value=>!!value&&readRegisteredWallets().includes(normalizedWallet(value));
const walletInput=$('#registration [name="wallet"]');
const duplicateState=$('#duplicate-state');
const submitButton=$('#submit');
const counterDisplay=$('#remaining-count');
const updateCounter=async()=>{try{const response=await fetch('/api/counter',{cache:'no-store'});const result=await response.json();if(!response.ok||!Number.isFinite(Number(result.count)))throw new Error('counter unavailable');counterDisplay.textContent=String(result.count).padStart(4,'0');}catch{counterDisplay.textContent='—';}};
const updateDuplicateState=()=>{const duplicate=isWalletRegistered(walletInput.value);duplicateState.hidden=!duplicate;if(duplicate){duplicateState.textContent='هذه المحفظة مسجلة مسبقاً في الحملة، ولا يمكن استخدامها لتسجيل مشاركة أخرى.';submitButton.disabled=true;}else{duplicateState.textContent='';submitButton.disabled=false;}return duplicate;};
walletInput.addEventListener('input',updateDuplicateState);walletInput.addEventListener('change',updateDuplicateState);
updateCounter();setInterval(updateCounter,20000);
$('#registration').addEventListener('submit',async e=>{
 e.preventDefault();const form=e.currentTarget,button=$('#submit'),proof=$('#proof').files[0];
 if(updateDuplicateState()){notice('هذه المحفظة مسجلة مسبقاً في الحملة، ولا يمكن استخدامها لتسجيل مشاركة أخرى.',true);return;}
 if(!proof){notice('أرفق صورة الإثبات أولاً.',true);return;}
 if(!['image/jpeg','image/png','image/webp'].includes(proof.type)||proof.size>5*1024*1024){notice('الصورة يجب أن تكون JPG أو PNG أو WEBP وبحجم لا يتجاوز 5 ميغابايت.',true);return;}
 button.disabled=true;button.querySelector('span').textContent='جارٍ فحص المشاركة…';
 try{
  const response=await fetch('/api/register',{method:'POST',body:new FormData(form)});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||'تعذر إتمام المشاركة. حاول لاحقاً.');
  try{const wallets=readRegisteredWallets(),normalized=normalizedWallet(result.wallet);if(!wallets.includes(normalized)){wallets.push(normalized);localStorage.setItem(REGISTRY_KEY,JSON.stringify(wallets));}}catch{}
  $('#receipt-code').textContent=result.participation_code||'—';
  $('#receipt-name').textContent='الاسم: '+result.name;
  $('#receipt-username').textContent='Pi Username: '+result.pi_username;
  $('#receipt-wallet').textContent='محفظة Pi: '+result.wallet;
  $('#share-status').textContent='تم تسجيل الطلب بعد فحوصات البيانات والملف. لا يعني ذلك تحققاً آلياً من التصفح أو نشر التقييم. مكافأة 0.5 Pi تُصرف يدوياً وفق شروط الحملة.';
  const telegramStatus=$('#telegram-status');
  if(result.telegram_status==='sent'){
   telegramStatus.textContent='وصل إشعار مشاركتك إلى المجموعة. تفاصيله لا تظهر هنا؛ افتح مجموعة Telegram لتكتشف النتيجة.';
   telegramStatus.dataset.state='sent';
  }else{
   telegramStatus.textContent='تم تسجيل مشاركتك، لكن لم يتأكد نشر إشعارها في المجموعة بعد. لا تعتبر النتيجة معلنة حتى يظهر الإشعار هناك. حاول زيارة المجموعة لاحقاً.';
   telegramStatus.dataset.state='pending';
  }
  form.hidden=true;$('#receipt').hidden=false;await updateCounter();
  $('#receipt').scrollIntoView({behavior:'smooth',block:'center'});
 }catch(err){notice(err.message,true);button.disabled=false;button.querySelector('span').textContent='تأكيد المشاركة';}
});
$('#copy-code').addEventListener('click',async()=>{const code=$('#receipt-code').textContent;try{await navigator.clipboard.writeText(code);$('#copy-code').textContent='تم نسخ الرقم';}catch{$('#copy-code').textContent='تعذر النسخ';}});
$('#finish').addEventListener('click',()=>{$('#receipt').hidden=true;$('#registration').reset();$('#registration').hidden=false;$('#notice').textContent='انتهت الجلسة. شكراً لمشاركتك.';$('#notice').className='notice show';$('#submit').disabled=false;$('#submit').querySelector('span').textContent='تأكيد المشاركة';window.scrollTo({top:0,behavior:'smooth'});});
