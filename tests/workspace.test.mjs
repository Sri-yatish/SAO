import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,existsSync} from 'node:fs';
import {SERVICES} from '../backend/worker/native.js';

function frontend(){
 const elements=new Map();
 const element=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',classList:{remove(){}},setAttribute(){},getBoundingClientRect(){return {height:94};}});return elements.get(id);};
 const context=vm.createContext({console,URLSearchParams,Intl,FormData,crypto,setTimeout,clearTimeout,location:{pathname:'/',search:''},history:{pushState(){}},window:{addEventListener(){},scrollTo(){}},document:{addEventListener(){},getElementById:element,querySelector:()=>element('top'),documentElement:{style:{setProperty(){}}}}});
 const page=readFileSync(new URL('../frontend/src/index.html',import.meta.url),'utf8').replace('__SERVICES__',JSON.stringify(SERVICES));
 const core=page.match(/<script>([\s\S]*?)<\/script>/)[1].replace('});session();','});');
 const extra=readFileSync(new URL('../frontend/src/extensions.js',import.meta.url),'utf8');
 const workspace=readFileSync(new URL('../frontend/src/workspace.js',import.meta.url),'utf8')+'\n'+readFileSync(new URL('../frontend/src/staff-queue.js',import.meta.url),'utf8')+'\n'+readFileSync(new URL('../frontend/src/assistant.js',import.meta.url),'utf8')+'\n'+readFileSync(new URL('../frontend/src/sarvam.js',import.meta.url),'utf8')+'\n'+readFileSync(new URL('../frontend/src/campus.js',import.meta.url),'utf8');
 vm.runInContext(core+'\n'+extra+'\n'+workspace,context);
 return {run:code=>vm.runInContext(code,context),context,elements};
}

test('dashboard links all original service categories, offices and campus modules to real destinations',()=>{
 const f=frontend(),html=f.run('home()');
 for(const service of SERVICES)assert.ok(html.includes('/services/'+service[0]+'/'));
 for(const title of ['Student dashboard','STUDENT AFFAIRS','Placement Office','Programme Office','My recent activity','Upcoming events','What can we help you find?'])assert.ok(html.includes(title));
 assert.ok(html.includes('/campus/events/'));assert.ok(html.includes('home-events'));
 for(const match of html.matchAll(/src="\/images\/([^"?]+)"/g))assert.ok(existsSync(new URL('../frontend/public/images/'+match[1],import.meta.url)),match[1]);
 assert.doesNotMatch(html,/Nexus|IEM Lucknow|localStorage|AI-powered|Manifest - Varchasva/);
});

test('workspace retains full student navigation without exposing owner actions to students',()=>{
 const f=frontend();f.run('state.user={role:"student",name:"Synthetic student",approved:1};nav()');
 const html=f.elements.get('navigation').innerHTML;
 for(const name of ['Library','Campus Placements','Academics','Clubs &amp; Committees','Office Appointments','My Requests &amp; Tracking'])assert.ok(html.includes(name),name);
 assert.doesNotMatch(html,/People &amp; Access|Audit &amp; Backup|Office Dashboard/);
 f.run('state.user.role="owner";nav()');assert.match(f.elements.get('navigation').innerHTML,/People &amp; Access/);
});

test('anonymous search finds Placement Office and makes no protected API calls',async()=>{
 const f=frontend();f.context.location.search='?q=placement%20office';
 f.run('api=()=>{throw new Error("Protected call from anonymous search")}');
 const html=await f.run('searchPage()');assert.match(html,/\/services\/placements\//);assert.match(html,/Sign in with your own account/);
});

test('approved search uses scoped backend and escapes hostile request and announcement content',async()=>{
 const f=frontend();f.context.location.search='?q=library';
 f.run('state.user={approved:1,role:"student"};api=async path=>path.startsWith("/requests")?{items:[{id:"SA-1",service:"library",subject:"<script>alert(1)</script>",status:"Submitted"}],total:1}:[{title:"library <img src=x>",body:"library text",created:"2026-11-19T00:00:00Z"}]');
 const html=await f.run('searchPage()');assert.match(html,/&lt;script&gt;/);assert.match(html,/&lt;img src=x&gt;/);assert.doesNotMatch(html,/<script>|<img src=x>/);
});

test('dashboard counts and recent activity reflect saved API results, with stale rendering discarded',async()=>{
 const f=frontend();f.run('state.sequence=3;api=async path=>path==="/summary"?{statuses:[{status:"Submitted",count:2},{status:"Needs Information",count:1},{status:"Resolved",count:1}],services:[],weeks:[]}:path==="/notifications"?[{id:"SA-1"}]:{items:[],total:0}');
 await f.run('hydrateWorkspace(3)');
 assert.match(f.elements.get('workspace-stats').innerHTML,/<strong>3<\/strong><span>Open requests/);
 assert.match(f.elements.get('workspace-recent').innerHTML,/No saved requests yet/);
 f.elements.get('workspace-stats').innerHTML='Preserve newer page';await f.run('hydrateWorkspace(2)');assert.equal(f.elements.get('workspace-stats').innerHTML,'Preserve newer page');
});

test('topic destinations distinguish working enquiry workflow from unconnected institutional systems',()=>{
 const f=frontend();for(const id of ['events','academics','appointments']){const html=f.run('topicPage("'+id+'")');assert.match(html,/\/student\/report\/\?service=/);assert.match(html,/not (been connected|connected|a confirmed|official)/);}
});

test('direct loads and refreshes serve the app shell on new public routes; APIs stay protected',async()=>{
 const source=readFileSync(new URL('../backend/worker/native.js',import.meta.url),'utf8').replace('./assistant.js',new URL('../backend/worker/assistant.js',import.meta.url).href).replace('./voice.js',new URL('../backend/worker/voice.js',import.meta.url).href);
 const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from('const PORTAL_PAGE="restored-shell";\n'+source).toString('base64'));
 for(const route of ['/search/?q=library','/campus/events/','/campus/academics/','/campus/appointments/']){
  const response=await worker.fetch(new Request('https://portal.example'+route),{});assert.equal(response.status,200,route);assert.equal(await response.text(),'restored-shell');
 }
 assert.equal((await worker.fetch(new Request('https://portal.example/api/requests'),{})).status,401);
 assert.equal((await worker.fetch(new Request('https://portal.example/unknown-path/'),{})).status,404);
});

test('voice is opt-in and permission-denial preserves typed input',()=>{
 const f=frontend();f.run('window.SpeechRecognition=class {start(){globalThis.started=(globalThis.started||0)+1;}abort(){globalThis.aborted=true;}};startPortalDictation()');assert.equal(f.context.started,undefined);assert.match(f.elements.get('voice-status').textContent,/consent/);
 f.elements.get('voice-consent').checked=true;f.run('document.getElementById("assistant-language").value="en-IN"');f.run('startPortalDictation()');assert.equal(f.context.started,1);f.run('portalRecognition.onerror({error:"not-allowed"})');assert.match(f.elements.get('voice-status').textContent,/permission was denied/);f.run('assistantCleanup()');assert.equal(f.context.aborted,true);
});

test('help page exposes honest unavailable-provider states and source-based answer actions',async()=>{
 const f=frontend();f.run('state.user={role:"student",approved:1};api=async()=>({mode:"guide",providers:[],voice:false})');const html=await f.run('assistantPage()');assert.match(html,/LIVE PROVIDER NOT CONNECTED/);assert.match(html,/Start Dictation/);assert.match(html,/Save Feedback/);assert.doesNotMatch(html,/OPENAI_API_KEY/);
});

test('dashboard, student navigation and empty activity offer no request creation shortcuts', async () => {
 const f = frontend();
 f.run('state.user = {id:"student",role:"student",approved:1}; nav()');
 f.run('api = async path => path === "/summary" ? {statuses:[],services:[],weeks:[]} : path === "/notifications" ? [] : {items:[]}');
 await f.run('hydrateWorkspace(state.sequence)');
 const html = f.run('home()') + f.elements.get('navigation').innerHTML + f.elements.get('workspace-recent').innerHTML;
 assert.doesNotMatch(html, /student\/report|Raise (a|your first) Request/i);
 assert.match(html, /student\/requests/);
});

test('every service page has one scoped action, opening a fixed form without a department selector', async () => {
 const f = frontend();
 f.run('state.user={id:"student",name:"Test student",role:"student",approved:1}');
 for (const [id,name] of SERVICES) {
  f.context.location.pathname = '/services/' + id + '/';
  await f.run('render()');
  const detail = f.elements.get('content').innerHTML;
  assert.equal((detail.match(/Raise a Request/g) || []).length,1,id);
  assert.ok(detail.includes('/student/report/?service=' + id),id);
  f.context.location.pathname = '/student/report/';
  f.context.location.search = '?service=' + id;
  await f.run('render()');
  const form = f.elements.get('content').innerHTML;
  assert.ok(form.includes(f.run('E(' + JSON.stringify(name + ' Request Form') + ')')),id);
  assert.ok(form.includes('data-context="service=' + id + '"'),id);
  assert.doesNotMatch(form, /<select|Choose a service/);
  assert.match(form, /name="files"/);
 }
});

test('invalid and paused contexts cannot open a form, and drafts cannot cross desks or accounts', () => {
 const f = frontend();
 f.run('state.user={id:"student",role:"student",approved:1};state.configuration={hostel:{enabled:0}}');
 for (const query of ['', '?service=invalid','?service=library&service=hostel','?service=library&topic=academics','?service=hostel']) {
  f.context.location.search=query;
  assert.doesNotMatch(f.run('report()'), /id="request-form"/,query);
 }
 f.context.location.search='?service=library';
 const savedKey=f.run('requestDraftKey(requestContext())');
 f.context.sessionStorage={getItem:key=>key===savedKey?'{"subject":"Library draft only"}':null};
 assert.match(f.run('report()'), /Library draft only/);
 f.context.location.search='?service=dining'; assert.doesNotMatch(f.run('report()'), /Library draft only/);
 f.context.location.search='?service=library';f.run('state.user.id="another"'); assert.doesNotMatch(f.run('report()'), /Library draft only/);
});

test('lobby uses hosted sign-in for visitors and links signed-in users to a protected dashboard', async () => {
 const f=frontend();
 const visitor=f.run('lobby()');
 assert.match(visitor,/LEVEL UP YOUR <em>CAMPUS EXPERIENCE\./);
 assert.match(visitor,/href="\/signin-with-chatgpt\?return_to=%2Fstudent%2Fdashboard%2F"/);
 assert.doesNotMatch(visitor,/Open Dashboard/);
 assert.ok(existsSync(new URL('../frontend/public/images/campus-lobby-dusk.jpg',import.meta.url)));
 f.context.location.pathname='/student/dashboard/';
 await f.run('render()');
 assert.match(f.elements.get('content').innerHTML,/Welcome to Student Affairs/);
 f.run('state.user={id:"demo",approved:1,role:"student",name:"Synthetic <visitor>"}; api=async () => ({items:[], statuses:[], services:[], weeks:[]})');
 assert.match(f.run('lobby()'),/href="\/student\/dashboard\/"[^>]*>Open Dashboard/);
 await f.run('render()');
 const dashboard=f.elements.get('content').innerHTML;
 assert.match(dashboard,/Student dashboard/);
 assert.match(dashboard,/Synthetic &lt;visitor&gt;/);
 assert.doesNotMatch(dashboard,/Raise a Request|student\/report/);
});

test('staff queue retains filters for pagination and only shows permitted departments', async () => {
 const f=frontend();
 f.context.location.pathname='/staff/';
 f.context.location.search='?service=library&status=open&assignment=mine&sort=oldest&page=2';
 f.run('state.user={id:"demo-officer",role:"staff",approved:1,service_scope:JSON.stringify(["library"])}; api=async path=>{globalThis.requestPath=path;return {items:[],total:51,page:2,queue:{active:7,unassigned:3,mine:2,waiting:1,replied:1}}}');
 await f.run('render()');
 const html=f.elements.get('content').innerHTML;
 assert.match(html,/Staff Workspace/);
 assert.match(html,/Apply Filters/);
 assert.match(html,/value="library" selected/);
 assert.doesNotMatch(html,/option value="dining"/);
 assert.match(html,/page=3/);
 const query=new URL(f.context.requestPath,'https://portal.example').searchParams;
 for(const [key,value] of [['queue','1'],['service','library'],['status','open'],['assignment','mine'],['sort','oldest'],['page','2']])assert.equal(query.get(key),value);
 f.run('state.user.role="student"');
 await assert.rejects(f.run('staffQueuePage()'),/approved officers/);
});

test('request details copy the tracking ID and expose the receipt only to the submitter', async () => {
 const f=frontend();
 f.run('state.user={id:"student",role:"student",approved:1}');
 const own=f.run('requestReferenceActions({id:"SA-01234567",owner:"student"})');
 assert.match(own,/Copy Request ID/);
 assert.match(own,/\/api\/requests\/SA-01234567\/receipt/);
 f.run('state.user={id:"officer",role:"staff",approved:1}');
 const officer=f.run('requestReferenceActions({id:"SA-01234567",owner:"student"})');
 assert.match(officer,/Copy Request ID/);
 assert.doesNotMatch(officer,/Download Receipt/);
 f.context.navigator={clipboard:{async writeText(value){f.context.copied=value;}}};
 await f.run('copyRequestId({dataset:{requestId:"SA-01234567"}})');
 assert.equal(f.context.copied,'SA-01234567');
 assert.equal(f.elements.get('request-reference-feedback').textContent,'Request ID copied.');
 f.context.navigator.clipboard.writeText=async()=>{throw Error('unavailable');};
 await f.run('copyRequestId({dataset:{requestId:"SA-01234567"}})');
 assert.match(f.elements.get('request-reference-feedback').textContent,/Select and copy/);
});
