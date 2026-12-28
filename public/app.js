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
const updateCounter=async()=>{
 try{
  const response=await fetch('/api/counter',{cache:'no-store'});
  const result=await response.json();
  if(!response.ok||!Number.isFinite(Number(result.remaining)))throw new Error('counter unavailable');
  remainingCount.textContent=String(result.remaining);
 }catch{remainingCount.textContent='—';}
};
const updateDuplicateState=()=>{
 const duplicate=isWalletRegistered(walletInput.value);
 duplicateState.hidden=!duplicate;
 if(duplicate){duplicateState.textContent='مكرر: هذه المحفظة سبق أن شاركت من هذا المتصفح.';submitButton.disabled=true;}
 else{duplicateState.textContent='';submitButton.disabled=false;}
 return duplicate;
};
walletInput.addEventListener('input',updateDuplicateState);
walletInput.addEventListener('change',updateDuplicateState);
$('#store-link').addEventListener('click',()=>{try{sessionStorage.setItem('zynmart_store_opened','1')}catch{}});
updateCounter();
setInterval(updateCounter,15000);
$('#registration').addEventListener('submit',async e=>{
 e.preventDefault();const form=e.currentTarget,button=$('#submit'),proof=$('#proof').files[0];
 if(updateDuplicateState()){notice('مكرر: هذه المحفظة سبق أن شاركت من هذا المتصفح.',true);return;}
 if(sessionStorage.getItem('zynmart_store_opened')!=='1'){notice('افتح متجر ZYNMART من الرابط أولاً، أكمل التقييم، ثم ارجع لإتمام المشاركة.',true);return;}
 if(!proof){notice('أرفق صورة شاشة التقييم أولاً.',true);return;}
 if(!['image/jpeg','image/png','image/webp'].includes(proof.type)||proof.size>5*1024*1024){notice('الصورة يجب أن تكون JPG أو PNG أو WEBP وبحجم لا يتجاوز 5 ميغابايت.',true);return;}
 button.disabled=true;button.textContent='جارٍ فحص المشاركة…';
 try{
  const data=new FormData(form);
  const response=await fetch('/api/register',{method:'POST',body:data});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||'تعذر إتمام المشاركة. حاول لاحقاً.');
  try{const wallets=readRegisteredWallets();const normalized=normalizedWallet(result.wallet);if(!wallets.includes(normalized)){wallets.push(normalized);localStorage.setItem(REGISTRY_KEY,JSON.stringify(wallets));}}catch{}
  $('#receipt-name').textContent='الاسم: '+result.name;
  $('#receipt-wallet').textContent='محفظة Pi: '+result.wallet;
  $('#share-status').textContent='اجتازت المشاركة التحقق التقني الأولي. أرسل البيانات أعلاه إلى مجموعة Telegram؛ تُراجع المكافأة يدوياً.';
  form.hidden=true;$('#receipt').hidden=false;
  $('#proof').value='';
  await updateCounter();
 }catch(err){notice(err.message,true);button.disabled=false;button.textContent='إتمام المشاركة ←';}
});
$('#copy-participation').addEventListener('click',async()=>{
 const message='اجتزت التحقق التقني الأولي في حملة ZYNMART.\nالاسم: '+$('#receipt-name').textContent.replace(/^الاسم: /,'')+'\nمحفظة Pi: '+$('#receipt-wallet').textContent.replace(/^محفظة Pi: /,'');
 const button=$('#copy-participation');
 try{await navigator.clipboard.writeText(message);button.textContent='تم النسخ — أرسلها إلى مجموعة Telegram';}
 catch{const area=document.createElement('textarea');area.value=message;document.body.append(area);area.focus();area.select();try{document.execCommand('copy');button.textContent='تم النسخ — أرسلها إلى مجموعة Telegram';}catch{button.textContent='تعذر النسخ؛ انسخ الاسم والمحفظة يدوياً';}area.remove();}
});
$('#finish').addEventListener('click',()=>{$('#receipt-name').textContent='';$('#receipt-wallet').textContent='';$('#share-status').textContent='';try{sessionStorage.removeItem('zynmart_store_opened')}catch{}$('#receipt').hidden=true;$('#registration').reset();$('#registration').hidden=false;updateDuplicateState();$('#notice').textContent='تم مسح بيانات المشاركة من هذه الصفحة.';$('#notice').className='notice show';$('#submit').disabled=false;$('#submit').textContent='إتمام المشاركة ←';window.scrollTo({top:0,behavior:'smooth'});});
