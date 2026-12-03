// One-time, optimistic-concurrency merge through the Java API; archives original data before changes.
const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
const titles=require('../web/catalog-expansion.js');
(async()=>{
 const base='http://127.0.0.1:8091/api/library';
 const before=await(await fetch(base+'/state')).json();if(!before.initialized)throw Error('Initialize the user catalogue before adding titles');
 const state=structuredClone(before.state);let added=0;
 for(const {aiTags,sources,...book} of titles){
  if(state.books.some(b=>b.id===book.id||b.title.toLocaleLowerCase()===book.title.toLocaleLowerCase()))continue;
  if(!fs.existsSync(path.join(__dirname,'..','web','assets',book.cover+'.jpg')))throw Error('Missing cover: '+book.id);
  state.books.push(book);added++;
 }
 if(!added){console.log('Titles already present; no database changes');return;}
 const backup={format:'mangamori-backup-v1',createdAt:new Date().toISOString(),state:before.state};
 const dir=path.join(__dirname,'..','data','backups');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'before-new-titles-'+Date.now()+'.json'),JSON.stringify(backup,null,2),{flag:'wx'});
 const response=await fetch(base+'/restore',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:before.version,role:'librarian',backup:{...backup,state}})});
 const after=await response.json();if(!response.ok)throw Error(after.message);
 assert.deepEqual(after.state.loans,before.state.loans);assert.deepEqual(after.state.readers,before.state.readers);assert.deepEqual(after.state.ratings,before.state.ratings);
 for(const book of before.state.books)assert.deepEqual(after.state.books.find(b=>b.id===book.id),book);
 console.log(JSON.stringify({added,visibleBooks:after.state.books.filter(b=>!b.deleted).length,types:Object.fromEntries(['Манга','Манхва','Маньхуа'].map(type=>[type,after.state.books.filter(b=>!b.deleted&&b.type===type).length])),originalDataPreserved:true}));
})().catch(e=>{console.error(e.message);process.exitCode=1});
