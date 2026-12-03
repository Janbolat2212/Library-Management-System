const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
(async()=>{
 const context=vm.createContext({});
 for(const file of ['catalog-december.js','catalog-expansion.js','catalog-metadata.js','library.js'])vm.runInContext(fs.readFileSync(path.join(root,'web',file),'utf8'),context,{filename:file});
 assert.equal(vm.runInContext('new MoriLibrary().books().length',context),33);
 const data=await(await fetch('http://127.0.0.1:8091/api/library/state')).json();
 const metadata=require('../web/catalog-metadata.js'), additions=require('../web/catalog-december.js');
 for(const book of additions){
  const saved=data.state.books.find(b=>b.id===book.id);assert.ok(saved);assert.equal(saved.description,book.description);assert.deepEqual(saved.genres,book.genres);
  const image=await fetch('http://127.0.0.1:8091/assets/'+book.cover+'.jpg');assert.equal(image.status,200);assert.ok((await image.arrayBuffer()).byteLength>10000);
 }
 const books=data.state.books.filter(b=>!b.deleted).map(b=>({id:b.id,title:b.title,type:b.type,description:b.description||'',genres:b.genres||metadata[b.id]?.genres||[],aiTags:metadata[b.id]?.aiTags||[],available:true,readable:!!b.pdf}));
 const bytes=Buffer.byteLength(JSON.stringify({messages:[{role:'user',text:'Хочу исекай с нечеловеческим героем'}],books}));
 console.log(JSON.stringify({browserScriptOrder:'OK',newTitles:16,visibleTitles:books.length,allCoversHTTP200:true,aiPayloadBytes:bytes,withinGatewayLimit:bytes<=65536}));
 assert.ok(bytes<=65536,'Expanded catalogue exceeds gateway body limit');
})().catch(e=>{console.error(e);process.exitCode=1;});
