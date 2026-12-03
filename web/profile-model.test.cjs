const test=require('node:test'),assert=require('node:assert/strict'),model=require('./profile-model.js');
test('calendar countdown handles today, tomorrow, overdue and month boundaries without timezone drift',()=>{
 const loan={dueDate:'2027-01-01'};
 assert.equal(model.timing(loan,'2026-12-31').label,'Ертең қайтару керек');
 assert.equal(model.timing(loan,'2027-01-01').label,'Бүгін қайтару керек');
 assert.equal(model.timing(loan,'2027-01-04').label,'Қайтару мерзімінен 3 күн өтті');
 assert.equal(model.timing(loan,'2026-12-27').days,5);
 assert.equal(model.timing({dueDate:'2026-02-30'},'2026-02-28').tone,'unknown');
 assert.equal(model.timing({...loan,returnDate:'2027-01-02'},'2027-01-04').tone,'returned');
});
test('passport uses own recorded actions, distinct titles and real ratings, not requests or presumed reading',()=>{
 const books=[{id:'a',genres:['A','B','C']},{id:'b',genres:['A']},{id:'c',genres:['C']}];
 const loan=(id,bookId,readerId='r',returnDate='2026-12-02')=>({id,bookId,readerId,issueDate:'2026-12-01',dueDate:'2026-12-03',returnDate});
 const state={books,loans:[loan('1','a'),loan('2','a'),loan('3','b','other')],ratings:{a:{r:5,other:1},b:{other:4}},requests:[{readerId:'r',status:'pending'}]};
 let p=model.reader(state,'r','2026-12-03');assert.equal(p.borrowed,2);assert.equal(p.uniqueTitles,1);assert.equal(p.ratings.length,1);assert.equal(p.stamps.find(s=>s.id==='worlds').unlocked,false);assert.equal(p.stamps.find(s=>s.id==='promise').value,2);
 state.loans.push(loan('4','b'),loan('5','c','r','2026-12-05'));state.ratings.b.r=4;state.ratings.c={r:3};
 p=model.reader(state,'r','2026-12-06');assert.ok(p.stamps.every(s=>s.unlocked));assert.equal(p.returned,4);assert.equal(p.stamps.find(s=>s.id==='promise').value,3);
 assert.equal(model.reader({books,requests:[{readerId:'r',status:'pending'}]},'r','2026-12-03').stamps.filter(s=>s.unlocked).length,0);
});
