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