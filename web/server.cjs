// Same-origin local gateway: static UI, Gemini and a Java/SQLite library service.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
const {createAIService}=require('./mori-ai.cjs');
const ai=createAIService();
const backend=require('./java-gateway.cjs').startJava();
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));}
function allowedOrigin(req){
  if(!/^(127\.0\.0\.1|localhost):8091$/.test(req.headers.host||''))return false;
  if(!req.headers.origin)return req.headers['sec-fetch-site']!=='cross-site';
  return req.headers.origin===`http://${req.headers.host}`;
}
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.pdf':'application/pdf','.md':'text/plain; charset=utf-8','.json':'application/json; charset=utf-8','.ico':'image/x-icon'};
const server = http.createServer((req,res)=>{
  if(!/^(127\.0\.0\.1|localhost):8091$/.test(req.headers.host||'')){res.writeHead(403);res.end();return;}
  if(req.url.startsWith('/api/library/')){
    if(!allowedOrigin(req)){json(res,403,{message:'Same-origin requests only'});return;}
    const chunks=[];let bytes=0,large=false;
    req.on('data',chunk=>{bytes+=chunk.length;if(bytes>1048576){large=true;}else chunks.push(chunk);});
    req.on('end',async()=>{
      if(large){json(res,413,{message:'Backup/request exceeds 1 MB'});return;}
      try{
        const body=chunks.length?JSON.parse(Buffer.concat(chunks).toString('utf8')):undefined;
        const upstream=await backend.request(req.method,req.url.slice('/api/library'.length),body);
        json(res,upstream.status,await upstream.json());
      }catch(e){json(res,503,{message:'Java дерекқоры қолжетімсіз. Қайта іске қосыңыз.'});}
    });return;
  }
  if(req.url==='/api/ai/status'&&req.method==='GET'){json(res,200,ai.status());return;}
  if(req.url==='/api/ai/chat'){
    if(req.method!=='POST'){json(res,405,{message:'POST required'});return;}
    if(!allowedOrigin(req)||String(req.headers['content-type']||'').split(';')[0].trim()!=='application/json'){json(res,403,{message:'Same-origin JSON requests only'});return;}
    const chunks=[];let bytes=0,tooLarge=false;
    req.on('data',chunk=>{bytes+=chunk.length;if(bytes>65536){if(!tooLarge)json(res,413,{message:'Сұрау тым үлкен.'});tooLarge=true;}else chunks.push(chunk);});
    req.on('end',async()=>{
      if(tooLarge)return;
      let payload;try{payload=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{json(res,400,{message:'Invalid JSON'});return;}
      try{json(res,200,await ai.chat(payload));}catch(error){json(res,error.status||500,{code:error.code||'SERVER_ERROR',message:error.status?error.message:'AI серверінде қате пайда болды.'});}
    });
    return;
  }
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});res.end();return;}
  let file;
  try{
    let pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1:8091').pathname);
    if(pathname==='/')pathname='/index.html';
    if(pathname.includes('\0')||pathname.split(/[\\/]/).some(part=>part.startsWith('.'))){res.writeHead(403);res.end();return;}
    file=path.resolve(root,'.'+pathname);
    if(!file.startsWith(root+path.sep)||!mime[path.extname(file).toLowerCase()]){res.writeHead(404);res.end();return;}
  }catch{res.writeHead(400);res.end();return;}
  fs.stat(file,(error,stat)=>{
    if(error||!stat.isFile()){res.writeHead(404);res.end('Not found');return;}
    res.writeHead(200,{'Content-Type':mime[path.extname(file).toLowerCase()],'Content-Length':stat.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD'){res.end();return;}
    const stream=fs.createReadStream(file);
    stream.on('error',()=>res.destroy());stream.pipe(res);
    res.on('close',()=>stream.destroy());
  });
});
server.on('error',error=>{console.error(`MangaMori could not start: ${error.message}`);process.exit(1);});
server.listen(8091,'127.0.0.1',()=>{
  fs.mkdirSync(path.join(root,'.runtime'),{recursive:true});
  fs.writeFileSync(path.join(root,'.runtime','server.pid'),String(process.pid));
  console.log('MangaMori is running: http://127.0.0.1:8091/');
});
