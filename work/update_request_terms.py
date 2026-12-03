from pathlib import Path
p=Path(__file__).resolve().parents[1]/'web/requests.js'
s=p.read_text(encoding='utf8')
def replace(a,b):
 global s
 assert a in s,a[:100]
 s=s.replace(a,b)
replace('<p id="request-explanation"></p><label>Пікір','<p id="request-explanation"></p><label>Кітапты неше күнге аласыз?<select name="loanDays" required><option value="">Күн санын таңдаңыз</option>${Array.from({length:10},(_,i)=>`<option value="${i+1}">${i+1} күн</option>`).join(\'\')}</select></label><small>Ең көбі 10 күн. Мерзім кітап нақты берілген күннен есептеледі.</small><label id="request-comment-label">Пікір')
replace('<label>Қайтару мерзімі<input type="date" name="dueDate"></label><label>Бас тарту себебі<textarea name="resolution" maxlength="500" rows="3"></textarea></label>','<div id="process-term"><p id="process-term-summary"></p><p id="process-due-summary"></p></div><label id="process-rejection-label" hidden>Бас тарту себебі<textarea name="resolution" maxlength="500" rows="3" disabled></textarea></label>')
replace('<small>${r.source===\'ai\'?\'Мори-тян ұсынысы\':\'Каталогтан\'}</small>','<small>${r.source===\'ai\'?\'Мори-тян ұсынысы\':\'Каталогтан\'}</small><p><strong>Оқырман таңдаған мерзім: ${r.loanDays?`${r.loanDays} күн`:\'Таңдалмаған\'}</strong></p>')
replace('`<button class="secondary" data-cancel-request="${esc(r.id)}">Бас тарту</button>`','`<button class="secondary" data-edit-term="${esc(r.id)}">${r.loanDays?\'Мерзімді өзгерту\':\'Мерзімді таңдау\'}</button><button class="secondary" data-cancel-request="${esc(r.id)}">Бас тарту</button>`')
replace('f.reset();f.elements.bookId.value=id;',"f.reset();delete f.dataset.requestId;$('#request-comment-label').hidden=false;f.elements.bookId.value=id;")
start=s.index("const date=new Date();date.setDate(date.getDate()+14);")
end=s.index("$('#process-error').hidden=true;",start)
s=s[:start]+"const ready=!library.active(r.bookId)&&pendingRequests(r.bookId)[0]?.id===r.id&&Boolean(r.loanDays);f.elements.action.options[0].disabled=!ready;if(!ready)f.elements.action.value='reject';$('#process-term-summary').textContent=r.loanDays?`Оқырман таңдаған мерзім: ${r.loanDays} күн`:'Оқырман мерзімді әлі таңдамаған. Оны оқырман өз бөлімінде таңдай алады.';const due=new Date();due.setDate(due.getDate()+(r.loanDays||0));$('#process-due-summary').textContent=r.loanDays?'Бүгін берілсе, қайтару күні: '+due.toLocaleDateString('kk-KZ'):'';updateProcessFields();"+s[end:]
replace("try{await library.requestBook(f.elements.bookId.value,profile,f.elements.comment.value,f.elements.source.value);", "try{if(f.dataset.requestId)await library.setRequestDays(f.dataset.requestId,profile,f.elements.loanDays.value);else await library.requestBook(f.elements.bookId.value,profile,f.elements.comment.value,f.elements.source.value,f.elements.loanDays.value);")
replace("f.elements.dueDate.value,f.elements.resolution.value", "undefined,f.elements.resolution.value")
replace("const id=f.elements.bookId.value,source=f.elements.source.value,comment=f.elements.comment.value;await openBookRequest(id,source);f.elements.comment.value=comment;", "await library.refresh();render();")
replace("renderRequests();\n", """function updateProcessFields(){
 const f=$('#request-process-form'),reject=f.elements.action.value==='reject';
 $('#process-rejection-label').hidden=!reject;f.elements.resolution.disabled=!reject;f.elements.resolution.required=reject;
 $('#process-term').hidden=reject;
}
$('#request-process-form').elements.action.addEventListener('change',updateProcessFields);
document.addEventListener('click',e=>{const b=e.target.closest('[data-edit-term]');if(!b)return;try{
 if(role!=='reader')return;const r=library.state.requests.find(r=>r.id===b.dataset.editTerm&&r.readerId===profile&&r.status==='pending');if(!r)throw Error('Белсенді таңдау табылмады.');
 const f=$('#book-request-form');f.reset();f.dataset.requestId=r.id;f.elements.bookId.value=r.bookId;f.elements.loanDays.value=r.loanDays||'';
 $('#book-request-title').textContent='Алу мерзімін таңдау';$('#request-submit').textContent='Мерзімді сақтау';$('#request-book-name').textContent=library.book(r.bookId).title;$('#request-reader-name').textContent=library.reader(profile).name;$('#request-explanation').textContent='Қанша күнге алатыныңызды таңдаңыз. Кезектегі орныңыз сақталады.';$('#request-comment-label').hidden=true;$('#request-error').hidden=true;$('#book-request-dialog').showModal();
 }catch(err){notify(err.message,true);}});
renderRequests();
""")
p.write_text(s,encoding='utf8')
