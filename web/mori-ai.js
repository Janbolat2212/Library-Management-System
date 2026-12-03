(() => {
  const dialog=document.querySelector('#mori-ai'),form=document.querySelector('#ai-form'),input=document.querySelector('#ai-input'),messages=document.querySelector('#ai-messages'),results=document.querySelector('#ai-results'),errorBox=document.querySelector('#ai-error');
  let history=[],busy=false,configured=false,completed=false,lastRecommendations=[];
  const genreStates=new Map();
  function renderGenres(){
    const genres=[...new Set(catalogue().flatMap(b=>b.genres||[]))];
    for(const genre of genreStates.keys())if(!genres.includes(genre))genreStates.delete(genre);
    document.querySelector('#offline-genres').replaceChildren(...genres.map(genre=>{
      const value=genreStates.get(genre)||0,button=document.createElement('button'),mark=document.createElement('span'),label=document.createElement('span');
      button.type='button';button.className='genre-choice '+(value===1?'included':value===-1?'excluded':'neutral');
      button.setAttribute('aria-pressed',String(value!==0));button.setAttribute('aria-label',genre+': '+(value===1?'включён':value===-1?'исключён':'без ограничения'));
      mark.className='genre-choice-mark';mark.textContent=value===1?'+':value===-1?'−':'○';mark.setAttribute('aria-hidden','true');label.textContent=genre;button.append(mark,label);
      button.addEventListener('click',()=>{genreStates.set(genre,value===0?1:value===1?-1:0);const focused=genres.indexOf(genre);renderGenres();document.querySelector('#offline-genres').children[focused]?.focus();document.querySelector('#offline-count').textContent='';});
      return button;
    }));
  }
  function catalogue(){const detail={};document.dispatchEvent(new CustomEvent('mori:catalog-request',{detail}));return detail.books||[];}
  function message(role,text){const bubble=document.createElement('div');bubble.className=`ai-message ${role}`;const author=document.createElement('span');author.className='message-author';author.textContent=role==='user'?'СЕН':'МОРИ-ТЯН';const content=document.createElement('span');content.textContent=text;bubble.append(author,content);messages.append(bubble);bubble.scrollIntoView({block:'nearest'});}
  function error(text){errorBox.textContent=text;errorBox.hidden=false;}
  function controls(){document.querySelector('#ai-send').disabled=busy||!configured||completed;input.disabled=busy||completed;document.querySelector('#ai-reset').disabled=busy;document.querySelector('#ai-turns').textContent=completed?'Подбор аяқталды · жаңа сұхбат бастауға болады':`Хабарлама: ${history.filter(m=>m.role==='user').length} / 3`;}
  function reset(){history=[];lastRecommendations=[];completed=false;messages.replaceChildren();results.replaceChildren();errorBox.hidden=true;input.value='';document.querySelector('#ai-suggestions').hidden=false;message('assistant','Сәлем! Мен Мори-тянмын ✦\nҚандай оқиға іздеп жүрсің? Жанрын, кейіпкерін және нені қаламайтыныңды жаз. Бір-екі сұрақпен нақтылап, осы кітапханадан таңдап беремін.\nМожешь писать и по-русски.');controls();}
  async function status(){
    try{const response=await fetch('/api/ai/status',{cache:'no-store'});if(!response.ok)throw Error();const data=await response.json();configured=Boolean(data.configured);document.querySelector('#ai-connection').textContent=configured?'Gemini қосылған · интернет қажет':'Gemini әлі қосылмаған';document.querySelector('#ai-setup').hidden=configured;if(!configured)document.querySelector('#ai-setup').open=true;}
    catch{configured=false;document.querySelector('#ai-connection').textContent='AI сервері қолжетімсіз';document.querySelector('#ai-setup').hidden=false;}
    controls();
  }
  function showRecommendations(recommendations){
    lastRecommendations=recommendations;
    results.replaceChildren();const books=catalogue();
    for(const item of recommendations){const b=books.find(b=>b.id===item.bookId);if(!b)continue;const card=document.createElement('article');card.className='ai-result';const title=document.createElement('h3');title.textContent=b.title;const reason=document.createElement('p');reason.textContent=item.reason;const caveat=document.createElement('p');caveat.className='ai-caveat';caveat.textContent=item.caveat;const state=document.createElement('small');state.className='result-status';state.textContent=b.available?'Қағаз дана қолжетімді.':'Бұл кітап қазір басқа оқырманға берілген.';const button=document.createElement('button');button.type='button';button.className='secondary';button.textContent='Карточканы ашу';button.addEventListener('click',()=>{dialog.close();document.dispatchEvent(new CustomEvent('mori:open-book',{detail:{id:b.id}}));});card.append(title,reason);if(item.caveat)card.append(caveat);card.append(state);
      if(b.readerMode){if(b.myRequest||b.alreadyBorrowed){const note=document.createElement('small');note.textContent=b.alreadyBorrowed?'Бұл кітап қазір сіздің қолыңызда.':'Таңдауыңыз сақталған. «Менің таңдауларым» бөлімінен бақылаңыз.';card.append(note);}else{const take=document.createElement('button');take.type='button';take.className='primary';take.textContent=b.canTake?'Кітапты алу':'Кезекке тұру';if(b.available&&!b.canTake)state.textContent='Бұл кітапқа басқа оқырман кезекте тұр.';take.addEventListener('click',()=>{dialog.close();document.dispatchEvent(new CustomEvent('mori:request-book',{detail:{id:b.id,source:'ai'}}));});card.append(take);}}
      card.append(button);results.append(card);}
  }
  document.addEventListener('mori:state-updated',()=>{if(lastRecommendations.length)showRecommendations(lastRecommendations);});
  document.querySelector('#mori-ai-open').addEventListener('click',()=>{if(!messages.childElementCount)reset();dialog.showModal();renderGenres();status();});
  document.querySelector('#mori-ai-close').addEventListener('click',()=>dialog.close());
  document.querySelector('#ai-refresh').addEventListener('click',status);
  document.querySelector('#ai-reset').addEventListener('click',reset);
  document.querySelectorAll('#ai-suggestions button').forEach(button=>button.addEventListener('click',()=>{input.value=button.textContent;input.focus();}));
  document.querySelector('#offline-clear').addEventListener('click',()=>{genreStates.clear();renderGenres();results.replaceChildren();document.querySelector('#offline-count').textContent='';errorBox.hidden=true;});
  document.querySelector('#offline-run').addEventListener('click',()=>{
    const recommendations=offlineMatch(catalogue(),{include:[...genreStates].filter(([,v])=>v===1).map(([g])=>g),exclude:[...genreStates].filter(([,v])=>v===-1).map(([g])=>g)});
    errorBox.hidden=true;showRecommendations(recommendations);document.querySelector('#ai-connection').textContent='Каталог';document.querySelector('#offline-count').textContent='Найдено: '+recommendations.length;
    if(!recommendations.length)error('Ничего не найдено. Измените выбранные жанры.');
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();const text=input.value.trim();if(!text||busy||completed)return;
    errorBox.hidden=true;if(!configured){error('Алдымен Gemini-ді қосыңыз. API кілтін чатқа жібермеңіз.');return;}
    const pending=[...history,{role:'user',text}];busy=true;controls();
    document.querySelector('#ai-connection').textContent='Мори-тян ойланып жатыр…';
    try{
      const response=await fetch('/api/ai/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:pending,books:catalogue()}),signal:AbortSignal.timeout(35000)});
      const data=await response.json();if(!response.ok)throw Error(data.message||'Жауап алу мүмкін болмады.');
      message('user',text);message('assistant',data.reply);history=[...pending,{role:'assistant',text:data.reply}];input.value='';completed=data.kind==='recommend';document.querySelector('#ai-suggestions').hidden=true;showRecommendations(data.recommendations||[]);document.querySelector('#ai-connection').textContent='Gemini қосылған · интернет қажет';
    }catch(err){document.querySelector('#offline-picker').open=true;error(err.name==='TimeoutError'?'Күту уақыты аяқталды. Кейінірек қайталап көріңіз.':err.message);document.querySelector('#ai-connection').textContent='Жауап алынбады · сұрау автоматты қайталанбайды';}
    finally{busy=false;controls();}
  });
})();
