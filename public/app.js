const $=s=>document.querySelector(s);
const notice=(msg,error=false)=>{const n=$('#notice');n.textContent=msg;n.className='notice show'+(error?' error':'')};
$('#store-link').addEventListener('click',()=>{try{sessionStorage.setItem('zynmart_store_opened','1')}catch{}});
$('#registration').addEventListener('submit',async e=>{
 e.preventDefault();const form=e.currentTarget,button=$('#submit'),proof=$('#proof').files[0];
 if(sessionStorage.getItem('zynmart_store_opened')!=='1'){notice('افتح متجر ZYNMART من الرابط أولاً، أكمل التقييم، ثم ارجع لإصدار الرمز.',true);return}
 if(!proof){notice('أرفق صورة شاشة التقييم أولاً.',true);return}
 if(!['image/jpeg','image/png','image/webp'].includes(proof.type)||proof.size>5*1024*1024){notice('الصورة يجب أن تكون JPG أو PNG أو WEBP وبحجم لا يتجاوز 5 ميغابايت.',true);return}
 button.disabled=true;button.textContent='جارٍ إصدار الرمز…';
 try{
  const data=new FormData(form);
  const response=await fetch('/api/register',{method:'POST',body:data});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||'تعذر إصدار الرمز. حاول لاحقاً.');
  $('#share-code').value=result.code;$('#receipt-wallet').textContent='عنوان المحفظة: '+result.wallet;
  form.hidden=true;$('#receipt').hidden=false;
  // Remove the selected image reference immediately; the server never stores the file.
  $('#proof').value='';
 }catch(err){notice(err.message,true);button.disabled=false;button.textContent='إصدار رمز المشاركة الموقّع ←'}
});
$('#copy-code').addEventListener('click',async()=>{
 const field=$('#share-code');try{await navigator.clipboard.writeText(field.value);$('#copy-code').textContent='تم النسخ';}
 catch{field.focus();field.select();try{document.execCommand('copy');$('#copy-code').textContent='تم النسخ'}catch{$('#copy-code').textContent='حدد الرمز وانسخه يدوياً'}}
});
$('#finish').addEventListener('click',()=>{ $('#share-code').value='';$('#receipt-wallet').textContent='';try{sessionStorage.removeItem('zynmart_store_opened')}catch{}$('#receipt').hidden=true;$('#registration').reset();$('#registration').hidden=false;$('#notice').textContent='تم مسح بيانات المشاركة من هذه الصفحة.';$('#notice').className='notice show';$('#submit').disabled=false;$('#submit').textContent='إصدار رمز المشاركة الموقّع ←';window.scrollTo({top:0,behavior:'smooth'});});
$('#verification').addEventListener('submit',async e=>{
 e.preventDefault();const result=$('#verify-result');result.className='notice show';result.textContent='جارٍ التحقق…';
 try{const code=new FormData(e.currentTarget).get('code');const r=await fetch('/api/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})});const d=await r.json();if(!r.ok)throw new Error(d.error||'تعذر التحقق.');
 if(!d.valid){result.className='notice show error';result.textContent=d.error||'الرمز غير صالح.';return}
 result.className='notice show';result.replaceChildren();const title=document.createElement('strong');title.textContent='الرمز صحيح وغير منتهي الصلاحية';const details=document.createElement('p');details.textContent='الاسم: '+d.name+' | المحفظة: '+d.wallet+' | تاريخ الإصدار: '+new Date(d.issued_at).toLocaleString('ar');const instruction=document.createElement('p');instruction.className='hint';instruction.textContent='انسخ بيانات المشاركة التالية وأرسلها في مجموعة Telegram الخاصة بالحملة للحصول على المكافأة بعد المراجعة.';const copy=document.createElement('button');copy.type='button';copy.className='primary';copy.textContent='نسخ بيانات المشاركة لإرسالها إلى Telegram';copy.addEventListener('click',async()=>{const message='رمز مشاركة ZYNMART: '+code+'\\nالاسم: '+d.name+'\\nمحفظة Pi: '+d.wallet;try{await navigator.clipboard.writeText(message);copy.textContent='تم النسخ — أرسلها إلى مجموعة Telegram';}catch{const area=document.createElement('textarea');area.value=message;area.dir='ltr';result.append(area);area.focus();area.select();try{document.execCommand('copy');copy.textContent='تم النسخ — أرسلها إلى مجموعة Telegram';}catch{copy.textContent='حدد النص وانسخه يدوياً';}}});result.append(title,details,instruction,copy);
 }catch(err){result.className='notice show error';result.textContent=err.message}
});