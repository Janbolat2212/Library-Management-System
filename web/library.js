/* Browser-local domain model. Role switching is a presentation feature, not server authentication. */
class MoriLibrary {
  static metadata(book){
    const data=typeof module!=='undefined'?require('./catalog-metadata.js'):MoriCatalogMetadata;
    const entry=data[book.id];
    return entry&&entry.title.toLowerCase()===String(book.title).toLowerCase()?entry:{};
  }
  static genres(value){return [...new Set((Array.isArray(value)?value:String(value||'').split(',')).map(g=>String(g).trim().slice(0,40)).filter(Boolean))].slice(0,4);}
  static defaults() {
    return {books:[
      {id:'naruto',title:'Naruto',subtitle:'Наруто',author:'Масаси Кисимото',type:'Манга',volume:1,color:'#e7ae51',cover:'naruto',pdf:'content/naruto-chapter-1.pdf',description:'Наруто Узумаки — ауылының құрметіне ие болып, Хокаге болуды армандайтын жас ниндзя. Оның жолы достық, табандылық және өзін тану туралы оқиғаға айналады.'},
      {id:'one-piece',title:'One Piece',subtitle:'Ван-Пис',type:'Манга',cover:'one-piece',color:'#b4d7e5'},
      {id:'chainsaw-man',title:'Chainsaw Man',subtitle:'Человек-бензопила',type:'Манга',cover:'chainsaw-man',color:'#d3dc8b'},
      {id:'demon-slayer',title:'Demon Slayer',subtitle:'Клинок, рассекающий демонов',type:'Манга',cover:'demon-slayer',color:'#b1caba'},
      {id:'solo-leveling',title:'Solo Leveling',subtitle:'Поднятие уровня в одиночку',type:'Манхва',cover:'solo-leveling',color:'#ada7c9'},
      {id:'jujutsu-kaisen',title:'Jujutsu Kaisen',subtitle:'Магическая битва',type:'Манга',cover:'jujutsu-kaisen',color:'#dda7a1'},
      ...(typeof module!=='undefined'?require('./catalog-expansion.js'):MoriAdditionalTitles).map(({aiTags,sources,...book})=>({...book}))
    ],readers:[{id:'reader-1',name:'Айдана Серікқызы',card:'MM-001'},{id:'reader-2',name:'Нұрлан Әлиұлы',card:'MM-002'}],loans:[],ratings:{}};
  }
  constructor(state){
    this.state=state||MoriLibrary.defaults();
    if(!Array.isArray(this.state.books)||!Array.isArray(this.state.readers)||!Array.isArray(this.state.loans)||!this.state.readers.length)throw Error('Деректер форматы дұрыс емес.');
    this.state.ratings ||= {};
    this.state.requests ||= [];
    this.state.preferences ||= {};
    // Add missing catalogue metadata to old browser saves without changing loans, ratings or custom descriptions.
    for(const book of this.state.books){
      const metadata=MoriLibrary.metadata(book);
      book.genres=MoriLibrary.genres(book.genres??metadata.genres??[]);
      if(!book.description)book.description=metadata.description||'';
    }
  }
  static today(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
  static id(){return `${Date.now()}-${Math.random().toString(36).slice(2,9)}`;}
  book(id){const b=this.state.books.find(b=>b.id===id&&!b.deleted);if(!b)throw Error('Кітап табылмады.');return b;}
  reader(id){const r=this.state.readers.find(r=>r.id===id);if(!r)throw Error('Оқырман табылмады.');return r;}
  books(){return this.state.books.filter(b=>!b.deleted);}
  active(bookId){return this.state.loans.find(l=>l.bookId===bookId&&!l.returnDate);}
  overdue(loan,today=MoriLibrary.today()){return !loan.returnDate&&loan.dueDate<today;}
  stats(readerId){const active=this.state.loans.filter(l=>(!readerId||l.readerId===readerId)&&!l.returnDate);return {total:this.books().length,available:this.books().filter(b=>!this.active(b.id)).length,issued:active.length,overdue:active.filter(l=>this.overdue(l)).length};}
  saveBook(input){
    const title=String(input.title||'').trim(),author=String(input.author||'').trim(),volume=Number(input.volume);
    if(!title||title.length>100||author.length>100||!Number.isInteger(volume)||volume<1||volume>999||!['Манга','Манхва','Маньхуа','Ранобэ'].includes(input.type))throw Error('Кітап деректерін тексеріңіз.');
    const book=input.id?this.book(input.id):{id:MoriLibrary.id(),color:'#d5cfc4'};
    Object.assign(book,{title,author,volume,type:input.type,description:String(input.description||'').trim().slice(0,1500)});
    if(input.genres!==undefined)book.genres=MoriLibrary.genres(input.genres);
    else book.genres ||= [];
    if(!input.id)this.state.books.push(book);return book;
  }
  deleteBook(id){if(this.active(id))throw Error('Берілген кітапты алдымен қайтарыңыз.');this.book(id).deleted=true;}
  registerReader(name){name=String(name||'').trim();if(!name||name.length>100)throw Error('Оқырманның аты-жөнін енгізіңіз.');const r={id:MoriLibrary.id(),name,card:`MM-${String(this.state.readers.length+1).padStart(3,'0')}`};this.state.readers.push(r);return r;}
  issue(bookId,readerId,dueDate,today=MoriLibrary.today()){
    const book=this.book(bookId);this.reader(readerId);
    if(this.active(bookId))throw Error('Бұл кітап қазір берілген.');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)||!Number.isFinite(Date.parse(dueDate))||new Date(dueDate).toISOString().slice(0,10)!==dueDate||dueDate<today)throw Error('Қайтару күні бүгіннен ерте болмауы керек.');
    const loan={id:MoriLibrary.id(),bookId,bookTitle:book.title,readerId,issueDate:today,dueDate,returnDate:null};this.state.loans.push(loan);return loan;
  }
  returnBook(id,today=MoriLibrary.today()){const l=this.state.loans.find(l=>l.id===id);if(!l)throw Error('Берілім табылмады.');if(l.returnDate)throw Error('Кітап бұрын қайтарылған.');if(today<l.issueDate)throw Error('Қайтару күні беру күнінен ерте болмауы керек.');l.returnDate=today;return l;}
  rate(bookId,readerId,value){this.book(bookId);this.reader(readerId);value=Number(value);if(!Number.isInteger(value)||value<1||value>5)throw Error('1–5 аралығындағы бағаны таңдаңыз.');(this.state.ratings[bookId] ||= {})[readerId]=value;}
  rating(bookId){const values=Object.values(this.state.ratings[bookId]||{}).filter(v=>Number.isInteger(v)&&v>=1&&v<=5);return {count:values.length,average:values.length?values.reduce((a,b)=>a+b,0)/values.length:null};}
}
if(typeof module!=='undefined')module.exports=MoriLibrary;
