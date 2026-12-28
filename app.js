const $=s=>document.querySelector(s);
const notice=(msg,error=false)=>{const n=$('#notice');n.textContent=msg;n.className='notice show'+(error?' error':'')};
$('#registration').addEventListener('submit',async e=>{
 e.preventDefault();const form=e.currentTarget,button=$('#submit');button.disabled=true;button.textContent='جارٍ إنشاء الرمز…';
 try{
  const data=new FormData(form);
  const response=await fetch('/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:data.get('name'),wallet:data.get('wallet')})});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||'تعذر إنشاء الرمز. حاول لاحقاً.');
  form.hidden=true;$('#receipt').hidden=false;$('#share-code').value=result.code;
 }catch(err){notice(err.message,true);button.disabled=false;button.innerHTML='إنشاء رمز المشاركة <span>←</span>'}
});
$('#copy-code').addEventListener('click',async()=>{
 const field=$('#share-code');try{await navigator.clipboard.writeText(field.value);$('#copy-code').textContent='تم النسخ';}
 catch{field.focus();field.select();try{document.execCommand('copy');$('#copy-code').textContent='تم النسخ'}catch{$('#copy-code').textContent='حدد الرمز وانسخه يدوياً'}}
});
$('#verification').addEventListener('submit',async e=>{
 e.preventDefault();const result=$('#verify-result');result.className='notice show';result.textContent='جارٍ التحقق…';
 try{const code=new FormData(e.currentTarget).get('code');const r=await fetch('/api/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})});const d=await r.json();if(!r.ok)throw new Error(d.error||'تعذر التحقق.');
 if(!d.valid){result.className='notice show error';result.textContent=d.error||'الرمز غير صالح.';return}
 result.className='notice show';result.replaceChildren();const title=document.createElement('strong');title.textContent='الرمز صحيح وغير منتهي الصلاحية';const details=document.createElement('p');details.textContent='الاسم: '+d.name+' | المحفظة: '+d.wallet+' | تاريخ الإصدار: '+new Date(d.issued_at).toLocaleString('ar');result.append(title,details);
 }catch(err){result.className='notice show error';result.textContent=err.message}
});