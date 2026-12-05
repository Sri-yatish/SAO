// Local QA only. This mock identity is not included in the deployment artifact.
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFile,readdir} from 'node:fs/promises';
const source=await readFile(new URL('../dist/server/index.js',import.meta.url),'utf8');
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const raw=new DatabaseSync(':memory:');raw.exec('PRAGMA foreign_keys=ON');
for(const name of (await readdir(new URL('../backend/drizzle/',import.meta.url))).filter(x=>x.endsWith('.sql')).sort())raw.exec(await readFile(new URL('../backend/drizzle/'+name,import.meta.url),'utf8'));
const DB={prepare(query){return {bind(...args){return {
 async first(){return raw.prepare(query).get(...args)??null;},
 async all(){return {results:raw.prepare(query).all(...args)};},
 async run(){return {meta:{changes:Number(raw.prepare(query).run(...args).changes)}};},
 execute(){const statement=raw.prepare(query);return /^\s*SELECT/i.test(query)?{results:statement.all(...args)}:statement.run(...args);},
 };}};},async batch(stmts){raw.exec('BEGIN');try{const result=stmts.map(x=>x.execute());raw.exec('COMMIT');return result;}catch(e){raw.exec('ROLLBACK');throw e;}}};
const objects=new Map(),BUCKET={async put(key,data){objects.set(key,data);},async get(key){return objects.has(key)?{body:objects.get(key)}:null;},async delete(key){objects.delete(key);}};
createServer(async(req,res)=>{
 try{
 const headers=new Headers(req.headers);
 headers.set('oai-authenticated-user-id','synthetic-preview-owner');
 headers.set('oai-authenticated-user-email','preview@example.test');
 headers.set('oai-authenticated-user-full-name','Synthetic Preview Owner');
 const bytes=[];for await(const chunk of req)bytes.push(chunk);
 const request=new Request('http://127.0.0.1:8770'+req.url,{method:req.method,headers,body:['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(bytes)});
 const result=await worker.fetch(request,{DB,BUCKET,PORTAL_OWNER_EMAIL:'preview@example.test'});
 res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()));
 }catch{res.writeHead(500);res.end('Preview error');}
}).listen(8770,'127.0.0.1',()=>console.log('Local synthetic QA preview: http://127.0.0.1:8770'));
