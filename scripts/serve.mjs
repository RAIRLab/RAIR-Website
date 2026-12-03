import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const port=Number(process.env.PORT||4173);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.avif':'image/avif','.ico':'image/x-icon','.json':'application/json','.zip':'application/zip','.txt':'text/plain; charset=utf-8'};
http.createServer(async(req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  let file=path.resolve(root,'.'+pathname);
  if(file!==path.resolve(root)&&!file.startsWith(root))throw Error();
  if((await stat(file)).isDirectory()){if(!pathname.endsWith('/')){res.writeHead(301,{Location:pathname+'/'}).end();return}file=path.join(file,'index.html')}
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'}).end(await readFile(file));
 }catch{res.writeHead(404,{'Content-Type':'text/plain'}).end('Page not found')}
}).listen(port,'127.0.0.1',()=>console.log('RAIR Lab preview: http://127.0.0.1:'+port+'/'));
