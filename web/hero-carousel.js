/* Local artwork, gentle CSS motion. No network services or data changes. */
(()=>{
 const hero=document.querySelector('.hero');if(!hero)return;
 hero.classList.add('hero-carousel');hero.setAttribute('aria-roledescription','карусель');hero.setAttribute('aria-label','MangaMori оқиғалар әлемі');
 const first=document.createElement('div');first.className='hero-slide is-active';
 while(hero.firstChild)first.append(hero.firstChild);hero.append(first);
 const scenes=[
  {name:'Жаңа әлем',image:'hero-starlight.png',className:'starlight',eyebrow:'MANGAMORI / DISCOVER',title:'Өзіңнің<br>әлеміңді <em>тап.</em>',description:'Манга, манхва және маньхуа. Келесі оқиғаң осы жерден басталады.',cta:'Каталогты ашу',action:'catalog'},
  {name:'Кітап сиқыры',image:'hero-book-magic.png',className:'book-magic',eyebrow:'MANGAMORI / YOUR NEXT STORY',title:'Талғамыңа сай<br>оқиға <em>табайық.</em>',description:'Қандай кейіпкер мен әлем ұнайды? Мори-тянға айтып көр.',cta:'Мори-тянмен таңдау',action:'ai'}
 ];
 scenes.forEach(s=>{
  const panel=document.createElement('div');panel.className='hero-slide hero-alternative '+s.className;
  panel.innerHTML=`<img class="hero-scene-image" src="assets/${s.image}" alt="" decoding="async"><div class="hero-shade" aria-hidden="true"></div><div class="hero-sparkles" aria-hidden="true">${Array.from({length:7},(_,i)=>`<span style="--n:${i}">✦</span>`).join('')}</div><div class="hero-copy"><div class="eyebrow"><span></span>${s.eyebrow}</div><h2 class="banner-title">${s.title}</h2><p>${s.description}</p><button type="button" class="hero-cta" data-hero-action="${s.action}">${s.cta}</button></div>`;
  hero.append(panel);
 });
 const slides=[...hero.querySelectorAll('.hero-slide')],labels=['Naruto және One Piece',...scenes.map(s=>s.name)];
 const controls=document.createElement('div');controls.className='hero-controls';controls.setAttribute('aria-label','Баннерді басқару');
 controls.innerHTML=`<button type="button" class="hero-arrow" data-hero-prev aria-label="Алдыңғы баннер">‹</button><div class="hero-dots">${slides.map((_,i)=>`<button type="button" class="hero-dot" data-hero-dot="${i}" aria-label="${i+1}. ${labels[i]}" aria-pressed="${i===0}"><span></span></button>`).join('')}</div><button type="button" class="hero-arrow" data-hero-next aria-label="Келесі баннер">›</button><button type="button" class="hero-pause" aria-label="Ауыстыруды тоқтату">Ⅱ</button>`;
 hero.append(controls);
 let active=0,hover=false,focused=false,paused=false,timer;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');paused=reduced.matches;
 function show(index){active=(index+slides.length)%slides.length;slides.forEach((s,i)=>{const on=i===active;s.classList.toggle('is-active',on);s.inert=!on;s.setAttribute('aria-hidden',String(!on));});controls.querySelectorAll('[data-hero-dot]').forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===active)));}
 function schedule(){clearInterval(timer);timer=setInterval(()=>{if(!paused&&!hover&&!focused&&!document.hidden&&!document.querySelector('dialog[open]'))show(active+1);},9000);}
 const pause=controls.querySelector('.hero-pause');
 function syncPause(){pause.textContent=paused?'▷':'Ⅱ';pause.setAttribute('aria-label',paused?'Автоматты ауыстыруды қосу':'Ауыстыруды тоқтату');pause.setAttribute('aria-pressed',String(paused));hero.classList.toggle('is-paused',paused);}
 controls.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-hero-prev'))show(active-1);if(b.hasAttribute('data-hero-next'))show(active+1);if(b.dataset.heroDot!==undefined)show(Number(b.dataset.heroDot));if(b===pause){paused=!paused;syncPause();}schedule();});
 hero.addEventListener('pointerenter',()=>{hover=true;});hero.addEventListener('pointerleave',()=>{hover=false;schedule();});
 hero.addEventListener('focusin',()=>{focused=true;});hero.addEventListener('focusout',e=>{focused=hero.contains(e.relatedTarget);if(!focused)schedule();});
 hero.addEventListener('click',e=>{const b=e.target.closest('[data-hero-action]');if(!b)return;
  if(b.dataset.heroAction==='ai')document.querySelector('#mori-ai-open').click();
  else {document.querySelector('#navigation [data-view="catalog"]').click();document.querySelector('#search').focus({preventScroll:true});document.querySelector('#catalog-panel').scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});}
 });
 reduced.addEventListener('change',()=>{paused=reduced.matches;syncPause();schedule();});
 document.addEventListener('visibilitychange',schedule);
 show(0);syncPause();schedule();
})();
