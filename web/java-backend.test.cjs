const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const os=require('node:os');const path=require('node:path');
const {once}=require('node:events');
const {startJava}=require('./java-gateway.cjs');const Library=require('./library.js');
test('Java SQLite: migration, CRUD, loans, version conflicts, rollback, backup and restart',async t=>{
  const folder=fs.mkdtempSync(path.join(os.tmpdir(),'mori-integration-')),database=path.join(folder,'test.sqlite');let backend=startJava({database});
  t.after(async()=>{if(backend.child.exitCode===null){const exit=once(backend.child,'exit');backend.child.kill();await exit;}});
  async function request(method,url,body){const r=await backend.request(method,url,body);return {status:r.status,data:await r.json()};}
  let result=await request('GET','/state');assert.equal(result.data.initialized,false);
  const original=new Library();original.rate('naruto','reader-1',5);
  result=await request('POST','/import',{state:original.state});assert.equal(result.status,200);let version=result.data.version;
  assert.equal(result.data.state.books.length,original.books().length);assert.equal(result.data.state.ratings.naruto['reader-1'],5);
  async function change(method,url,extra={}){const r=await request(method,url,{role:'librarian',version,...extra});if(r.status===200)version=r.data.version;return r;}
  assert.equal((await change('POST','/books',{book:{title:'Invalid',author:'Test',volume:1.5,type:'Манга'}})).status,400);
  assert.equal((await change('POST','/ratings',{role:'reader',bookId:'naruto',readerId:'reader-1',value:4.5})).status,400);
  result=await change('POST','/books',{book:{title:'Integration book',author:'Test',volume:1,type:'Маньхуа',genres:'Фэнтези, Драма'}});assert.equal(result.status,200);const id=result.data.state.books.at(-1).id;assert.equal(result.data.state.books.at(-1).type,'Маньхуа');
  result=await change('PUT','/books/'+id,{book:{title:'Changed',author:'Test',volume:2,type:'Манга',genres:['Фэнтези']}});assert.equal(result.data.state.books.at(-1).title,'Changed');
  result=await change('POST','/readers',{name:'Integration reader'});const reader=result.data.state.readers.at(-1).id;
  const due=Library.today();result=await change('POST','/loans',{bookId:id,readerId:reader,dueDate:due});assert.equal(result.status,200);const loan=result.data.state.loans.at(-1).id;
  assert.equal((await change('POST','/loans',{bookId:id,readerId:reader,dueDate:due})).status,400);
  assert.equal((await change('DELETE','/books/'+id)).status,400);
  assert.equal((await change('POST','/readers',{role:'reader',name:'Forbidden'})).status,400);
  assert.equal((await change('POST','/readers',{version:version-1,name:'Stale'})).status,409);
  result=await change('POST','/loans/'+loan+'/return');assert.ok(result.data.state.loans.at(-1).returnDate);
  assert.equal((await change('POST','/loans/'+loan+'/return')).status,400);
  const backup=(await request('GET','/backup')).data;
  await change('DELETE','/books/'+id);assert.equal((await request('GET','/state')).data.state.books.at(-1).deleted,true);
  result=await change('POST','/restore',{backup});assert.equal(result.status,200);assert.equal(result.data.state.books.at(-1).deleted,undefined);
  const invalid=structuredClone(backup);invalid.state.ratings.naruto.missingReader=5;
  assert.equal((await change('POST','/restore',{backup:invalid})).status,400);
  const beforeRestart=(await request('GET','/state')).data;assert.equal(beforeRestart.version,version);
  const exit=once(backend.child,'exit');backend.child.kill();await exit;backend=startJava({database});
  assert.deepEqual((await request('GET','/state')).data,beforeRestart);
  assert.equal(fs.readFileSync(database).subarray(0,15).toString(),'SQLite format 3');
  assert.ok(fs.readdirSync(path.join(folder,'backups')).some(n=>n.startsWith('browser-before-import')));
});
