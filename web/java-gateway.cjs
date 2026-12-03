const {spawn}=require('node:child_process');
const path=require('node:path');
const crypto=require('node:crypto');
function startJava({database=path.join(__dirname,'..','data','mangamori.sqlite')}={}){
  const token=crypto.randomBytes(32).toString('hex');
  const root=path.resolve(__dirname,'..');
  const child=spawn(process.env.MORI_JAVA||'java',['-Dfile.encoding=UTF-8','-cp',path.join(root,'out','classes')+path.delimiter+path.join(root,'.deps','*'),'kz.library.web.WebServer','0',database],{windowsHide:true,stdio:['ignore','pipe','pipe'],env:{...process.env,MORI_BACKEND_TOKEN:token,GEMINI_API_KEY:''}});
  let port,buffer='';
  const ready=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Java startup timed out')),20000);
    child.stdout.on('data',chunk=>{buffer+=chunk;const match=buffer.match(/MORI_JAVA_READY:(\d+)/);if(match){port=Number(match[1]);clearTimeout(timer);resolve();}});
    child.on('error',e=>{clearTimeout(timer);reject(e);});
    child.on('exit',()=>{clearTimeout(timer);reject(Error('Java backend stopped'));});
    child.stderr.on('data',chunk=>process.stderr.write(chunk));
  });
  ready.catch(e=>console.error(e.message));
  process.on('exit',()=>child.kill());
  return {ready,child,async request(method,route,body){await ready;return fetch(`http://127.0.0.1:${port}/api/library${route}`,{method,headers:{'Content-Type':'application/json','X-Mori-Token':token},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(10000)});}};
}
module.exports={startJava};
