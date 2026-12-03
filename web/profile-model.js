/* Pure calculations: no invented reading counts, awards or elapsed-day timers. */
const MoriProfileModel={
 day(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return NaN;const n=Date.parse(value+'T00:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?n/86400000:NaN;},
 timing(loan,today){
  if(loan.returnDate)return {tone:'returned',label:'Қайтарылды',days:null};
  const days=this.day(loan.dueDate)-this.day(today);
  if(!Number.isFinite(days))return {tone:'unknown',label:'Мерзімді тексеріңіз',days:null};
  return {days,tone:days<0?'late':days<=1?'soon':'safe',label:days<0?`Қайтару мерзімінен ${-days} күн өтті`:days===0?'Бүгін қайтару керек':days===1?'Ертең қайтару керек':`Қайтаруға ${days} күн қалды`};
 },
 reader(state,readerId,today){
  const loans=(state.loans||[]).filter(l=>l.readerId===readerId);
  const titles=new Set(loans.map(l=>l.bookId)),genres=new Set();
  for(const b of state.books||[])if(titles.has(b.id))for(const g of b.genres||[])genres.add(g);
  const ratings=Object.entries(state.ratings||{}).filter(([,votes])=>Number.isInteger(votes[readerId])&&votes[readerId]>=1&&votes[readerId]<=5).map(([bookId,votes])=>({bookId,value:votes[readerId]}));
  const returned=loans.filter(l=>l.returnDate),onTime=returned.filter(l=>Number.isFinite(this.day(l.returnDate))&&this.day(l.returnDate)<=this.day(l.dueDate)).length;
  const stamps=[
   {id:'first',icon:'✦',name:'Алғашқы қадам',hint:'Алғашқы кітапты кітапханадан алыңыз.',value:titles.size,target:1,color:'rose'},
   {id:'taste',icon:'☆',name:'Өз талғамым бар',hint:'Үш түрлі тайтлға баға беріңіз.',value:ratings.length,target:3,color:'gold'},
   {id:'worlds',icon:'◇',name:'Әлемдер саяхатшысы',hint:'Кемінде үш жанрды қамтитын үш түрлі кітап алыңыз.',value:Math.min(titles.size,genres.size),target:3,color:'blue'},
   {id:'promise',icon:'✓',name:'Уәдеге берік',hint:'Үш кітапты уақытында қайтарыңыз.',value:onTime,target:3,color:'green'}
  ].map(s=>({...s,value:Math.min(s.value,s.target),unlocked:s.value>=s.target}));
  return {loans,active:loans.filter(l=>!l.returnDate).map(l=>({...l,timing:this.timing(l,today)})).sort((a,b)=>String(a.dueDate).localeCompare(String(b.dueDate))),returned:returned.length,borrowed:loans.length,uniqueTitles:titles.size,ratings,stamps,pending:(state.requests||[]).filter(r=>r.readerId===readerId&&r.status==='pending')};
 }
};
if(typeof module!=='undefined')module.exports=MoriProfileModel;
