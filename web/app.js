const $=selector=>document.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storageKey='mangamori-library-v2';
let library;
try{library=new MoriLibrary(JSON.parse(localStorage.getItem(storageKey))||undefined);}catch{library=new MoriLibrary();}
let role='reader',profile=library.state.readers[0].id,view='catalog',filter='all',availability='all',deleteId=null;
const details=$('#details'),reader=$('#reader');
function notify(text,error=false){const box=$('#notice');box.textContent=text;box.classList.toggle('error',error);box.hidden=false;}
function librarian(){if(role!=='librarian')throw Error('Бұл әрекет кітапханашы режимінде ғана қолжетімді.');}
let changing=false;
async function run(action,message){
 if(changing)return;changing=true;
 try{await libraryReady;await action();render();if(message)notify(message);}
 catch(error){if(error.conflict){await library.refresh();render();}notify(error.message,true);}
 finally{changing=false;}
}
const libraryReady=RemoteLibrary.connect(library).then(remote=>{library=remote;if(!library.state.readers.some(r=>r.id===profile))profile=library.state.readers[0].id;render();}).catch(e=>{notify('Дерекқорға қосылмады. Өзгерістер сақталмайды: '+e.message,true);throw e;});
libraryReady.catch(()=>{});
function ratingText(id){const r=library.rating(id);return r.count?`★ ${r.average.toFixed(1)} / 5 · ${r.count} баға`:'☆ Әзірге баға жоқ';}
function statusText(b){const l=library.active(b.id);return !l?'Қолжетімді':library.overdue(l)?'Қайтару мерзімі өткен':'Берілген';}
function statusClass(b){const l=library.active(b.id);return !l?'available':library.overdue(l)?'overdue':'issued';}
const suppliedCovers={naruto:'naruto-poster.jpg','one-piece':'one-piece-poster.png','chainsaw-man':'chainsaw-man-poster.png','demon-slayer':'demon-slayer-poster.png','omniscient-reader':'omniscient-reader-hq.png','villains-destined-to-die':'villains-destined-to-die-hq.jpg','be-the-actor':'be-the-actor-hq.jpg'};
function cover(b){return b.cover?`assets/${suppliedCovers[b.cover]||`${b.cover}.jpg`}`:'assets/logo.svg';}
const statIcons={
  total:'<path d="m3 6 9-4 9 4-9 4-9-4Zm0 6 9 4 9-4M3 18l9 4 9-4"/>',
  available:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  issued:'<path d="M12 5c-3-3-7-3-10-1v15c3-2 7-2 10 1 3-3 7-3 10-1V4c-3-2-7-2-10 1Zm0 0v15"/>',
  overdue:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>'
};
function render(){
  $('#profile-label').hidden=role!=='reader';
  $('#profile').innerHTML=library.state.readers.map(r=>`<option value="${esc(r.id)}" ${r.id===profile?'selected':''}>${esc(r.name)}</option>`).join('');
  document.querySelectorAll('[data-role]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.role===role)));
  $('#role-description').textContent=role==='librarian'?'Кітап қоры, оқырмандар және беру / қайтаруды басқару.':'Каталог, электрондық оқу және сіздің кітаптарыңыз.';
  const menuIcons={catalog:'<path d="M3 4h6c2 0 3 1 3 2 0-1 1-2 3-2h6v15h-6c-2 0-3 1-3 2 0-1-1-2-3-2H3V4Zm9 2v15M6 8h3m6 0h3M6 12h3m6 0h3"/>',loans:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 9h6m-6 4h6m-6 4h3"/>',people:'<circle cx="9" cy="7" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 4v2"/>'};
  const pendingCount=(library.state.requests||[]).filter(r=>r.status==='pending'&&(role==='librarian'||r.readerId===profile)).length;
  menuIcons.requests=menuIcons.loans;
  menuIcons.account=menuIcons.people;
  const menu=[['account',role==='reader'?'Менің кеңістігім':'Жұмыс үстелі'],['catalog','Каталог'],['loans',role==='reader'?'Менің кітаптарым':'Берілімдер'],['requests',(role==='reader'?'Менің таңдауларым':'Өтінімдер')+(pendingCount?' · '+pendingCount:'')],...(role==='librarian'?[['people','Оқырмандар']]:[])];
  $('#navigation').innerHTML=menu.map(([key,label])=>`<button data-view="${key}" class="${view===key?'selected':''}" aria-current="${view===key?'page':'false'}"><svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${menuIcons[key]}</svg><span>${label}</span><span class="nav-active-mark" aria-hidden="true"></span></button>`).join('');
  const s=library.stats(role==='reader'?profile:undefined);
  const items=[['total','Барлығы',s.total],['available','Қолжетімді',s.available],['issued',role==='reader'?'Маған берілген':'Берілген',s.issued],['overdue','Қайтару мерзімі өткен',s.overdue]];
  const hints={total:'Кітапхана қоры',available:'Беруге дайын',issued:role==='reader'?'Сіздің кітаптарыңыз':'Оқырмандар қолында',overdue:'Назар аудару қажет'};
  $('#stats').innerHTML=items.map(([key,label,value])=>`<button class="stat ${key}" data-stat="${key}"><span class="stat-top"><span class="stat-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${statIcons[key]}</svg></span><span class="stat-label">${label}</span></span><span class="stat-bottom"><strong>${value}</strong><span class="stat-hint">${hints[key]}</span></span></button>`).join('');
  $('#catalog-panel').hidden=view!=='catalog';$('#loans-panel').hidden=view!=='loans';$('#people-panel').hidden=view!=='people';$('#add-book').hidden=role!=='librarian';$('#data-tools').hidden=role!=='librarian';
  renderCatalog();renderLoans();renderPeople();
  if(typeof renderRequests==='function')renderRequests();
  if(typeof renderProfile==='function')renderProfile();
  document.dispatchEvent(new CustomEvent('mori:state-updated'));
}
function genreChips(b){return `<div class="book-genres" aria-label="Жанрлар">${MoriLibrary.genres(b.genres).map(g=>`<span>${esc(g)}</span>`).join('')}</div>`;}
function renderCatalog(){
  const query=$('#search').value.trim().toLocaleLowerCase();
  const books=library.books().filter(b=>(filter==='all'||b.type===filter)&&`${b.title} ${b.subtitle||''} ${b.author||''}`.toLocaleLowerCase().includes(query)&&(availability==='all'||!library.active(b.id)));
  $('#catalog').innerHTML=books.map(b=>`<article class="card"><button class="cover-button" data-open="${esc(b.id)}" aria-label="${esc(b.title)}: карточканы ашу"><div class="cover-wrap" style="--poster:url('${cover(b)}')"><img src="${cover(b)}" alt="${esc(b.title)} — мұқаба"><span class="tag">${esc(b.type)}</span></div></button><div class="card-info"><span class="rating">${ratingText(b.id)}</span><h3><button class="title-button" data-open="${esc(b.id)}">${esc(b.title)}</button></h3>${genreChips(b)}<p>${esc(b.author||b.subtitle||'')}${b.volume?` · ${b.volume}-том`:''}</p><div class="card-bottom"><span class="status ${statusClass(b)}">${statusText(b)}</span><button class="text-button" data-open="${esc(b.id)}">Толығырақ</button></div><div class="book-actions"><button class="primary" data-read="${esc(b.id)}">Оқу</button>${role==='librarian'?`<button class="secondary" data-issue="${esc(b.id)}" ${library.active(b.id)?'disabled':''}>Кітап беру</button><div class="manage-actions"><button data-edit="${esc(b.id)}">Өзгерту</button><button data-delete="${esc(b.id)}">Жою</button></div>`:''}</div></div></article>`).join('');
  $('#empty').hidden=books.length!==0;
  document.querySelectorAll('[data-filter]').forEach(b=>{b.classList.toggle('active',b.dataset.filter===filter);b.setAttribute('aria-pressed',String(b.dataset.filter===filter));});
}
function showDetail(id){
  const b=library.book(id);
  $('#detail-content').innerHTML=`<div class="detail-layout"><img class="detail-cover" src="${cover(b)}" alt="${esc(b.title)} мұқабасы"><div><span class="detail-label">${esc(b.type)}${b.volume?` / ${b.volume}-том`:''}</span><span class="rating detail-rating">${ratingText(id)}</span><h2 id="detail-title">${esc(b.title)}</h2>${genreChips(b)}<span class="status ${statusClass(b)}">${statusText(b)}</span><p class="meta">${esc(b.author||b.subtitle||'')}</p><p>${esc(b.description||'Сипаттама әзірге қосылмаған.')}</p>${id==='naruto'?'<p class="meta">Том: 1 · Каталог басылымы: VIZ Media<br>ISBN: 9781569319000</p>':''}${role==='reader'?`<label class="rating-input">Сіздің бағаңыз<select id="rating-select"><option value="">Бағалау (1–5)</option>${[1,2,3,4,5].map(v=>`<option value="${v}" ${library.state.ratings[id]?.[profile]===v?'selected':''}>${v} ★</option>`).join('')}</select></label>`:''}<div class="actions">${hasReadingMaterial(b)?`<button class="primary" data-read="${esc(id)}">Оқу</button>${b.pdf?`<a class="secondary" href="${esc(b.pdf)}" target="_blank" rel="noopener">PDF бөлек ашу</a>`:''}`:'<p class="reading-note">Электрондық нұсқасы жоқ.</p>'}${id==='naruto'?'<a class="secondary" href="https://www.viz.com/manga-books/manga/naruto-volume-1/product/91" target="_blank" rel="noopener noreferrer">Ресми сайтқа өту</a>':''}${role==='librarian'?`<button class="secondary" data-issue="${esc(id)}" ${library.active(id)?'disabled':''}>Кітап беру</button><button class="text-button" data-edit="${esc(id)}">Өзгерту</button>`:''}</div></div></div>`;
  const rating=$('#rating-select');if(rating)rating.addEventListener('change',()=>{if(!rating.value)return;run(async()=>{await library.rate(id,profile,rating.value);showDetail(id);},'Бағаңыз сақталды.');});
  if(role==='reader'&&typeof readerBookAction==='function')$('#detail-content .actions').insertAdjacentHTML('beforeend',readerBookAction(b));
  if(!details.open)details.showModal();
}
function hasReadingMaterial(book){return Boolean(book.pdf||window.MORI_READING_CHAPTERS?.[book.id]?.length);}
function openReader(id){
  const b=library.book(id);
  $('#reader-title').textContent=`${b.title} · Оқу`;
  if(!hasReadingMaterial(b)){$('#reader-content').innerHTML=`<div class="reading-empty"><span class="reading-empty-symbol" aria-hidden="true">▤</span><h3>${esc(b.title)}</h3><p>Оқуға арналған материал әзірге қосылмаған.</p></div>`;reader.showModal();return;}
  const chapter=window.MORI_READING_CHAPTERS?.[id];
  const info=window.MORI_READING_INFO?.[id];
  if(info)$('#reader-title').textContent=`${b.title} · ${info.label}`;
  if(!chapter){
    $('#reader-content').innerHTML=`<a class="pdf-fallback" href="${esc(b.pdf)}" target="_blank" rel="noopener">PDF бөлек ашу</a><iframe src="${esc(b.pdf)}" title="${esc(b.title)} · Оқу"></iframe>`;
  }else{
    $('#reader-content').innerHTML=`<div class="reading-toolbar"><span>Төмен айналдырып оқыңыз · ${chapter.length}${info?.total>chapter.length?` / ${info.total}`:''} бет</span>${b.pdf?`<a href="${esc(b.pdf)}" target="_blank" rel="noopener">PDF бөлек ашу</a>`:''}</div><p id="page-error" role="status" hidden>Кейбір беттер ашылмады. Қайта ашып көріңіз.</p><div id="page-scroll" tabindex="0" role="region" aria-label="${esc(b.title)} · Тік оқу">${chapter.map((page,index)=>`<img class="manga-page" src="${esc(page.src)}" width="${page.width}" height="${page.height}" alt="${esc(b.title)} · ${index+1}-бет" loading="${index<2?'eager':'lazy'}" decoding="async">`).join('')}${info?.total>chapter.length?'<p class="chapter-incomplete">Тарау толық емес. Жалғасы әзірге қосылмаған.</p>':''}</div>`;
    $('#reader-content').querySelectorAll('.manga-page').forEach(img=>img.addEventListener('error',()=>$('#page-error').hidden=false));
  }
  reader.showModal();
  $('#page-scroll')?.focus({preventScroll:true});
}
function dateLabel(date){return date.split('-').reverse().join('.');}
function deadlineBadge(loan){const t=MoriProfileModel.timing(loan,MoriLibrary.today());return `<span class="deadline-badge ${t.tone}">${esc(t.label)}</span>`;}
function renderLoans(){
  const choice=$('#loan-filter').value;
  const loans=library.state.loans.filter(l=>(role==='librarian'||l.readerId===profile)&&(choice==='all'||(choice==='overdue'?library.overdue(l):!l.returnDate)));
  $('#loans-title').textContent=role==='librarian'?'Берілімдер':'Менің кітаптарым';
  $('#loans-list').innerHTML=loans.length?`<div class="table-scroll"><table><thead><tr><th>Кітап</th>${role==='librarian'?'<th>Оқырман</th>':''}<th>Берілген күні</th><th>Қайтару мерзімі</th><th>Күйі</th><th>Әрекет</th></tr></thead><tbody>${loans.map(l=>`<tr><td><strong>${esc(l.bookTitle)}</strong></td>${role==='librarian'?`<td>${esc(library.reader(l.readerId).name)}</td>`:''}<td>${dateLabel(l.issueDate)}</td><td>${dateLabel(l.dueDate)}${!l.returnDate?deadlineBadge(l):''}</td><td><span class="status ${l.returnDate?'available':library.overdue(l)?'overdue':'issued'}">${l.returnDate?`Қайтарылды: ${dateLabel(l.returnDate)}`:library.overdue(l)?'Қайтару мерзімі өткен':'Берілген'}</span></td><td>${role==='librarian'&&!l.returnDate?`<button class="secondary" data-return="${esc(l.id)}">Қайтаруды қабылдау</button>`:'—'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="empty-state">Бұл тізімде әзірге берілім жоқ.</p>';
}
function renderPeople(){
  $('#people-list').innerHTML=`<div class="table-scroll"><table><thead><tr><th>Билет</th><th>Аты-жөні</th><th>Қолындағы кітаптар</th></tr></thead><tbody>${library.state.readers.map(r=>`<tr><td>${r.card}</td><td>${esc(r.name)}</td><td>${library.stats(r.id).issued}</td></tr>`).join('')}</tbody></table></div>`;
}
function showEditor(id){
  librarian();details.close();const form=$('#book-form');form.reset();$('#editor-title').textContent=id?'Кітапты өзгерту':'Кітап қосу';
  const b=id?library.book(id):{id:'',title:'',author:'',type:'Манга',volume:1,description:''};
  form.elements.genres.value=(b.genres||[]).join(', ');
  for(const name of ['id','title','author','type','volume','description'])form.elements[name].value=b[name]??(name==='volume'?1:'');
  $('#editor').showModal();
}
function showIssue(id){
  librarian();const b=library.book(id);if(library.active(id))throw Error('Бұл кітап қазір берілген.');details.close();
  $('#issue-book').textContent=b.title;const form=$('#issue-form');form.elements.bookId.value=id;
  form.elements.readerId.innerHTML=library.state.readers.map(r=>`<option value="${esc(r.id)}">${esc(r.name)} · ${r.card}</option>`).join('');
  const date=new Date();date.setDate(date.getDate()+14);
  form.elements.dueDate.min=MoriLibrary.today();form.elements.dueDate.value=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  const queued=(library.state.requests||[]).find(r=>r.bookId===id&&r.status==='pending');
  form.elements.readerId.disabled=false;form.elements.dueDate.readOnly=false;form.querySelector('button').disabled=false;
  let termNote=$('#issue-term-note');if(!termNote){termNote=document.createElement('p');termNote.id='issue-term-note';termNote.className='reading-note';form.append(termNote);}termNote.textContent='';
  if(queued){form.elements.readerId.value=queued.readerId;form.elements.readerId.disabled=true;form.elements.dueDate.readOnly=true;
    if(queued.loanDays){const due=new Date();due.setDate(due.getDate()+queued.loanDays);form.elements.dueDate.value=[due.getFullYear(),String(due.getMonth()+1).padStart(2,'0'),String(due.getDate()).padStart(2,'0')].join('-');termNote.textContent=`Оқырман таңдаған мерзім: ${queued.loanDays} күн.`;}
    else {form.querySelector('button').disabled=true;termNote.textContent='Алдымен оқырман «Менің таңдауларым» бөлімінде мерзімді таңдауы керек.';}
  }
  $('#issue-dialog').showModal();
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button)return;
  try{
    if(button.dataset.open)showDetail(button.dataset.open);
    if(button.dataset.read)openReader(button.dataset.read);
    if(button.dataset.issue)showIssue(button.dataset.issue);
    if(button.dataset.edit)showEditor(button.dataset.edit);
    if(button.dataset.delete){librarian();const b=library.book(button.dataset.delete);if(library.active(b.id))throw Error('Берілген кітапты алдымен қайтарыңыз.');deleteId=b.id;$('#confirm-text').textContent=`«${b.title}» кітабын каталогтан жою керек пе?`;$('#confirm-dialog').showModal();}
    if(button.dataset.return)run(async()=>{librarian();await library.returnBook(button.dataset.return);},'Кітап қайтарылды.');
    if(button.dataset.role){role=button.dataset.role;view='catalog';availability='all';$('#notice').hidden=true;render();}
    if(button.dataset.view){view=button.dataset.view;if(view==='people')librarian();availability='all';render();}
    if(button.dataset.filter){filter=button.dataset.filter;availability='all';renderCatalog();}
    if(button.dataset.stat){const key=button.dataset.stat;if(key==='total'||key==='available'){view='catalog';filter='all';availability=key==='available'?'available':'all';$('#search').value='';}else{view='loans';$('#loan-filter').value=key==='overdue'?'overdue':'active';}render();}
  }catch(error){notify(error.message,true);}
});
$('#book-form').addEventListener('submit',event=>{event.preventDefault();run(async()=>{librarian();await library.saveBook(Object.fromEntries(new FormData(event.target)));$('#editor').close();},'Кітап сақталды.');});
$('#issue-form').addEventListener('submit',event=>{event.preventDefault();run(async()=>{librarian();const f=event.target.elements;await library.issue(f.bookId.value,f.readerId.value,f.dueDate.value);$('#issue-dialog').close();},'Кітап берілді.');});
$('#reader-form').addEventListener('submit',event=>{event.preventDefault();run(async()=>{librarian();await library.registerReader($('#new-reader').value);event.target.reset();},'Оқырман тіркелді.');});
$('#confirm-delete').addEventListener('click',()=>run(async()=>{librarian();await library.deleteBook(deleteId);$('#confirm-dialog').close();},'Кітап каталогтан жойылды.'));
$('#cancel-delete').addEventListener('click',()=>$('#confirm-dialog').close());
$('#profile').addEventListener('change',event=>{profile=event.target.value;render();});
$('#loan-filter').addEventListener('change',renderLoans);
$('#search').addEventListener('input',()=>{availability='all';renderCatalog();});
$('#details>.close').addEventListener('click',()=>details.close());
$('.editor-close').addEventListener('click',()=>$('#editor').close());
$('.issue-close').addEventListener('click',()=>$('#issue-dialog').close());
$('.reader-close').addEventListener('click',()=>reader.close());
reader.addEventListener('close',()=>$('#reader-content').replaceChildren());
$('#add-book').addEventListener('click',()=>showEditor());
document.addEventListener('mori:catalog-request',event=>{
  event.detail.books=library.books().map(b=>({id:b.id,title:b.title,type:b.type,description:b.description||'',genres:MoriLibrary.genres(b.genres),aiTags:MoriLibrary.metadata(b).aiTags||[],available:!library.active(b.id),readable:hasReadingMaterial(b),...(typeof bookRequestInfo==='function'?bookRequestInfo(b):{})}));
});
document.addEventListener('mori:open-book',event=>{try{showDetail(event.detail.id);}catch(error){notify(error.message,true);}});
render();

$('#backup-data').addEventListener('click',async()=>{try{await libraryReady;const backup=await RemoteLibrary.request('/backup');const url=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='MangaMori-backup-'+MoriLibrary.today()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);}catch(e){notify(e.message,true);}});
$('#restore-data').addEventListener('change',async event=>{const file=event.target.files[0];if(!file)return;try{if(file.size>1000000)throw Error('Көшірме 1 MB-тан үлкен.');const backup=JSON.parse(await file.text());if(!confirm('Көшірмедегі каталогты қалпына келтіру керек пе? Ағымдағы база серверде қосымша сақталады.'))return;await run(async()=>{librarian();await library.change('/restore','POST',{backup});profile=library.state.readers[0].id;},'Көшірме қалпына келтірілді.');}catch(e){notify(e.message,true);}finally{event.target.value='';}});
window.addEventListener('focus',()=>{if(!changing&&library instanceof RemoteLibrary)library.refresh().then(render).catch(e=>notify(e.message,true));});
