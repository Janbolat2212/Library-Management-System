const test=require('node:test');
const assert=require('node:assert/strict');
const Library=require('./library.js');

test('additional titles have distinct origins, descriptions, local covers and AI profiles',()=>{
  const additions=require('./catalog-expansion.js'),fs=require('node:fs'),path=require('node:path');
  assert.equal(additions.length,27);assert.equal(new Set(additions.map(b=>b.id)).size,27);
  assert.equal(additions.filter(b=>b.type==='Манхва').length,19);assert.equal(additions.filter(b=>b.type==='Маньхуа').length,7);
  assert.equal(additions.filter(b=>b.type==='Манга').length,1);
  const lib=new Library();for(const b of additions){assert.ok(lib.book(b.id));assert.ok(b.description.length>60);assert.ok(b.genres.length>0&&b.genres.length<=4);assert.ok(Library.metadata(b).aiTags.length>=5);assert.ok(fs.existsSync(path.join(__dirname,'assets',b.cover+'.jpg')));assert.equal(b.pdf,undefined);}
  const custom=lib.saveBook({title:'Маньхуа',author:'',volume:1,type:'Маньхуа'});assert.equal(custom.type,'Маньхуа');
});

test('metadata enriches old saves while preserving custom data and loans',()=>{
  const lib=new Library();lib.issue('naruto','reader-1','2026-12-15','2026-12-02');lib.rate('naruto','reader-1',4);
  lib.book('naruto').description='My own description';delete lib.book('naruto').genres;
  const custom=lib.saveBook({title:'Custom',author:'Me',volume:1,type:'Манга',genres:'Фэнтези, Фэнтези, Драма'});
  const restored=new Library(JSON.parse(JSON.stringify(lib.state)));
  assert.equal(restored.book('naruto').description,'My own description');
  assert.equal(restored.book('naruto').genres.length,3);assert.equal(restored.stats().issued,1);assert.equal(restored.rating('naruto').average,4);
  assert.deepEqual(restored.book(custom.id).genres,['Фэнтези','Драма']);assert.deepEqual(Library.metadata(custom),{});
  assert.ok(Library.metadata(restored.book('demon-slayer')).aiTags.some(t=>t.includes('добросердечный')));
  restored.saveBook({id:'naruto',title:'A different book',author:'Me',volume:1,type:'Манга'});
  assert.deepEqual(Library.metadata(restored.book('naruto')),{});
});
test('loan blocks duplicate issue and deletion, return restores availability',()=>{
  const lib=new Library();const l=lib.issue('naruto','reader-1','2026-12-15','2026-12-02');
  assert.equal(lib.stats().available,lib.books().length-1);assert.equal(lib.stats('reader-1').issued,1);assert.equal(lib.stats('reader-2').issued,0);
  assert.throws(()=>lib.issue('naruto','reader-2','2026-12-16','2026-12-02'));
  assert.throws(()=>lib.deleteBook('naruto'));
  lib.returnBook(l.id,'2026-12-03');assert.equal(lib.stats().available,lib.books().length);
  assert.throws(()=>lib.returnBook(l.id,'2026-12-04'));
});
test('overdue begins after due date, invalid dates and unknown readers rejected',()=>{
  const lib=new Library();const l=lib.issue('naruto','reader-1','2026-12-02','2026-12-02');
  assert.equal(lib.overdue(l,'2026-12-02'),false);assert.equal(lib.overdue(l,'2026-12-03'),true);
  assert.throws(()=>lib.issue('one-piece','reader-1','2026-12-01','2026-12-02'));
  assert.throws(()=>lib.issue('one-piece','reader-1','2027-02-31','2026-12-02'));
  assert.throws(()=>lib.issue('one-piece','unknown','2026-12-15','2026-12-02'));
});
test('ratings contain one editable vote per reader rather than invented scores',()=>{
  const lib=new Library();assert.deepEqual(lib.rating('naruto'),{count:0,average:null});
  lib.rate('naruto','reader-1',5);lib.rate('naruto','reader-2',3);
  assert.deepEqual(lib.rating('naruto'),{count:2,average:4});
  lib.rate('naruto','reader-1',4);assert.deepEqual(lib.rating('naruto'),{count:2,average:3.5});
  assert.throws(()=>lib.rate('naruto','reader-1',6));
});
test('catalog CRUD and reader registration survive a JSON round trip',()=>{
  const lib=new Library();const b=lib.saveBook({title:'Test',author:'Author',volume:1,type:'Ранобэ'});
  lib.saveBook({...b,title:'Changed'});const r=lib.registerReader('Test Reader');lib.issue(b.id,r.id,'2026-12-15','2026-12-02');
  const restored=new Library(JSON.parse(JSON.stringify(lib.state)));
  assert.equal(restored.book(b.id).title,'Changed');assert.equal(restored.stats(r.id).issued,1);
  restored.returnBook(restored.active(b.id).id,'2026-12-03');restored.deleteBook(b.id);
  assert.throws(()=>restored.book(b.id));assert.equal(restored.state.loans.length,1);
});
