import {mkdir,copyFile,readFile,readdir,writeFile} from 'node:fs/promises';
import {SERVICES} from '../backend/worker/native.js';
const root=new URL('../',import.meta.url),assets={};
const frontend=new URL('frontend/',root);
for(const name of await readdir(new URL('public/images/',frontend))){
 const data=await readFile(new URL('public/images/'+name,frontend));
 assets['/images/'+name]={data:data.toString('base64'),mime:name.endsWith('.svg')?'image/svg+xml':name.endsWith('.png')?'image/png':name.endsWith('.jpg')?'image/jpeg':'image/webp'};
}
const page=(await readFile(new URL('src/index.html',frontend),'utf8')).replace('__SERVICES__',JSON.stringify(SERVICES));
const extendedPage=page.replace('</style>', '\n'+await readFile(new URL('src/workspace.css',frontend),'utf8')+'\n'+await readFile(new URL('src/lobby.css',frontend),'utf8')+'\n</style>').replace('</script>', '\n'+await readFile(new URL('src/extensions.js',frontend),'utf8')+'\n'+await readFile(new URL('src/workspace.js',frontend),'utf8')+'\n'+await readFile(new URL('src/staff-queue.js',frontend),'utf8')+'\n'+await readFile(new URL('src/assistant.js',frontend),'utf8')+'\n'+await readFile(new URL('src/sarvam.js',frontend),'utf8')+'\n'+await readFile(new URL('src/campus.js',frontend),'utf8')+'\n</script>');
const knowledge=(await readFile(new URL('backend/worker/knowledge.js',root),'utf8')).replaceAll('export ','');
const assistant=(await readFile(new URL('backend/worker/assistant.js',root),'utf8')).replace(/^import .*;\r?\n/m,'').replaceAll('export ','');
const voice=(await readFile(new URL('backend/worker/voice.js',root),'utf8')).replace(/^import .*;\r?\n/m,'').replaceAll('export ','');
const server=knowledge+'\n'+assistant+'\n'+voice+'\n'+(await readFile(new URL('backend/worker/native.js',root),'utf8')).replace(/^import .*;\r?\n/gm,'');
await mkdir(new URL('dist/server/',root),{recursive:true});
await mkdir(new URL('dist/.openai/',root),{recursive:true});
await writeFile(new URL('dist/server/index.js',root),'const PORTAL_PAGE='+JSON.stringify(extendedPage)+';\nconst ASSETS='+JSON.stringify(assets)+';\n'+server);
await copyFile(new URL('.openai/hosting.json',root),new URL('dist/.openai/hosting.json',root));
console.log('Built native GPT Site with '+Object.keys(assets).length+' original images. No external backend required.');
