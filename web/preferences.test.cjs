const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{once}=require('node:events');
const {startJava}=require('./java-gateway.cjs'),Library=require('./library.js');
test('profile preferences are isolated, validated, backed up and retained across restart',async t=>{
 const database=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'mori-prefs-')),'test.sqlite');let backend=startJava({database}),version;
 t.after(async()=>{if(backend.child.exitCode===null){const exit=once(backend.child,'exit');backend.child.kill();await exit;}});
 async function req(method,url,body){const res=await backend.request(method,url,body?{version,...body}:undefined),data=await res.json();if(res.status===200&&data.version!==undefined)version=data.version;return {status:res.status,data};}
 const original=new Library().state;delete original.preferences;assert.equal((await req('POST','/import',{state:original})).status,200);
 const reader={role:'reader',readerId:'reader-1',settings:{theme:'dark',avatar:'moon',ignored:'discard'}};
 let r=await req('PUT','/preferences',reader);assert.equal(r.status,200);assert.deepEqual(r.data.state.preferences['reader:reader-1'],{theme:'dark',avatar:'moon'});
 r=await req('PUT','/preferences',{role:'librarian',settings:{theme:'light',avatar:'amber'}});assert.equal(r.data.state.preferences.librarian.avatar,'amber');assert.equal(r.data.state.preferences['reader:reader-1'].theme,'dark');assert.equal(r.data.state.preferences['reader:reader-2'],undefined);
 for(const settings of [{theme:'hacked',avatar:'moon'},{theme:'dark',avatar:'https://example.com'}])assert.equal((await req('PUT','/preferences',{...reader,settings})).status,400);
 assert.equal((await req('PUT','/preferences',{...reader,readerId:'missing'})).status,400);
 assert.equal((await req('PUT','/preferences',{...reader,role:'admin'})).status,400);
 const backup=(await req('GET','/backup')).data;assert.equal((await req('POST','/restore',{role:'librarian',backup})).status,200);
 const before=(await req('GET','/state')).data;const exit=once(backend.child,'exit');backend.child.kill();await exit;backend=startJava({database});assert.deepEqual((await req('GET','/state')).data,before);
 const legacy=structuredClone(backup);delete legacy.state.preferences;assert.equal((await req('POST','/restore',{role:'librarian',backup:legacy})).status,200);
 assert.deepEqual((await req('GET','/state')).data.state.preferences,{});
});
