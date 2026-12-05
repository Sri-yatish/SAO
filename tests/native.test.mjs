import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker, {SERVICES} from '../backend/worker/native.js';

const origin='https://synthetic-portal.chatgpt.site';
const identities={limited:['limited-id','limited@example.test'],owner:['owner-id','owner@example.test'],student:['student-id','student@example.test'],other:['other-id','other@example.test'],officer:['officer-id','officer@example.test']};
function fixture(accounts = identities){
 const raw=new DatabaseSync(':memory:');raw.exec('PRAGMA foreign_keys=ON');
 for(const name of readdirSync(new URL('../backend/drizzle/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort())raw.exec(readFileSync(new URL('../backend/drizzle/'+name,import.meta.url),'utf8'));
 const prepare=query=>({bind(...args){return {
  async first(){return raw.prepare(query).get(...args)??null;},
  async all(){return {results:raw.prepare(query).all(...args)};},
  async run(){const r=raw.prepare(query).run(...args);return {success:true,meta:{changes:Number(r.changes)}};},
  execute(){const statement=raw.prepare(query);return /^\s*SELECT/i.test(query)?{results:statement.all(...args)}:statement.run(...args);},
 };}});
 const DB={prepare,async batch(statements){raw.exec('BEGIN');try{const values=statements.map(x=>x.execute());raw.exec('COMMIT');return values;}catch(error){raw.exec('ROLLBACK');throw error;}}};
 const objects=new Map();const BUCKET={async put(key,bytes){objects.set(key,bytes.slice());},async get(key){return objects.has(key)?{body:objects.get(key)}:null;},async delete(key){objects.delete(key);}};
 const env={DB,BUCKET,PORTAL_OWNER_EMAIL:'owner@example.test'};
 async function call(identity,path,method='GET',payload,extra={}){
  const headers=new Headers({'Origin':origin,'X-Requested-With':'CampusConnect',...extra});
  if(identity){headers.set('oai-authenticated-user-id',accounts[identity][0]);headers.set('oai-authenticated-user-email',accounts[identity][1]);headers.set('oai-authenticated-user-full-name','Synthetic '+identity);}
  if(payload&&!(payload instanceof FormData))headers.set('Content-Type','application/json');
  const request=new Request(origin+path,{method,headers,body:payload?(payload instanceof FormData?payload:JSON.stringify(payload)):undefined});
  return worker.fetch(request,env);
 }
 async function approve(who,role='student'){
  await call('owner','/api/session');await call(who,'/api/session');
  const target=raw.prepare('SELECT * FROM portal_members WHERE id=?').get(accounts[who][0]);
  const response=await call('owner','/api/members/'+target.id,'PATCH',{approved:true,role,version:target.version});assert.equal(response.status,200);
 }
 async function create(who='student',reference=crypto.randomUUID()){
  await approve(who);const response=await call(who,'/api/requests','POST',{service:'library',subject:'Synthetic library support',description:'Synthetic report for a college project demonstration.',location:'Synthetic study area',client_ref:reference});
  assert.equal(response.status,201);return response.json();
 }
 return {raw,env,objects,call,approve,create};
}

test('hosted identity is required and first-time demo students enrol without owner approval',async()=>{
 const f=fixture();assert.equal((await f.call(null,'/api/requests')).status,401);
 const session=await (await f.call('student','/api/session')).json();assert.equal(session.user.approved,1);assert.equal(session.user.role,'student');
 assert.equal((await f.call('student','/api/requests')).status,200);
 assert.equal((await f.call('student','/api/members')).status,403);
 f.raw.close();
});

test('untouched legacy pending students enrol once without changing identity or records',async()=>{
 const f=fixture();f.raw.prepare("INSERT INTO portal_members (id,email,name,role,approved,version,created) VALUES (?,?,?,'student',0,0,?)").run('student-id','student@example.test','Synthetic old student',new Date().toISOString());
 const session=await (await f.call('student','/api/session')).json();assert.equal(session.user.approved,1);assert.equal(session.user.role,'student');assert.equal(session.user.name,'Synthetic old student');assert.equal(session.user.version,1);
 await f.call('student','/api/session');assert.equal(f.raw.prepare("SELECT count(*) n FROM portal_audit WHERE action='Demo student self-service enabled'").get().n,1);f.raw.close();
});

test('restricted legacy students and pending officers cannot bypass explicit provisioning',async()=>{
 const f=fixture();for(const [id,role,version] of [['student-id','student',1],['officer-id','staff',0]])f.raw.prepare('INSERT INTO portal_members (id,email,name,role,approved,version,created) VALUES (?,?,?,?,0,?,?)').run(id,id+'@example.test','Synthetic restricted account',role,version,new Date().toISOString());
 for(const who of ['student','officer']){const session=await (await f.call(who,'/api/session')).json();assert.equal(session.user.approved,0);assert.equal((await f.call(who,'/api/requests')).status,403);}
 f.raw.close();
});

test('a revocation audit blocks re-enrolment even if a legacy account version is zero',async()=>{
 const f=fixture();await f.call('owner','/api/session');f.raw.prepare("INSERT INTO portal_members (id,email,name,role,approved,version,created) VALUES ('student-id','student@example.test','Synthetic blocked','student',0,0,?)").run(new Date().toISOString());
 f.raw.prepare("INSERT INTO portal_audit (id,actor,action,target,created) VALUES ('legacy-revocation','owner-id','Account access revoked','student-id',?)").run(new Date().toISOString());
 const session=await (await f.call('student','/api/session')).json();assert.equal(session.user.approved,0);assert.equal((await f.call('student','/api/requests')).status,403);f.raw.close();
});

test('self-service students submit and track only their own synthetic requests and cannot promote themselves',async()=>{
 const f=fixture();const response=await f.call('student','/api/requests?role=staff','POST',{service:'library',subject:'Synthetic self-service test',description:'Synthetic request submitted without owner approval.',client_ref:crypto.randomUUID(),role:'owner',approved:true});assert.equal(response.status,201);const record=await response.json();
 assert.equal((await f.call('student','/api/requests/'+record.id)).status,200);assert.equal((await f.call('other','/api/requests/'+record.id)).status,404);
 const session=await (await f.call('student','/api/session')).json();assert.equal(session.user.role,'student');
 assert.equal((await f.call('student','/api/members')).status,403);assert.equal((await f.call('student','/api/notices','POST',{title:'Synthetic forbidden',body:'Students cannot publish institutional notices.'})).status,403);
 assert.equal((await f.call('student','/api/profile','PATCH',{name:'Synthetic',version:session.user.version,role:'staff'})).status,400);f.raw.close();
});

test('student-to-staff workflow persists assignment, response, status and student tracking',async()=>{
 const f=fixture();const report=await f.create();await f.approve('officer','staff');
 assert.equal((await f.call('officer','/api/requests/'+report.id,'PATCH',{version:0,assignee:'officer-id'})).status,200);
 let detail=await (await f.call('student','/api/requests/'+report.id)).json();assert.equal(detail.record.status,'Assigned');assert.equal(detail.record.assignee,'officer-id');
 assert.equal((await f.call('officer','/api/requests/'+report.id+'/messages','POST',{message:'Synthetic officer response: your report is being reviewed.'})).status,201);
 detail=await (await f.call('student','/api/requests/'+report.id)).json();assert.equal(detail.messages.length,1);
 assert.equal((await f.call('officer','/api/requests/'+report.id,'PATCH',{version:detail.record.version,status:'In Progress'})).status,200);
 detail=await (await f.call('student','/api/requests/'+report.id)).json();
 assert.equal((await f.call('officer','/api/requests/'+report.id,'PATCH',{version:detail.record.version,status:'Resolved'})).status,200);
 detail=await (await f.call('student','/api/requests/'+report.id)).json();assert.equal(detail.record.status,'Resolved');assert.equal(detail.updates.length,4);
 assert.equal((await f.call('student','/api/requests/'+report.id,'PATCH',{version:detail.record.version,status:'Reopened'})).status,200);
 assert.equal(f.raw.prepare('SELECT status FROM portal_requests WHERE id=?').get(report.id).status,'Reopened');f.raw.close();
});

test('other students cannot read, reply to, change or upload to someone else’s request',async()=>{
 const f=fixture(),report=await f.create();await f.approve('other');
 for(const [method,payload,suffix]of [['GET',null,''],['PATCH',{status:'Resolved',version:0},''],['POST',{message:'Synthetic forbidden response'},'/messages']]){
  assert.equal((await f.call('other','/api/requests/'+report.id+suffix,method,payload)).status,404);
 }
 assert.equal((await (await f.call('other','/api/requests')).json()).total,0);f.raw.close();
});

test('revocation is enforced immediately for existing hosted identity',async()=>{
 const f=fixture(),report=await f.create();const m=f.raw.prepare('SELECT * FROM portal_members WHERE id=?').get('student-id');
 assert.equal((await f.call('owner','/api/members/student-id','PATCH',{version:m.version,role:'student',approved:false})).status,200);
 assert.equal((await f.call('student','/api/requests/'+report.id)).status,403);
 assert.equal((await f.call('student','/api/requests')).status,403);f.raw.close();
});

test('only owner can change account roles and owner cannot revoke own access',async()=>{
 const f=fixture();await f.approve('officer','staff');await f.approve('student');
 assert.equal((await f.call('officer','/api/members/student-id','PATCH',{role:'staff',approved:true,version:1})).status,403);
 assert.equal((await f.call('owner','/api/members/owner-id','PATCH',{role:'student',approved:false,version:0})).status,400);
 const m=f.raw.prepare('SELECT * FROM portal_members WHERE id=?').get('student-id');
 assert.equal((await f.call('owner','/api/members/student-id','PATCH',{role:'staff',approved:true,version:m.version-1})).status,409);f.raw.close();
});

test('idempotent report submission prevents duplicate records after retries',async()=>{
 const f=fixture(),report=await f.create('student','synthetic-idempotent-key');
 const response=await f.call('student','/api/requests','POST',{service:'library',subject:'Synthetic library support',description:'Synthetic report for a college project demonstration.',client_ref:'synthetic-idempotent-key'});
 assert.equal(response.status,200);assert.equal((await response.json()).id,report.id);assert.equal(f.raw.prepare('SELECT count(*) AS n FROM portal_requests').get().n,1);f.raw.close();
});

test('stale updates and invalid transitions are rejected, and students cannot resolve requests',async()=>{
 const f=fixture(),report=await f.create();
 assert.equal((await f.call('student','/api/requests/'+report.id,'PATCH',{version:0,status:'Resolved'})).status,403);
 assert.equal((await f.call('owner','/api/requests/'+report.id,'PATCH',{version:0,status:'Resolved'})).status,400);
 assert.equal((await f.call('owner','/api/requests/'+report.id,'PATCH',{version:0,assignee:'owner-id'})).status,200);
 assert.equal((await f.call('owner','/api/requests/'+report.id,'PATCH',{version:0,status:'In Progress'})).status,409);f.raw.close();
});

test('private uploads enforce ownership, real file signatures and size/count limits',async()=>{
 const f=fixture(),report=await f.create();await f.approve('other');
 const upload=()=>{const form=new FormData();form.set('file',new File(['%PDF-1.4\nSynthetic demonstration'], 'synthetic.pdf',{type:'application/pdf'}));return form;};
 const response=await f.call('student','/api/requests/'+report.id+'/files','POST',upload());assert.equal(response.status,201);const id=(await response.json()).id;
 assert.equal((await f.call('student','/api/files/'+id)).status,200);assert.equal((await f.call('other','/api/files/'+id)).status,404);
 assert.equal((await f.call('other','/api/requests/'+report.id+'/files','POST',upload())).status,404);
 const fake=new FormData();fake.set('file',new File(['<script>synthetic</script>'],'fake.pdf',{type:'application/pdf'}));
 assert.equal((await f.call('student','/api/requests/'+report.id+'/files','POST',fake)).status,400);
 assert.equal((await f.call('student','/api/requests/'+report.id+'/files','POST',upload())).status,201);
 assert.equal((await f.call('student','/api/requests/'+report.id+'/files','POST',upload())).status,201);
 assert.equal((await f.call('student','/api/requests/'+report.id+'/files','POST',upload())).status,400);assert.equal(f.objects.size,3);f.raw.close();
});

test('CSRF checks block cross-origin mutations and keep sensitive provider errors private',async()=>{
 const f=fixture();await f.approve('student');
 const payload={service:'library',subject:'Synthetic valid subject',description:'Synthetic valid demonstration description.',client_ref:'csrf-synthetic-key'};
 assert.equal((await f.call('student','/api/requests','POST',payload,{'Origin':'https://unrelated.example'})).status,403);
 assert.equal((await f.call('student','/api/requests','POST',payload,{'X-Requested-With':'wrong'})).status,403);
 const response=await worker.fetch(new Request(origin+'/api/requests',{headers:{'oai-authenticated-user-id':'student-id','oai-authenticated-user-email':'student@example.test'}}),{...f.env,DB:{prepare(){throw new Error('ProviderSecretNeverPrint');}}});
 assert.equal(response.status,503);assert.doesNotMatch(await response.text(),/ProviderSecretNeverPrint/);f.raw.close();
});

test('announcements require staff permission and dashboard counts reflect saved data',async()=>{
 const f=fixture();await f.create();
 assert.equal((await f.call('student','/api/notices','POST',{title:'Synthetic notice',body:'Synthetic project announcement only.'})).status,403);
 assert.equal((await f.call('owner','/api/notices','POST',{title:'Synthetic notice',body:'Synthetic project announcement only.'})).status,201);
 assert.equal((await (await f.call('student','/api/notices')).json()).length,1);
 const summary=await (await f.call('student','/api/summary')).json();assert.equal(summary.statuses[0].count,1);assert.equal(summary.services[0].service,'library');f.raw.close();
});

test('source has no external backend dependency and generated HTML/JS parses',async()=>{
 const source=readFileSync(new URL('../backend/worker/native.js',import.meta.url),'utf8');
 assert.doesNotMatch(source,/supabase|onrender\.com|PORTAL_BACKEND_ORIGIN/);
 const page=readFileSync(new URL('../frontend/src/index.html',import.meta.url),'utf8').replace('__SERVICES__','[]');
 const script=page.match(/<script>([\s\S]*?)<\/script>/)[1];assert.doesNotThrow(()=>new Function(script));
 assert.match(page,/IIM LUCKNOW STUDENT AFFAIRS PORTAL/);assert.match(page,/max-width:650px/);
 assert.doesNotMatch(page,/AI-generated|AI powered|Campus Connect|Nexus/);
});

test('profile updates persist but cannot change email, role or approval',async()=>{
 const f=fixture();await f.approve('student');let user=(await (await f.call('student','/api/session')).json()).user;
 assert.equal((await f.call('student','/api/profile','PATCH',{name:'Synthetic Profile',programme:'Demo programme',hostel:'Demo hostel',version:user.version,role:'owner'})).status,400);
 assert.equal((await f.call('student','/api/profile','PATCH',{name:'Synthetic Profile',programme:'Demo programme',hostel:'Demo hostel',version:user.version})).status,200);
 const changed=(await (await f.call('student','/api/session')).json()).user;
 assert.equal(changed.name,'Synthetic Profile');assert.equal(changed.programme,'Demo programme');assert.equal(changed.role,'student');assert.equal(changed.email,'student@example.test');
 assert.equal((await f.call('student','/api/profile','PATCH',{name:'Old version',programme:'',hostel:'',version:user.version})).status,409);f.raw.close();
});

test('scoped officers cannot read or mutate unrelated services or assign an ineligible officer',async()=>{
 const f=fixture(),report=await f.create();await f.approve('officer','staff');
 let m=f.raw.prepare('SELECT * FROM portal_members WHERE id=?').get('officer-id');
 assert.equal((await f.call('owner','/api/members/officer-id','PATCH',{approved:true,role:'staff',version:m.version,service_scope:['hostel']})).status,200);
 assert.equal((await f.call('officer','/api/requests/'+report.id)).status,404);
 assert.equal((await (await f.call('officer','/api/requests')).json()).total,0);
 assert.deepEqual((await (await f.call('officer','/api/summary')).json()).statuses,[]);
 assert.equal((await f.call('owner','/api/requests/'+report.id,'PATCH',{version:0,assignee:'officer-id'})).status,400);
 m=f.raw.prepare('SELECT * FROM portal_members WHERE id=?').get('officer-id');
 assert.equal((await f.call('owner','/api/members/officer-id','PATCH',{approved:true,role:'staff',version:m.version,service_scope:['library']})).status,200);
 assert.equal((await f.call('officer','/api/requests/'+report.id)).status,200);f.raw.close();
});

test('paused service blocks new reports while preserving old records and visible service configuration',async()=>{
 const f=fixture(),report=await f.create();
 assert.equal((await f.call('student','/api/service-config/library','PATCH',{enabled:false,guidance:'Synthetic pause.',version:0})).status,403);
 assert.equal((await f.call('owner','/api/service-config/library','PATCH',{enabled:false,guidance:'Synthetic maintenance window.',version:0})).status,200);
 const config=await (await f.call('owner','/api/service-config')).json();assert.equal(config.library.enabled,0);
 assert.equal((await f.call('student','/api/requests','POST',{service:'library',subject:'Another synthetic report',description:'This synthetic report should be blocked.',client_ref:'paused-service-test'})).status,403);
 assert.equal((await f.call('student','/api/requests/'+report.id)).status,200);
 assert.equal((await f.call('owner','/api/service-config/library','PATCH',{enabled:true,guidance:'',version:0})).status,409);f.raw.close();
});

test('notifications use request versions so rapid officer replies remain unread until viewed',async()=>{
 const f=fixture(),report=await f.create();
 let notes=await (await f.call('student','/api/notifications')).json();assert.equal(notes.length,1);
 assert.equal((await f.call('student','/api/requests/'+report.id+'/read','POST',{version:report.version})).status,200);
 assert.equal((await (await f.call('student','/api/notifications')).json()).length,0);
 assert.equal((await f.call('owner','/api/requests/'+report.id+'/messages','POST',{message:'Synthetic rapid response.'})).status,201);
 notes=await (await f.call('student','/api/notifications')).json();assert.equal(notes.length,1);
 assert.equal((await f.call('student','/api/requests/'+report.id+'/read','POST',{version:report.version})).status,409);
 await f.approve('other');assert.equal((await (await f.call('other','/api/notifications')).json()).length,0);f.raw.close();
});

test('administrative changes are audited and records export is owner-only and restores into a fresh schema',async()=>{
 const f=fixture(),report=await f.create();
 assert.equal((await f.call('student','/api/audit')).status,403);assert.equal((await f.call('student','/api/backup')).status,403);
 const audit=await (await f.call('owner','/api/audit')).json();assert.ok(audit.some(x=>x.action.includes('approved')));
 const response=await f.call('owner','/api/backup');assert.equal(response.status,200);const data=await response.json();
 assert.equal(data.attachments_included,false);assert.equal(data.tables.portal_requests.length,1);
 const restored=fixture();restored.raw.exec('PRAGMA foreign_keys=OFF');
 for(const [table,records]of Object.entries(data.tables))for(const row of records){const keys=Object.keys(row);restored.raw.prepare('INSERT INTO '+table+' ('+keys.join(',')+') VALUES ('+keys.map(()=>'?').join(',')+')').run(...Object.values(row));}
 restored.raw.exec('PRAGMA foreign_keys=ON');assert.equal(restored.raw.prepare('SELECT id FROM portal_requests').get().id,report.id);
 assert.equal(restored.raw.prepare('PRAGMA foreign_key_check').all().length,0);f.raw.close();restored.raw.close();
});

test('combined frontend scripts parse, expose all new routes, and preserve hosted sign-in',async()=>{
 const page=readFileSync(new URL('../frontend/src/index.html',import.meta.url),'utf8').replace('__SERVICES__','[]');
 const core=page.match(/<script>([\s\S]*?)<\/script>/)[1],extra=readFileSync(new URL('../frontend/src/extensions.js',import.meta.url),'utf8');
 assert.doesNotThrow(()=>new Function(core+'\n'+extra));
 for(const route of ['/profile','/notifications','/help','/insights','/staff/services','/staff/audit'])assert.ok(extra.includes(route));
 assert.match(page,/signin-with-chatgpt/);assert.match(page,/Continue with Google/);assert.doesNotMatch(extra,/client_secret|GOOGLE_CLIENT_SECRET/);
});

test('sensitive mutations have a bounded per-identity abuse limit',async()=>{
 const f=fixture();await f.approve('limited');let limited=false;
 for(let i=0;i<62;i++){const response=await f.call('limited','/api/unknown-action','POST',{});assert.ok([404,429].includes(response.status));if(response.status===429){limited=true;break;}}
 assert.equal(limited,true);f.raw.close();
});

test('public service discovery exposes configuration and new enquiry categories but no accounts',async()=>{
 const f=fixture(),r=await f.call(null,'/api/services');assert.equal(r.status,200);const data=await r.json();for(const id of ['it','banking','map','lost-found'])assert.ok(data.services.some(s=>s[0]===id));assert.equal(data.user,undefined);f.raw.close();
});

test('assistant returns cited guide answers without external credentials and validates consent and size',async()=>{
 const f=fixture();assert.equal((await f.call(null,'/api/assistant','POST',{question:'hostel',language:'en-IN',use_ai:false})).status,401);
 const r=await f.call('student','/api/assistant','POST',{question:'How do I report a hostel problem?',language:'en-IN',use_ai:false});assert.equal(r.status,200);const data=await r.json();assert.equal(data.mode,'guide');assert.ok(data.sources.some(s=>s.id==='GUIDE-HOSTEL'));
 assert.equal((await f.call('student','/api/assistant','POST',{question:'hostel',language:'en-IN',use_ai:true,external_consent:false})).status,400);
 assert.equal((await f.call('student','/api/assistant','POST',{question:'x'.repeat(501),language:'en-IN',use_ai:false})).status,400);f.raw.close();
});

test('assistant request-status tool respects the same record isolation as normal request APIs',async()=>{
 const f=fixture(),r=await f.create();const body={question:'What is the status of '+r.id+'?',language:'en-IN',use_ai:true,external_consent:true};
 const answer=await (await f.call('student','/api/assistant','POST',body)).json();assert.equal(answer.mode,'request_tool');assert.ok(answer.answer.includes('Submitted'));assert.equal((await f.call('other','/api/assistant','POST',body)).status,404);f.raw.close();
});

test('private staff notes are persistent and hidden from students and unrelated officers',async()=>{
 const f=fixture(),r=await f.create();await f.approve('officer','staff');assert.equal((await f.call('officer','/api/requests/'+r.id+'/notes','POST',{note:'Synthetic internal coordination only.'})).status,201);
 const ownerView=await (await f.call('owner','/api/requests/'+r.id)).json();assert.equal(ownerView.staff_notes.length,1);const studentView=await (await f.call('student','/api/requests/'+r.id)).json();assert.equal('staff_notes' in studentView,false);assert.equal(studentView.messages.length,0);
 assert.equal((await f.call('student','/api/requests/'+r.id+'/notes','POST',{note:'Forbidden'})).status,403);const m=f.raw.prepare('SELECT * FROM portal_members WHERE id=?').get('officer-id');await f.call('owner','/api/members/officer-id','PATCH',{role:'staff',approved:true,service_scope:['hostel'],version:m.version});assert.equal((await f.call('officer','/api/requests/'+r.id)).status,404);f.raw.close();
});

test('student can confirm a resolved request and then reopen it with a saved timeline',async()=>{
 const f=fixture(),r=await f.create();await f.call('owner','/api/requests/'+r.id,'PATCH',{assignee:'owner-id',version:0});await f.call('owner','/api/requests/'+r.id,'PATCH',{status:'Resolved',version:1});
 assert.equal((await f.call('student','/api/requests/'+r.id,'PATCH',{status:'Closed',version:2})).status,200);assert.equal((await f.call('student','/api/requests/'+r.id,'PATCH',{status:'Reopened',version:3})).status,200);const detail=await (await f.call('student','/api/requests/'+r.id)).json();assert.equal(detail.record.status,'Reopened');assert.ok(detail.updates.some(x=>x.body==='Status changed to Closed'));f.raw.close();
});

test('prototype programme eligibility is enforced on submission and old config clients preserve settings',async()=>{
 const f=fixture();await f.call('owner','/api/session');let r=await f.call('owner','/api/service-config/library','PATCH',{enabled:true,guidance:'Synthetic programme intake rule.',owner_label:'Prototype Library Desk',eligible_programmes:['PGP'],version:0});assert.equal(r.status,200);
 const submit={service:'library',subject:'Synthetic eligibility enquiry',description:'This is a synthetic demonstration request.',client_ref:crypto.randomUUID()};assert.equal((await f.call('student','/api/requests','POST',submit)).status,403);
 const s=await (await f.call('student','/api/session')).json();assert.equal((await f.call('student','/api/profile','PATCH',{name:'Synthetic Student',programme:'PGP',hostel:'',version:s.user.version})).status,200);assert.equal((await f.call('student','/api/requests','POST',submit)).status,201);
 assert.equal((await f.call('owner','/api/service-config/library','PATCH',{enabled:true,guidance:'Updated synthetic guidance.',version:1})).status,200);const config=await (await f.call(null,'/api/services')).json();assert.equal(config.configuration.library.owner_label,'Prototype Library Desk');assert.equal(config.configuration.library.eligible_programmes,'["PGP"]');f.raw.close();
});

test('feedback saves once per client reference and only the owner can review observations',async()=>{
 const f=fixture(),body={task:'find_service',outcome:'completed',rating:4,notes:'Synthetic test observation.',client_ref:crypto.randomUUID(),consent:true};assert.equal((await f.call('student','/api/feedback','POST',body)).status,201);assert.equal((await f.call('student','/api/feedback','POST',body)).status,201);assert.equal(f.raw.prepare('SELECT count(*) n FROM portal_feedback').get().n,1);
 assert.equal((await f.call('other','/api/feedback')).status,403);assert.equal((await f.call('owner','/api/feedback')).status,200);assert.equal((await f.call('student','/api/feedback','POST',{...body,consent:false})).status,400);f.raw.close();
});

test('unconfigured speech fails honestly and configured speech rejects missing consent and invalid audio before a provider call',async()=>{
 const f=fixture();assert.equal((await f.call('student','/api/voice/tts','POST',{text:'Synthetic guide',language:'en-IN',consent:true})).status,503);f.env.SARVAM_API_KEY='synthetic-provider-key';f.env.SARVAM_ENABLED='true';
 assert.equal((await f.call('student','/api/voice/tts','POST',{text:'Synthetic guide',language:'en-IN',consent:false})).status,400);
 const form=new FormData();form.set('audio',new Blob(['Not a valid audio recording'],{type:'audio/webm'}),'demo.webm');form.set('language','en-IN');form.set('consent','yes');assert.equal((await f.call('student','/api/voice/stt','POST',form)).status,400);f.raw.close();
});

test('public events are persistent synthetic publications and require scoped officer authorization',async()=>{
 const f=fixture();assert.equal((await f.call(null,'/api/events')).status,200);const start=new Date(Date.now()+86400000).toISOString(),end=new Date(Date.now()+90000000).toISOString(),body={service:'sports',title:'Synthetic sports demonstration',description:'Fictional project event used to test the calendar.',start_at:start,end_at:end,location:'Synthetic ground',synthetic_public:true};
 assert.equal((await f.call('student','/api/events','POST',body)).status,403);await f.approve('officer','staff');let m=f.raw.prepare('SELECT * FROM portal_members WHERE id=?').get('officer-id');await f.call('owner','/api/members/officer-id','PATCH',{role:'staff',approved:true,service_scope:['library'],version:m.version});assert.equal((await f.call('officer','/api/events','POST',body)).status,403);
 assert.equal((await f.call('owner','/api/events','POST',{...body,synthetic_public:false})).status,403);assert.equal((await f.call('owner','/api/events','POST',body)).status,201);const items=await (await f.call(null,'/api/events')).json();assert.equal(items.length,1);assert.equal(items[0].title,body.title);assert.equal('author' in items[0],false);f.raw.close();
});

test('appointments require opted-in services, persist independently and reject overlapping officer slots',async()=>{
 const f=fixture(),start=new Date(Date.now()+2*86400000).toISOString(),body={service:'library',purpose:'Synthetic project appointment purpose.',start_at:start,client_ref:crypto.randomUUID()};
 assert.equal((await f.call('student','/api/appointments','POST',body)).status,403);assert.equal((await f.call('owner','/api/service-config/library','PATCH',{enabled:true,guidance:'Synthetic appointment pilot.',appointments_enabled:true,version:0})).status,200);
 const first=await (await f.call('student','/api/appointments','POST',body)).json(),second=await (await f.call('other','/api/appointments','POST',{...body,client_ref:crypto.randomUUID()})).json();assert.ok(first.id.startsWith('APT-'));assert.equal((await (await f.call('student','/api/appointments')).json()).length,1);assert.equal((await f.call('other','/api/appointments/'+first.id,'PATCH',{status:'Cancelled',version:0})).status,404);
 assert.equal((await f.call('student','/api/appointments/'+first.id,'PATCH',{status:'Confirmed',officer:'owner-id',version:0})).status,403);assert.equal((await f.call('owner','/api/appointments/'+first.id,'PATCH',{status:'Confirmed',officer:'owner-id',reply:'Synthetic confirmation.',version:0})).status,200);
 assert.equal((await f.call('owner','/api/appointments/'+second.id,'PATCH',{status:'Confirmed',officer:'owner-id',reply:'Synthetic overlap.',version:0})).status,409);assert.equal((await f.call('student','/api/appointments/'+first.id,'PATCH',{status:'Cancelled',version:1})).status,200);assert.equal((await f.call('owner','/api/appointments/'+second.id,'PATCH',{status:'Confirmed',officer:'owner-id',reply:'Synthetic reschedule acceptance.',version:0})).status,200);
 assert.equal(f.raw.prepare("SELECT count(*) n FROM portal_appointments WHERE status='Confirmed'").get().n,1);f.raw.close();
});

test('notice expiry and per-user read status persist without crossing officer publication scope',async()=>{
 const f=fixture();await f.approve('officer','staff');let m=f.raw.prepare('SELECT * FROM portal_members WHERE id=?').get('officer-id');await f.call('owner','/api/members/officer-id','PATCH',{role:'staff',approved:true,service_scope:['library'],version:m.version});
 const body={title:'Synthetic library notice',body:'Synthetic project notice for the library service.',service:'library',expires:new Date(Date.now()+86400000).toISOString()};assert.equal((await f.call('officer','/api/notices','POST',{...body,service:'sports'})).status,403);assert.equal((await f.call('officer','/api/notices','POST',body)).status,201);
 let notes=await (await f.call('student','/api/notices')).json();assert.equal(notes[0].is_read,0);const id=notes[0].id;assert.equal((await f.call('student','/api/notices/'+id+'/read','POST',{})).status,200);assert.equal((await (await f.call('student','/api/notices')).json())[0].is_read,1);assert.equal((await (await f.call('other','/api/notices')).json())[0].is_read,0);
 f.raw.prepare('UPDATE portal_notices SET expires=? WHERE id=?').run('2000-01-01T00:00:00.000Z',id);assert.equal((await (await f.call('student','/api/notices')).json()).length,0);assert.equal((await f.call('student','/api/notices/'+id+'/read','POST',{})).status,404);f.raw.close();
});

test('contextual requests reject mismatches, preserve routing on retries and reach only the matching scoped desk', async () => {
 const accounts = Object.fromEntries(Object.entries(identities).map(([role, [id, email]]) => [role, ['flow-' + id, email]]));
 const f=fixture(accounts);
 try {
  const payload={service:'library',subject:'Demo library enquiry',description:'Synthetic enquiry for the campus library.',client_ref:crypto.randomUUID()};
  for (const query of ['?service=hostel','?service=library&service=hostel','?service=library&topic=academics']) {
   assert.equal((await f.call('student','/api/requests'+query,'POST',payload)).status,400);
  }
  assert.equal(f.raw.prepare('SELECT COUNT(*) n FROM portal_requests').get().n,0);
  const saved=await f.call('student','/api/requests?service=library','POST',payload);
  assert.equal(saved.status,201);
  const record=await saved.json();
  assert.equal(record.service,'library');
  assert.equal((await f.call('student','/api/requests?service=hostel','POST',{...payload,service:'hostel'})).status,409);
  for (const [who, service] of [['officer','library'],['limited','hostel']]) {
   await f.approve(who,'staff');
   const member=await (await f.call(who,'/api/session')).json();
   const access=await f.call('owner','/api/members/'+member.user.id,'PATCH',{version:member.user.version,role:'staff',approved:true,service_scope:[service]});
   assert.equal(access.status,200);
   const queue=await (await f.call(who,'/api/requests')).json();
   assert.equal(queue.items.some(item=>item.id===record.id),service==='library');
  }
  for (const [service] of SERVICES) {
   const saved = await f.call('student', '/api/requests?service=' + service, 'POST', {
    ...payload, service, client_ref: crypto.randomUUID()
   });
   assert.equal(saved.status, 201, service);
   const record = await saved.json();
   const detail = await (await f.call('student', '/api/requests/' + record.id)).json();
   assert.equal(detail.record.service, service);
   assert.equal(detail.record.owner, accounts.student[0]);
  }
  for (const [topic,service,title] of [['academics','documents','Academic Resources'],['events','clubs','Campus & Sports Events'],['appointments','support','Office Appointments']]) {
   const response=await f.call('student','/api/requests?service='+service+'&topic='+topic,'POST',{...payload,service,client_ref:crypto.randomUUID()});
   assert.equal(response.status,201);
   const request=await response.json();
   const history=await (await f.call('student','/api/requests/'+request.id)).json();
   assert.equal(history.record.service,service);
   assert.equal(history.updates[0].body,'Request submitted from '+title);
  }
 } finally {f.raw.close();}
});

test('staff queue combines filters and computes counts within approved service scopes', async () => {
 const accounts=Object.fromEntries(Object.entries(identities).map(([role,[id,email]])=>[role,['queue-'+id,email]]));
 const f=fixture(accounts);
 try {
  await f.approve('officer','staff');
  const member=(await (await f.call('officer','/api/session')).json()).user;
  const permissions=await f.call('owner','/api/members/'+member.id,'PATCH',{role:'staff',approved:true,version:member.version,service_scope:['library']});
  assert.equal(permissions.status,200);
  async function request(service,subject){
   const res=await f.call('student','/api/requests','POST',{service,subject,description:'Fictional test enquiry for filtering and scope.',client_ref:crypto.randomUUID()});
   assert.equal(res.status,201);return res.json();
  }
  const first=await request('library','Synthetic overdue study enquiry');
  const assigned=await request('library','Synthetic assigned study enquiry');
  const outside=await request('dining','Synthetic private dining enquiry');
  assert.equal((await f.call('officer','/api/requests/'+assigned.id,'PATCH',{version:0,assignee:member.id})).status,200);
  f.raw.prepare('UPDATE portal_requests SET updated=? WHERE id=?').run('2020-01-01T00:00:00.000Z',first.id);
  const filtered=await (await f.call('officer','/api/requests?queue=1&service=library&status=open&assignment=unassigned&sort=oldest&q=study')).json();
  assert.deepEqual(filtered.queue,{active:2,unassigned:1,mine:1,waiting:0,replied:0});
  assert.equal(filtered.total,1);
  assert.deepEqual(filtered.items.map(r=>r.id),[first.id]);
  const all=await (await f.call('officer','/api/requests?sort=oldest')).json();
  assert.deepEqual(all.items.map(r=>r.id),[first.id,assigned.id]);
  const own=await (await f.call('officer','/api/requests?assignment=mine')).json();
  assert.deepEqual(own.items.map(r=>r.id),[assigned.id]);
  assert.equal((await (await f.call('officer','/api/requests?service=dining')).json()).total,0);
  assert.equal((await f.call('officer','/api/requests/'+outside.id)).status,404);
  assert.equal((await f.call('student','/api/requests?queue=1')).status,403);
  assert.equal((await f.call('officer','/api/requests?sort=unexpected')).status,400);
 } finally {f.raw.close();}
});

test('staff follow-up saves the message, timeline, status and notification together', async () => {
 const accounts=Object.fromEntries(Object.entries(identities).map(([role,[id,email]])=>[role,['follow-'+id,email]]));
 const f=fixture(accounts);
 try {
  const report=await f.create();
  await f.approve('officer','staff');
  const endpoint='/api/requests/'+report.id;
  const payload={version:0,message:'Fictional example: please confirm your preferred study time.'};
  await f.call('student',endpoint+'/read','POST',{version:0});
  assert.equal((await f.call('student',endpoint+'/follow-up','POST',payload)).status,403);
  assert.equal((await f.call('other',endpoint+'/follow-up','POST',payload)).status,404);
  f.raw.exec("CREATE TRIGGER test_failed_audit BEFORE INSERT ON portal_audit WHEN NEW.action='Request follow-up sent' BEGIN SELECT RAISE(ABORT,'synthetic audit failure'); END");
  assert.equal((await f.call('officer',endpoint+'/follow-up','POST',payload)).status,503);
  let detail=await (await f.call('student',endpoint)).json();
  assert.equal(detail.record.status,'Submitted');
  assert.equal(detail.record.version,0);
  assert.equal(detail.messages.length,0);
  assert.equal(detail.updates.length,1);
  f.raw.exec('DROP TRIGGER test_failed_audit');
  assert.equal((await f.call('officer',endpoint+'/follow-up','POST',payload)).status,201);
  assert.equal((await f.call('officer',endpoint+'/follow-up','POST',payload)).status,409);
  detail=await (await f.call('student',endpoint)).json();
  assert.equal(detail.record.status,'Needs Information');
  assert.equal(detail.record.version,1);
  assert.deepEqual(detail.messages.map(m=>m.body),[payload.message]);
  assert.deepEqual(detail.updates.map(u=>u.body),['Request submitted','Status changed to Needs Information']);
  assert.equal((await (await f.call('student','/api/notifications')).json()).some(n=>n.id===report.id),true);
  const pending=await (await f.call('student','/api/requests?status=needs-my-reply')).json();
  assert.deepEqual(pending.items.map(r=>r.id),[report.id]);
  assert.equal((await f.call('student',endpoint+'/messages','POST',{message:'Fictional reply: afternoon.'})).status,201);
  assert.equal((await f.call('student','/api/requests?status=student-replied')).status,403);
  const queue=await (await f.call('officer','/api/requests?queue=1&status=student-replied')).json();
  assert.equal(queue.queue.waiting,1);
  assert.equal(queue.queue.replied,1);
  assert.equal(queue.items[0].id,report.id);
  assert.equal(queue.items[0].student_replied,1);
  const answered=await (await f.call('student','/api/requests?status=needs-my-reply')).json();
  assert.equal(answered.total,0);
  const afterReply=await (await f.call('student',endpoint)).json();
  assert.equal(afterReply.student_replied,true);
  assert.equal((await f.call('officer',endpoint+'/follow-up','POST',{version:afterReply.record.version,message:'Fictional second question.'})).status,201);
  const again=await (await f.call('officer','/api/requests?queue=1&status=student-replied')).json();
  assert.equal(again.queue.replied,0);
  assert.equal(again.total,0);
 } finally {f.raw.close();}
});

test('owner transfers a case with its existing ID, conversation and files while applying the destination scope', async () => {
 const accounts=Object.fromEntries(Object.entries(identities).map(([role,[id,email]])=>[role,['handover-'+id,email]]));
 const f=fixture(accounts);
 try {
  const report=await f.create();
  const endpoint='/api/requests/'+report.id;
  for(const [who,service] of [['officer','library'],['limited','dining']]){
   await f.approve(who,'staff');
   const member=(await (await f.call(who,'/api/session')).json()).user;
   assert.equal((await f.call('owner','/api/members/'+member.id,'PATCH',{role:'staff',approved:true,version:member.version,service_scope:[service]})).status,200);
  }
  assert.equal((await f.call('officer',endpoint,'PATCH',{version:0,assignee:accounts.officer[0]})).status,200);
  assert.equal((await f.call('officer',endpoint+'/messages','POST',{message:'Fictional message saved before transfer.'})).status,201);
  const form=new FormData();
  form.set('file',new File([new Uint8Array([137,80,78,71,13,10,26,10])],'synthetic-transfer.png',{type:'image/png'}));
  const upload=await f.call('student',endpoint+'/files','POST',form);
  assert.equal(upload.status,201);
  const {id:fileId}=await upload.json();
  assert.equal((await f.call('officer','/api/files/'+fileId)).status,200);
  assert.equal((await f.call('limited',endpoint)).status,404);
  const department={service:'dining',reason:'Fictional case belongs with the Dining desk.',version:2};
  assert.equal((await f.call('student',endpoint+'/transfer','POST',department)).status,403);
  assert.equal((await f.call('officer',endpoint+'/transfer','POST',department)).status,403);
  assert.equal((await f.call('owner',endpoint+'/transfer','POST',{...department,version:1})).status,409);
  assert.equal((await f.call('owner',endpoint+'/transfer','POST',{...department,service:'library'})).status,400);
  assert.equal((await f.call('owner','/api/service-config/dining','PATCH',{enabled:false,guidance:'Fictional pause',version:0})).status,200);
  assert.equal((await f.call('owner',endpoint+'/transfer','POST',department)).status,409);
  assert.equal((await f.call('owner','/api/service-config/dining','PATCH',{enabled:true,guidance:'',version:1})).status,200);
  assert.equal((await f.call('owner',endpoint+'/transfer','POST',department)).status,201);
  assert.equal((await f.call('officer',endpoint)).status,404);
  assert.equal((await f.call('officer','/api/files/'+fileId)).status,404);
  assert.equal((await f.call('officer',endpoint+'/messages','POST',{message:'Fictional attempted old-desk reply.'})).status,404);
  assert.equal((await f.call('limited','/api/files/'+fileId)).status,200);
  const reassigned=await (await f.call('limited','/api/requests?assignment=unassigned&service=dining')).json();
  assert.deepEqual(reassigned.items.map(r=>r.id),[report.id]);
  const tracking=await (await f.call('student',endpoint)).json();
  assert.equal(tracking.record.id,report.id);
  assert.equal(tracking.record.owner,report.owner);
  assert.equal(tracking.record.assignee,null);
  assert.equal(tracking.record.status,'Submitted');
  assert.equal(tracking.record.service,'dining');
  assert.equal(tracking.messages[0].body,'Fictional message saved before transfer.');
  assert.equal(tracking.files[0].id,fileId);
  assert.match(tracking.updates.at(-1).body,/Transferred from Library to Mess \/ Dining/);
  assert.equal((await (await f.call('student','/api/notifications')).json()).some(r=>r.id===report.id),true);
 } finally {f.raw.close();}
});

test('a receipt is private to the submitting account and contains only tracking details', async () => {
 const accounts=Object.fromEntries(Object.entries(identities).map(([role,[id,email]])=>[role,['receipt-'+id,email]]));
 const f=fixture(accounts);
 try {
  const record=await f.create();
  await f.approve('officer','staff');
  const path='/api/requests/'+record.id+'/receipt';
  const allowed=await f.call('student',path);
  assert.equal(allowed.status,200);
  assert.match(allowed.headers.get('content-disposition'),new RegExp(record.id+'-receipt[.]txt$'));
  assert.match(allowed.headers.get('content-type'),/^text\/plain/);
  assert.equal(allowed.headers.get('cache-control'),'no-store');
  const content=await allowed.text();
  assert.ok(content.includes(record.id));
  assert.ok(content.includes(origin+'/student/requests/'+record.id+'/'));
  assert.match(content,/Department: Library/);
  assert.match(content,/Status: Submitted/);
  assert.match(content,/Submitted: .* IST/);
  assert.match(content,/Student-led academic prototype/);
  assert.doesNotMatch(content,/Synthetic library support|Synthetic report|Synthetic study area|@example/);
  assert.equal((await f.call(null,path)).status,401);
  assert.equal((await f.call('other',path)).status,404);
  assert.equal((await f.call('officer',path)).status,404);
  assert.equal((await f.call('owner',path)).status,404);
  assert.equal((await f.call('student','/api/requests/'+record.id)).status,200);
 } finally {f.raw.close();}
});
