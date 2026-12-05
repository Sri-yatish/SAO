// Native GPT Sites backend. Hosted identity is provided by Sites dispatch.
import {assistantStatus,answerAssistant} from './assistant.js';
import {validVoiceFile,voiceBudget,sarvamOperation} from './voice.js';
export const SERVICES = [
 ['library','Library','Resources, study spaces and library support.','academics-concept.svg'],
 ['hostel','Hostel / Accommodation','Residence information and maintenance concerns.','hostel-concept.svg'],
 ['dining','Mess / Dining','Dining support and feedback.','dining-concept.svg'],
 ['transport','Transport','Travel enquiries and transport support.','transport-concept.svg'],
 ['healthcare','Healthcare','Health centre enquiries and wellbeing support.','healthcare-concept.svg'],
 ['facilities','Campus Facilities','Facilities, utilities and maintenance support.','facilities-concept.svg'],
 ['documents','Documents / Certificates','Document and certificate enquiries.','academics-concept.svg'],
 ['support','Student Support','Guidance, grievances and general assistance.','student-services-concept-640.webp'],
 ['clubs','Clubs / Activities','Activities, committees and student initiatives.','clubs-concept.svg'],
 ['sports','Sports','Sports facilities and recreation support.','sports-concept-640.webp'],
 ['placements','Placements','Career guidance and placement enquiries.','placements-concept-640.webp'],
 ['it','IT Support / Computer Centre','Account, connectivity and computer-support enquiries.','facilities-concept.svg'],
 ['banking','Banking & Postal Services','Guidance enquiries; bank and postal transactions are not integrated.','facilities-concept.svg'],
 ['map','Campus Map & Directions','Ask for directions; no verified interactive campus map is connected.','campus-building-concept.webp'],
 ['lost-found','Lost & Found','Privately report a synthetic lost or found item to authorized officers.','student-services-concept-640.webp'],
];
const TRANSITIONS={Submitted:['Assigned','Needs Information'],Assigned:['In Progress','Needs Information','Resolved'],
 'In Progress':['Needs Information','Resolved'],'Needs Information':['Assigned','In Progress'],Resolved:['Closed'],Closed:[],Reopened:['Assigned','In Progress','Needs Information','Resolved']};
class Problem extends Error {constructor(status,message){super(message);this.status=status;}}
const fail=(code,message)=>{throw new Problem(code,message);};
const now=()=>new Date().toISOString();
const uid=()=>crypto.randomUUID();
function nextRequestActivity(record){
 const previous=Date.parse(record.updated);
 return Number.isFinite(previous)?new Date(Math.max(Date.now(),previous+1)).toISOString():now();
}
const studentRepliedToFollowup = "r.status='Needs Information' AND EXISTS ("+
 "SELECT 1 FROM portal_messages m WHERE m.request_id=r.id AND m.author=r.owner AND m.created>COALESCE("+
 "(SELECT MAX(u.created) FROM portal_updates u WHERE u.request_id=r.id AND u.body IN ('Status changed to Needs Information','Officer follow-up sent')),r.created))";
const changedRows = result => result?.meta?.changes ?? result?.changes ?? 0;
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const sql=(db,query,...args)=>db.prepare(query).bind(...args);
const rows=async stmt=>(await stmt.all()).results;
const text=(body,name,min,max)=>{const value=body[name];if(typeof value!=='string'||value.trim().length<min||value.length>max)fail(400,'Please check the '+name.replaceAll('_',' ')+' field.');return value.trim();};
const staff=user=>user.role==='owner'||user.role==='staff';
const requireStaff=user=>{if(!staff(user))fail(403,'This action requires an approved officer account.');};
const requireOwner=user=>{if(user.role!=='owner')fail(403,'Only the portal owner can manage access.');};
function isoDate(value){if(typeof value!=='string'||value.length>40||!/(Z|[+-]\d\d:\d\d)$/.test(value)||!Number.isFinite(Date.parse(value)))fail(400,'Choose a valid date and time with a timezone.');return new Date(value).toISOString();}
function scope(user){try{return JSON.parse(user.service_scope||'[]');}catch{return [];}}
const canService=(user,service)=>user.role==='owner'||user.role==='student'||!scope(user).length||scope(user).includes(service);
function restriction(user,alias='r'){
 if(!staff(user))return {clause:alias+'.owner=?',args:[user.id]};
 const values=scope(user);return user.role==='owner'||!values.length?{clause:'1=1',args:[]}:{clause:alias+'.service IN ('+values.map(()=>'?').join(',')+')',args:values};
}
const auditStmt=(db,user,action,target)=>sql(db,'INSERT INTO portal_audit (id,actor,action,target,created) VALUES (?,?,?,?,?)',uid(),user.id,action,target,now());
const requestBudget=new Map();
function mutationBudget(id){const at=Date.now(),cutoff=at-60000;let times=(requestBudget.get(id)||[]).filter(x=>x>cutoff);
 if(times.length>=60)fail(429,'Too many updates. Wait one minute and try again.');
 if(requestBudget.size>=1000&&!requestBudget.has(id)){for(const [key,values]of requestBudget)if(values.at(-1)<cutoff)requestBudget.delete(key);if(requestBudget.size>=1000)fail(429,'The portal is busy. Please retry shortly.');}
 times.push(at);requestBudget.set(id,times);
}
async function configuration(db){return Object.fromEntries((await rows(sql(db,'SELECT * FROM portal_service_config'))).map(x=>[x.id,x]));}
async function limitedBytes(request,maximum){
 const reader=request.body?.getReader();if(!reader)return new Uint8Array();
 const chunks=[];let size=0;
 while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;
  if(size>maximum){await reader.cancel();fail(413,'The submitted form or file is too large.');}chunks.push(value);}
 const result=new Uint8Array(size);let offset=0;for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}return result;
}
async function body(request){
 if(!(request.headers.get('content-type')||'').startsWith('application/json'))fail(400,'Send a JSON form.');
 if(Number(request.headers.get('content-length')||0)>65536)fail(413,'Form is too large.');
 const value=new TextDecoder().decode(await limitedBytes(request,65536));
 try {const parsed=JSON.parse(value);if(!parsed||Array.isArray(parsed)||typeof parsed!=='object')fail(400,'Invalid form.');return parsed;}
 catch{fail(400,'Invalid form.');}
}
async function member(request,env){
 const id=request.headers.get('oai-authenticated-user-id');
 const email=request.headers.get('oai-authenticated-user-email')||'';
 if(!id||!email)fail(401,'Sign in with ChatGPT to continue.');
 if(!env.DB)fail(503,'Portal storage is not available yet.');
 let user=await sql(env.DB,'SELECT * FROM portal_members WHERE id=?',id).first();
 if(!user){
  if(!env.PORTAL_OWNER_EMAIL)fail(503,'The portal owner has not been configured.');
  const owner=email.toLowerCase()===env.PORTAL_OWNER_EMAIL.toLowerCase();
  let name=request.headers.get('oai-authenticated-user-full-name')||email.split('@')[0];
  try{if(request.headers.get('oai-authenticated-user-full-name-encoding')==='percent-encoded-utf-8')name=decodeURIComponent(name);}catch{ name=email.split('@')[0]; }
  // Public self-service registration always creates a student, never an officer.
  await sql(env.DB,'INSERT OR IGNORE INTO portal_members (id,email,name,role,approved,version,created) VALUES (?,?,?,?,?,0,?)',id,email,name.slice(0,100),owner?'owner':'student',1,now()).run();
  user=await sql(env.DB,'SELECT * FROM portal_members WHERE id=?',id).first();
  await auditStmt(env.DB,user,'First portal sign-in',id).run();
 }
 // Upgrade only untouched pending students from the earlier approval-only demo.
 // An owner action increments version; its audit record also blocks re-enrolment.
 if(user.role==='student'&&!user.approved&&user.version===0){
  const enrolled=await sql(env.DB,"UPDATE portal_members SET approved=1,version=version+1 WHERE id=? AND role='student' AND approved=0 AND version=0 AND NOT EXISTS (SELECT 1 FROM portal_audit WHERE target=? AND action IN ('Account access revoked','Account approved or permissions updated')) RETURNING id",id,id).first();
  user=await sql(env.DB,'SELECT * FROM portal_members WHERE id=?',id).first();
  if(enrolled)await auditStmt(env.DB,user,'Demo student self-service enabled',id).run();
 }
 return user;
}
function requestReceipt(request, record) {
 const displayDate=new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'});
 const department=SERVICES.find(service=>service[0]===record.service)?.[1]||record.service;
 const trackingUrl=new URL('/student/requests/'+encodeURIComponent(record.id)+'/',request.url);
 const lines=[
  'IIM LUCKNOW STUDENT AFFAIRS PORTAL',
  'Request receipt | Student-led academic prototype',
  '',
  'Request ID: '+record.id,
  'Department: '+department,
  'Status: '+record.status,
  'Submitted: '+displayDate.format(new Date(record.created))+' IST',
  'Last updated: '+displayDate.format(new Date(record.updated))+' IST',
  '',
  'Track your request: '+trackingUrl.href,
 ];
 return new Response(lines.join('\r\n')+'\r\n',{
  headers:{
   'Content-Type':'text/plain; charset=utf-8',
   'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(record.id+'-receipt.txt'),
   'Cache-Control':'no-store',
   'X-Content-Type-Options':'nosniff',
  },
 });
}
async function visible(db,user,id){
 const record=await sql(db,'SELECT r.*,m.name AS student_name,a.name AS assignee_name FROM portal_requests r JOIN portal_members m ON m.id=r.owner LEFT JOIN portal_members a ON a.id=r.assignee WHERE r.id=?',id).first();
 if(!record||(!staff(user)&&record.owner!==user.id)||!canService(user,record.service))fail(404,'Request not found.');
 return record;
}
async function api(request,env){
 const url=new URL(request.url), path=url.pathname, method=request.method;
 if(method!=='GET'&&method!=='HEAD'){
  if(request.headers.get('origin')!==url.origin||request.headers.get('x-requested-with')!=='CampusConnect')fail(403,'Please reload the portal and submit the form again.');
 }
 if(path==='/api/services'&&method==='GET')return json({services:SERVICES,configuration:await configuration(env.DB)});
 if(path==='/api/events'&&method==='GET')return json(await rows(sql(env.DB,'SELECT id,service,title,description,start_at,end_at,location FROM portal_events WHERE end_at>=? ORDER BY start_at LIMIT 50',now())));
 const user=await member(request,env), db=env.DB;
 if(path==='/api/session'&&method==='GET')return json({user,services:SERVICES,configuration:await configuration(db),prototype:true});
 if(!user.approved)fail(403,'This account is restricted. Contact the portal owner for access.');
 if(method!=='GET'&&method!=='HEAD')mutationBudget(user.id);
 if(path==='/api/events'&&method==='POST'){
  requireStaff(user);const b=await body(request),service=text(b,'service',1,40);if(!SERVICES.some(s=>s[0]===service)||!canService(user,service)||b.synthetic_public!==true)fail(403,'Choose a service in your scope and confirm synthetic public information.');
  const start=isoDate(b.start_at),end=isoDate(b.end_at);if(end<=start||Date.parse(end)-Date.parse(start)>7*86400000)fail(400,'Choose an event interval of at most seven days.');const id=uid();
  await db.batch([sql(db,'INSERT INTO portal_events (id,author,service,title,description,start_at,end_at,location,created) VALUES (?,?,?,?,?,?,?,?,?)',id,user.id,service,text(b,'title',3,120),text(b,'description',10,2000),start,end,text(b,'location',2,160),now()),auditStmt(db,user,'Synthetic public event published',id)]);return json({id,saved:true},201);
 }
 if(path==='/api/appointments'&&method==='GET'){
  const filter=restriction(user,'a');return json(await rows(sql(db,'SELECT a.*,s.name AS student_name,o.name AS officer_name FROM portal_appointments a JOIN portal_members s ON s.id=a.student LEFT JOIN portal_members o ON o.id=a.officer WHERE '+filter.clause.replace('a.owner','a.student')+' ORDER BY a.start_at DESC LIMIT 100',...filter.args)));
 }
 if(path==='/api/appointments'&&method==='POST'){
  const b=await body(request),service=text(b,'service',1,40),config=await sql(db,'SELECT * FROM portal_service_config WHERE id=?',service).first();
  if(!config?.appointments_enabled||!config.enabled||!canService(user,service))fail(403,'This service is not accepting prototype appointment requests.');
  const eligible=JSON.parse(config.eligible_programmes||'[]');if(!staff(user)&&eligible.length&&!eligible.some(p=>p.toLowerCase()===user.programme.toLowerCase()))fail(403,'Your self-declared programme is outside the configured intake.');
  const start=isoDate(b.start_at);if(Date.parse(start)<=Date.now()||Date.parse(start)>Date.now()+366*86400000)fail(400,'Choose a future time within one year.');const end=new Date(Date.parse(start)+30*60000).toISOString(),reference=text(b,'client_ref',10,80),id='APT-'+uid().slice(0,8).toUpperCase();
  await sql(db,'INSERT OR IGNORE INTO portal_appointments (id,student,service,purpose,start_at,end_at,client_ref,created) VALUES (?,?,?,?,?,?,?,?)',id,user.id,service,text(b,'purpose',10,1000),start,end,reference,now()).run();return json(await sql(db,'SELECT * FROM portal_appointments WHERE student=? AND client_ref=?',user.id,reference).first(),201);
 }
 if(path.startsWith('/api/appointments/')&&method==='PATCH'){
  const id=path.slice(18),b=await body(request),a=await sql(db,'SELECT * FROM portal_appointments WHERE id=?',id).first();
  if(!a||!canService(user,a.service)||!staff(user)&&a.student!==user.id)fail(404,'Appointment not found.');
  if(!Number.isInteger(b.version))fail(400,'Refresh this appointment first.');if(['Cancelled','Declined'].includes(a.status))fail(400,'This appointment is no longer active.');
  if(!staff(user)&&b.status!=='Cancelled')fail(403,'Students can cancel their own appointment requests.');if(!['Confirmed','Declined','Cancelled'].includes(b.status))fail(400,'Choose a valid appointment action.');
  let officer=a.officer;if(b.status==='Confirmed'){const o=await sql(db,"SELECT * FROM portal_members WHERE id=? AND approved=1 AND role IN ('staff','owner')",b.officer).first();if(!o||!canService(o,a.service))fail(400,'Choose a permitted officer.');officer=o.id;}
  const reply=staff(user)?text({...b,reply:b.reply||''},'reply',0,1000):a.reply;
  const changed=await sql(db,"UPDATE portal_appointments SET status=?,officer=?,reply=?,version=version+1 WHERE id=? AND version=? AND (?<>'Confirmed' OR NOT EXISTS (SELECT 1 FROM portal_appointments x WHERE x.id<>? AND x.officer=? AND x.status='Confirmed' AND x.start_at<? AND x.end_at>?)) RETURNING id",b.status,officer,reply,id,b.version,b.status,id,officer,a.end_at,a.start_at).first();if(!changed)fail(409,'The record changed or this officer already has an overlapping confirmed slot.');await auditStmt(db,user,'Prototype appointment '+b.status.toLowerCase(),id).run();return json({saved:true});
 }
 if(path==='/api/assistant/status'&&method==='GET')return json(assistantStatus(env));
 if(path==='/api/assistant'&&method==='POST'){
  const b=await body(request),question=text(b,'question',2,500);
  const useAI=b.use_ai??b.use_gemini;
  if(!['en-IN','hi-IN'].includes(b.language)||typeof useAI!=='boolean')fail(400,'Choose a supported language and answer mode.');
  if(useAI&&b.external_consent!==true)fail(400,'Confirm external-provider consent first.');
  const reference=question.match(/\bSA-[A-Z0-9]{8}\b/i)?.[0]?.toUpperCase();
  if(reference){const r=await visible(db,user,reference);return json({mode:'request_tool',language:'en-IN',answer:r.id+' is '+r.status+'. Service: '+(SERVICES.find(s=>s[0]===r.service)?.[1]||r.service)+'. Open the request for your conversation and saved timeline.',sources:[{id:r.id,title:'Authorized request status',path:'/student/requests/'+r.id+'/'}],warning:'Read from your permitted portal records. No request data was sent to an AI provider.'});}
  return json(await answerAssistant(question,b.language,useAI,env,user.id));
 }
 if(path==='/api/voice/stt'&&method==='POST'){
  if(!assistantStatus(env).voice)fail(503,'LIVE PROVIDER NOT CONNECTED: Sarvam. Browser voice and typing remain available.');
  if(!(request.headers.get('content-type')||'').startsWith('multipart/form-data;'))fail(400,'Send a short audio recording.');
  const form=await new Response(await limitedBytes(request,2*1024*1024+8192),{headers:{'Content-Type':request.headers.get('content-type')}}).formData();
  const file=form.get('audio'),language=form.get('language');if(form.get('consent')!=='yes'||!['en-IN','hi-IN'].includes(language)||!file||typeof file==='string'||file.size<12||file.size>2*1024*1024)fail(400,'Confirm consent and choose a supported recording of at most 2 MB.');
  const bytes=new Uint8Array(await file.arrayBuffer());if(!validVoiceFile(bytes,file.type.split(';')[0]))fail(400,'The audio must be a valid WAV, WebM, Ogg or MP4 recording.');
  if(!await voiceBudget(env,user.id))fail(429,'Daily voice quota reached. Use browser voice or typing.');
  const providerForm=new FormData();providerForm.set('file',file);providerForm.set('model','saaras:v4');providerForm.set('mode','transcribe');providerForm.set('language_code',language);
  try{return json(await sarvamOperation(env,'stt',providerForm));}catch{fail(503,'Sarvam could not transcribe the recording. Use browser voice or typing.');}
 }
 if(path==='/api/voice/tts'&&method==='POST'){
  if(!assistantStatus(env).voice)fail(503,'LIVE PROVIDER NOT CONNECTED: Sarvam. Browser read-aloud remains available.');
  const b=await body(request);if(b.consent!==true||!['en-IN','hi-IN'].includes(b.language))fail(400,'Confirm voice-provider consent and language.');
  const speech=text(b,'text',2,1500);if(!await voiceBudget(env,user.id))fail(429,'Daily voice quota reached. Use browser read-aloud.');
  try{return new Response(await sarvamOperation(env,'tts',{text:speech,language:b.language}),{headers:{'Content-Type':'audio/wav','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}catch{fail(503,'Sarvam could not create speech. Use browser read-aloud.');}
 }
 if(path==='/api/feedback'&&method==='POST'){
  const b=await body(request),task=text(b,'task',2,30),outcome=text(b,'outcome',2,20);
  if(!['sign_in','find_service','submit_request','track_request','staff_response','general'].includes(task)||!['completed','assisted','blocked'].includes(outcome)||!Number.isInteger(b.rating)||b.rating<1||b.rating>5||b.consent!==true)fail(400,'Check the feedback fields and consent.');
  const notes=text(b,'notes',0,1000),reference=text(b,'client_ref',8,80),id=uid();
  await sql(db,'INSERT OR IGNORE INTO portal_feedback (id,user_id,task,outcome,rating,notes,client_ref,created) VALUES (?,?,?,?,?,?,?,?)',id,user.id,task,outcome,b.rating,notes,reference,now()).run();
  return json(await sql(db,'SELECT id,task,outcome,rating,notes,created FROM portal_feedback WHERE user_id=? AND client_ref=?',user.id,reference).first(),201);
 }
 if(path==='/api/feedback'&&method==='GET'){
  requireOwner(user);return json(await rows(sql(db,'SELECT id,task,outcome,rating,notes,created FROM portal_feedback ORDER BY created DESC LIMIT 100')));
 }
 if(path==='/api/profile'&&method==='PATCH'){
  const b=await body(request);if(Object.keys(b).some(key=>!['name','programme','hostel','version'].includes(key)))fail(400,'Profile changes cannot alter identity or permissions.');
  if(!Number.isInteger(b.version))fail(400,'Refresh your profile first.');
  const changed=await sql(db,'UPDATE portal_members SET name=?,programme=?,hostel=?,version=version+1 WHERE id=? AND version=? RETURNING id',text(b,'name',2,100),text(b,'programme',0,100),text(b,'hostel',0,100),user.id,b.version).first();
  if(!changed)fail(409,'Your profile or permissions changed. Refresh before saving.');
  await auditStmt(db,user,'Profile updated',user.id).run();return json({saved:true});
 }
 if(path==='/api/service-config'&&method==='GET'){requireOwner(user);return json(await configuration(db));}
 if(path.startsWith('/api/service-config/')&&method==='PATCH'){
  requireOwner(user);const id=path.slice(20),b=await body(request);
  if(!SERVICES.some(x=>x[0]===id)||typeof b.enabled!=='boolean'||!Number.isInteger(b.version))fail(400,'Check the service configuration.');
  const previous=await sql(db,'SELECT * FROM portal_service_config WHERE id=?',id).first();
  if((previous?.version||0)!==b.version)fail(409,'Service configuration changed. Refresh first.');
  const programmes=b.eligible_programmes===undefined?JSON.parse(previous?.eligible_programmes||'[]'):b.eligible_programmes;
  if(!Array.isArray(programmes)||programmes.length>12||programmes.some(x=>typeof x!=='string'||!x.trim()||x.length>80))fail(400,'Choose at most 12 programme labels, each at most 80 characters.');
  const ownerLabel=b.owner_label===undefined?(previous?.owner_label||''):text(b,'owner_label',0,120),appointments=b.appointments_enabled===undefined?previous?.appointments_enabled||0:b.appointments_enabled===true?1:b.appointments_enabled===false?0:fail(400,'Choose whether demo appointments are enabled.');
  const changed=await sql(db,'INSERT INTO portal_service_config (id,enabled,guidance,owner_label,eligible_programmes,appointments_enabled,version,updated) VALUES (?,?,?,?,?,?,1,?) ON CONFLICT(id) DO UPDATE SET enabled=excluded.enabled,guidance=excluded.guidance,owner_label=excluded.owner_label,eligible_programmes=excluded.eligible_programmes,appointments_enabled=excluded.appointments_enabled,version=portal_service_config.version+1,updated=excluded.updated WHERE portal_service_config.version=? RETURNING id',id,b.enabled?1:0,text(b,'guidance',0,600),ownerLabel,JSON.stringify([...new Set(programmes.map(x=>x.trim()))]),appointments,now(),b.version).first();
  if(!changed)fail(409,'Service configuration changed. Refresh first.');
  await auditStmt(db,user,'Service configuration updated',id).run();return json({saved:true});
 }
 if(path==='/api/audit'&&method==='GET'){requireOwner(user);return json(await rows(sql(db,'SELECT a.*,m.name AS actor_name FROM portal_audit a JOIN portal_members m ON m.id=a.actor ORDER BY a.created DESC LIMIT 100')));}
 if(path==='/api/backup'&&method==='GET'){
  requireOwner(user);const tables=['portal_members','portal_requests','portal_messages','portal_files','portal_updates','portal_notices','portal_reads','portal_service_config','portal_audit','portal_feedback','portal_assistant_usage','portal_staff_notes','portal_events','portal_appointments','portal_notice_reads'];
  const results=await db.batch(tables.map(table=>sql(db,'SELECT * FROM '+table+' LIMIT 10001')));
  if(results.some(x=>x.results.length>10000))fail(413,'This export is too large. Use administrator storage tools for a complete backup.');
  const response=json({format:'iiml-native-records-v1',created:now(),tables:Object.fromEntries(tables.map((name,i)=>[name,results[i].results])),attachments_included:false,attachment_note:'Download files separately from their protected request pages. This is not a complete database-and-files recovery package.'});
  response.headers.set('Content-Disposition','attachment; filename="portal-records-backup.json"');return response;
 }
 if(path==='/api/notifications'&&method==='GET'){
  const filter=restriction(user);return json(await rows(sql(db,"SELECT r.id,r.subject,r.status,r.updated FROM portal_requests r LEFT JOIN portal_reads v ON v.request_id=r.id AND v.user_id=? WHERE "+filter.clause+" AND r.version>coalesce(v.version,-1) ORDER BY r.updated DESC LIMIT 30",user.id,...filter.args)));
 }
 if(path==='/api/members'&&method==='GET'){
  requireOwner(user);return json(await rows(sql(db,'SELECT id,email,name,role,approved,version,created,service_scope FROM portal_members ORDER BY created DESC')));
 }
 if(path==='/api/officers'&&method==='GET'){
  requireStaff(user);return json(await rows(sql(db,"SELECT id,name,role FROM portal_members WHERE approved=1 AND role IN ('staff','owner') ORDER BY name")));
 }
 if(path.startsWith('/api/members/')&&method==='PATCH'){
  requireOwner(user);const id=decodeURIComponent(path.slice(13)), b=await body(request);
  const target=await sql(db,'SELECT * FROM portal_members WHERE id=?',id).first();
  if(!target)fail(404,'Account not found.');
  if(target.role==='owner'||id===user.id)fail(400,'The owner account is protected.');
  if(!['student','staff'].includes(b.role)||typeof b.approved!=='boolean'||!Number.isInteger(b.version))fail(400,'Check account permissions.');
  const values=b.service_scope===undefined?scope(target):b.service_scope;
  if(!Array.isArray(values)||values.length>SERVICES.length||values.some(v=>!SERVICES.some(s=>s[0]===v)))fail(400,'Choose valid service scopes.');
  const changed=await sql(db,'UPDATE portal_members SET role=?,approved=?,service_scope=?,version=version+1 WHERE id=? AND version=? RETURNING id',b.role,b.approved?1:0,JSON.stringify([...new Set(values)]),id,b.version).first();
  if(!changed)fail(409,'Account changed. Refresh before trying again.');
  await auditStmt(db,user,b.approved?'Account approved or permissions updated':'Account access revoked',id).run();
  return json({saved:true});
 }
 if(path==='/api/summary'&&method==='GET'){
  const filter=restriction(user),clause=' r WHERE '+filter.clause,args=filter.args;
  const statuses=await rows(sql(db,'SELECT status,count(*) AS count FROM portal_requests'+clause+' GROUP BY status',...args));
  const services=await rows(sql(db,'SELECT service,count(*) AS count FROM portal_requests'+clause+' GROUP BY service',...args));
  const weeks=await rows(sql(db,"SELECT substr(created,1,10) AS day,count(*) AS count FROM portal_requests"+clause+" GROUP BY substr(created,1,10) ORDER BY day DESC LIMIT 7",...args));
  return json({statuses,services,weeks});
 }
 if(path==='/api/notices'&&method==='GET')return json(await rows(sql(db,"SELECT n.*,m.name AS author_name,(v.id IS NOT NULL) AS is_read FROM portal_notices n JOIN portal_members m ON m.id=n.author LEFT JOIN portal_notice_reads v ON v.notice_id=n.id AND v.user_id=? WHERE n.expires='' OR n.expires>? ORDER BY n.created DESC LIMIT 30",user.id,now())));
 if(/^\/api\/notices\/[^/]+\/read$/.test(path)&&method==='POST'){
  const id=path.split('/')[3],notice=await sql(db,"SELECT id FROM portal_notices WHERE id=? AND (expires='' OR expires>?)",id,now()).first();if(!notice)fail(404,'Announcement not found.');
  await sql(db,'INSERT OR IGNORE INTO portal_notice_reads (id,user_id,notice_id,created) VALUES (?,?,?,?)',uid(),user.id,id,now()).run();return json({saved:true});
 }
 if(path==='/api/notices'&&method==='POST'){
  requireStaff(user);const b=await body(request);
  const service=b.service||'';if(typeof service!=='string'||service&&!SERVICES.some(s=>s[0]===service))fail(400,'Choose a valid announcement service.');if(!canService(user,service)||!service&&scope(user).length&&user.role!=='owner')fail(403,'Choose an announcement service within your officer scope.');
  const expires=b.expires?isoDate(b.expires):'';if(expires&&expires<=now())fail(400,'Choose a future expiry time.');
  await sql(db,'INSERT INTO portal_notices (id,author,title,body,service,expires,created) VALUES (?,?,?,?,?,?,?)',uid(),user.id,text(b,'title',3,120),text(b,'body',10,2000),service,expires,now()).run();
  await auditStmt(db,user,'Announcement published','portal_notices').run();
  return json({saved:true},201);
 }
 if(path==='/api/requests'&&method==='GET'){
  const page=Math.max(1,Math.min(10000,Number.parseInt(url.searchParams.get('page')||'1')||1));
  const q=(url.searchParams.get('q')||'').slice(0,100), scopeFilter=restriction(user);
  const where=[scopeFilter.clause], args=[...scopeFilter.args];
  const service=url.searchParams.get('service'), status=url.searchParams.get('status');
  const assignment=url.searchParams.get('assignment'), sort=url.searchParams.get('sort');
  const includeQueue=url.searchParams.get('queue')==='1';
  if(assignment||includeQueue||status==='student-replied')requireStaff(user);
  if(status==='needs-my-reply'&&staff(user))fail(400,'Choose a staff queue filter.');
  if(q){where.push('(r.subject LIKE ? OR r.id LIKE ? OR r.service LIKE ?)');args.push('%'+q+'%','%'+q+'%','%'+q+'%');}
  if(service){
   if(!SERVICES.some(s=>s[0]===service))fail(400,'Choose a listed service.');
   where.push('r.service=?');args.push(service);
  }
  const active="r.status NOT IN ('Resolved','Closed')";
  if(status==='open')where.push(active);
  else if(status==='student-replied')where.push('('+studentRepliedToFollowup+')');
  else if(status==='needs-my-reply')where.push("r.status='Needs Information' AND NOT ("+studentRepliedToFollowup+")");
  else if(status){
   if(!Object.hasOwn(TRANSITIONS,status))fail(400,'Choose a valid request status.');
   where.push('r.status=?');args.push(status);
  }
  if(assignment==='unassigned')where.push('r.assignee IS NULL');
  else if(assignment==='mine'){where.push('r.assignee=?');args.push(user.id);}
  else if(assignment)fail(400,'Choose a valid assignment filter.');
  if(sort&&!['oldest','newest'].includes(sort))fail(400,'Choose a valid queue sort order.');
  const filter=where.join(' AND ');
  const order=sort==='oldest'?'r.updated ASC, r.id ASC':'r.updated DESC, r.id DESC';
  const total=await sql(db,'SELECT count(*) AS n FROM portal_requests r WHERE '+filter,...args).first();
  const replyColumn=includeQueue?', CASE WHEN '+studentRepliedToFollowup+' THEN 1 ELSE 0 END AS student_replied':'';
  const items=await rows(sql(db,'SELECT r.*,m.name AS student_name,a.name AS assignee_name'+replyColumn+' FROM portal_requests r JOIN portal_members m ON m.id=r.owner LEFT JOIN portal_members a ON a.id=r.assignee WHERE '+filter+' ORDER BY '+order+' LIMIT 25 OFFSET ?',...args,(page-1)*25));
  if(!includeQueue)return json({items,total:total.n,page});
  const queue=await sql(db,
   'SELECT count(*) AS active, count(CASE WHEN r.assignee IS NULL THEN 1 END) AS unassigned, '+
   "count(CASE WHEN r.assignee=? THEN 1 END) AS mine, count(CASE WHEN r.status='Needs Information' THEN 1 END) AS waiting, "+
   'count(CASE WHEN '+studentRepliedToFollowup+' THEN 1 END) AS replied '+
   'FROM portal_requests r WHERE '+scopeFilter.clause+' AND '+active,
   user.id,...scopeFilter.args).first();
  return json({items,total:total.n,page,queue});
 }
 if(path==='/api/requests'&&method==='POST'){
  const b=await body(request);const service=text(b,'service',1,40);
  if(!SERVICES.some(s=>s[0]===service))fail(400,'Choose a listed service.');
  const servicesInURL = url.searchParams.getAll('service');
  if (servicesInURL.length && (servicesInURL.length !== 1 || servicesInURL[0] !== service)) {
   fail(400, 'The request form and submitted service do not match.');
  }
  const topics = {academics: ['documents', 'Academic Resources'], events: ['clubs', 'Campus & Sports Events'], appointments: ['support', 'Office Appointments']};
  const topicsInURL = url.searchParams.getAll('topic'), topic = topicsInURL[0];
  if (topicsInURL.length && (topicsInURL.length !== 1 || !Object.hasOwn(topics, topic) || topics[topic][0] !== service)) {
   fail(400, 'This page does not accept requests for the submitted service.');
  }
  const configured=await sql(db,'SELECT * FROM portal_service_config WHERE id=?',service).first();
  if(configured&&configured.enabled===0)fail(403,'Requests for this service are currently paused. View its guidance or choose Student Support.');
  const eligible=JSON.parse(configured?.eligible_programmes||'[]');if(!staff(user)&&eligible.length&&!eligible.some(p=>p.toLowerCase()===user.programme.toLowerCase()))fail(403,'This prototype service is limited to configured programmes. Check your profile or contact Student Support.');
  if(!canService(user,service))fail(403,'This service is outside your officer scope.');
  const subject=text(b,'subject',5,120),description=text(b,'description',20,4000),clientRef=text(b,'client_ref',10,80);
  const location=typeof b.location==='string'?b.location.trim().slice(0,160):'';
  const existing=await sql(db,'SELECT * FROM portal_requests WHERE owner=? AND client_ref=?',user.id,clientRef).first();
  if(existing && existing.service !== service) fail(409, 'This submission reference belongs to another service.');
  if(existing)return json(existing);
  const id='SA-'+uid().slice(0,8).toUpperCase(),at=now();
  await db.batch([
   sql(db,'INSERT INTO portal_requests (id,owner,service,subject,description,location,status,client_ref,version,created,updated) VALUES (?,?,?,?,?,?,\'Submitted\',?,0,?,?)',id,user.id,service,subject,description,location,clientRef,at,at),
   sql(db,'INSERT INTO portal_updates (id,request_id,actor,body,created) VALUES (?,?,?,?,?)',uid(),id,user.id,topic ? 'Request submitted from ' + topics[topic][1] : 'Request submitted',at),
  ]);
  return json(await visible(db,user,id),201);
 }
 const match=path.match(/^\/api\/requests\/([^/]+)(?:\/(messages|files|read|notes|follow-up|transfer|receipt))?$/);
 if(match){
  const id=decodeURIComponent(match[1]),action=match[2];const record=await visible(db,user,id);
  if(method==='GET'&&action==='receipt'){
   if(record.owner!==user.id)fail(404,'Request receipt not found.');
   return requestReceipt(request,record);
  }
  if(method==='POST'&&action==='read'){
   const b=await body(request);if(b.version!==record.version)fail(409,'The request has newer updates. Refresh before marking it read.');await sql(db,'INSERT INTO portal_reads (id,user_id,request_id,updated,version) VALUES (?,?,?,?,?) ON CONFLICT(user_id,request_id) DO UPDATE SET updated=excluded.updated,version=excluded.version',uid(),user.id,id,record.updated,record.version).run();return json({saved:true});
  }
  if(method==='GET'&&!action){
   const messages=await rows(sql(db,'SELECT x.*,m.name AS author_name,m.role AS author_role FROM portal_messages x JOIN portal_members m ON m.id=x.author WHERE request_id=? ORDER BY created',id));
   const files=await rows(sql(db,'SELECT id,name,mime,size FROM portal_files WHERE request_id=?',id));
   const updates=await rows(sql(db,'SELECT u.*,m.name AS actor_name FROM portal_updates u JOIN portal_members m ON m.id=u.actor WHERE request_id=? ORDER BY created',id));
   const staff_notes=staff(user)?await rows(sql(db,'SELECT n.*,m.name AS author_name FROM portal_staff_notes n JOIN portal_members m ON m.id=n.author WHERE request_id=? ORDER BY created',id)):undefined;
   if(user.role==='staff'&&scope(user).length)await visible(db,user,id);
   const question=updates.findLast(u=>['Status changed to Needs Information','Officer follow-up sent'].includes(u.body));
   const student_replied=record.status==='Needs Information'&&messages.some(m=>m.author===record.owner&&m.created>(question?.created||record.created));
   return json({record,messages,files,updates,staff_notes,student_replied,transitions:TRANSITIONS[record.status]||[]});
  }
  if(method==='PATCH'&&!action){
   const b=await body(request);if(!Number.isInteger(b.version))fail(400,'Refresh this request and try again.');
   let status=record.status,assignee=record.assignee;
   if(!staff(user)){
    if('assignee' in b||!(b.status==='Reopened'&&['Resolved','Closed'].includes(record.status)||b.status==='Closed'&&record.status==='Resolved'))fail(403,'Students may confirm resolution or reopen their resolved/closed requests.');
    status=b.status;
   }else{
    if(b.status!==undefined){if(!(TRANSITIONS[record.status]||[]).includes(b.status))fail(400,'That status transition is not available.');status=b.status;}
    if('assignee' in b){
     const officer=await sql(db,"SELECT * FROM portal_members WHERE id=? AND approved=1 AND role IN ('staff','owner')",b.assignee).first();
     if(!officer||!canService(officer,record.service))fail(400,'Choose an approved officer whose scope includes this service.');assignee=officer.id;
     if(status==='Submitted')status='Assigned';
    }
   }
   if(status==='Assigned'&&!assignee)fail(400,'Assign an officer first.');
   const at=nextRequestActivity(record);
   const changed=await sql(db,'UPDATE portal_requests SET status=?,assignee=?,version=version+1,updated=? WHERE id=? AND version=? RETURNING id',status,assignee,at,id,b.version).first();
   if(!changed)fail(409,'Another update was saved. Refresh this request.');
   await sql(db,'INSERT INTO portal_updates (id,request_id,actor,body,created) VALUES (?,?,?,?,?)',uid(),id,user.id,status!==record.status?'Status changed to '+status:'Officer assignment updated',at).run();
   await auditStmt(db,user,status!==record.status?'Request status updated':'Request assigned',id).run();
   return json({saved:true});
  }
  if(method==='POST'&&action==='follow-up'){
   requireStaff(user);
   const b=await body(request), message=text(b,'message',1,2000);
   if(!Number.isInteger(b.version))fail(400,'Refresh this request and try again.');
   if(b.version!==record.version)fail(409,'Another update was saved. Refresh this request.');
   if(record.status!=='Needs Information'&&!(TRANSITIONS[record.status]||[]).includes('Needs Information')){
    fail(400,'This request cannot move to Needs Information.');
   }
   const at=nextRequestActivity(record), activity=record.status==='Needs Information'?'Officer follow-up sent':'Status changed to Needs Information';
   const sameVersion=' FROM portal_requests WHERE id=? AND version=?';
   // Guard all writes with the same version. Batch commits the message, timeline and status together.
   const results=await db.batch([
    sql(db,'INSERT INTO portal_messages (id,request_id,author,body,created) SELECT ?,id,?,?,?'+sameVersion,uid(),user.id,message,at,id,b.version),
    sql(db,'INSERT INTO portal_updates (id,request_id,actor,body,created) SELECT ?,id,?,?,?'+sameVersion,uid(),user.id,activity,at,id,b.version),
    sql(db,'INSERT INTO portal_audit (id,actor,action,target,created) SELECT ?,?,?,id,?'+sameVersion,uid(),user.id,'Request follow-up sent',at,id,b.version),
    sql(db,"UPDATE portal_requests SET status='Needs Information',version=version+1,updated=? WHERE id=? AND version=?",at,id,b.version),
   ]);
   if(!changedRows(results.at(-1)))fail(409,'Another update was saved. Refresh this request.');
   return json({saved:true},201);
  }
  if(method==='POST'&&action==='transfer'){
   requireOwner(user);
   const b=await body(request), service=text(b,'service',1,40), reason=text(b,'reason',5,500);
   if(!Number.isInteger(b.version))fail(400,'Refresh this request and try again.');
   if(b.version!==record.version)fail(409,'Another update was saved. Refresh this request.');
   if(['Resolved','Closed'].includes(record.status))fail(400,'This request must be reopened before it can be transferred.');
   const source=SERVICES.find(s=>s[0]===record.service);
   const destination=SERVICES.find(s=>s[0]===service);
   if(!destination||service===record.service)fail(400,'Choose a different listed department.');
   const enabled=await sql(db,'SELECT enabled FROM portal_service_config WHERE id=?',service).first();
   if(enabled?.enabled===0)fail(409,'Intake is paused for that department.');
   const at=nextRequestActivity(record);
   const activity='Transferred from '+(source?.[1]||record.service)+' to '+destination[1]+'. '+reason;
   const eligible=' WHERE id=? AND version=? AND NOT EXISTS (SELECT 1 FROM portal_service_config WHERE id=? AND enabled=0)';
   const guard=[id,b.version,service];
   const results=await db.batch([
    sql(db,'INSERT INTO portal_updates (id,request_id,actor,body,created) SELECT ?,id,?,?,? FROM portal_requests'+eligible,uid(),user.id,activity,at,...guard),
    sql(db,'INSERT INTO portal_audit (id,actor,action,target,created) SELECT ?,?,?,id,? FROM portal_requests'+eligible,uid(),user.id,'Request transferred to '+destination[1],at,...guard),
    sql(db,"UPDATE portal_requests SET service=?,assignee=NULL,status='Submitted',version=version+1,updated=?"+eligible,service,at,...guard),
   ]);
   if(!changedRows(results.at(-1)))fail(409,'The request or destination intake changed. Refresh and try again.');
   return json({saved:true},201);
  }
  if(method==='POST'&&action==='messages'){
   const b=await body(request),message=text(b,'message',1,2000),at=nextRequestActivity(record);
   const inService=' WHERE id=? AND service=?';
   const guard=[id,record.service];
   const results=await db.batch([
    sql(db,'INSERT INTO portal_messages (id,request_id,author,body,created) SELECT ?,id,?,?,? FROM portal_requests'+inService,uid(),user.id,message,at,...guard),
    sql(db,'UPDATE portal_requests SET updated=MAX(updated,?),version=version+1'+inService,at,...guard),
   ]);
   if(!changedRows(results.at(-1)))fail(409,'This request moved to another department. Refresh and try again.');
   return json({saved:true},201);
  }
  if(method==='POST'&&action==='notes'){
   requireStaff(user);
   const b=await body(request),note=text(b,'note',1,2000),at=now();
   const inService=' FROM portal_requests WHERE id=? AND service=?';
   const guard=[id,record.service];
   const results=await db.batch([
    sql(db,'INSERT INTO portal_staff_notes (id,request_id,author,body,created) SELECT ?,id,?,?,?'+inService,uid(),user.id,note,at,...guard),
    sql(db,'INSERT INTO portal_audit (id,actor,action,target,created) SELECT ?,?,?,id,?'+inService,uid(),user.id,'Private staff note added',at,...guard),
   ]);
   if(!changedRows(results.at(-1)))fail(409,'This request moved to another department. Refresh and try again.');
   return json({saved:true},201);
  }
  if(method==='POST'&&action==='files'){
   if(!env.BUCKET)fail(503,'Private file storage is unavailable.');
   if(Number(request.headers.get('content-length')||0)>6*1024*1024)fail(413,'Upload one file of at most 5 MB.');
   if(!(request.headers.get('content-type')||'').startsWith('multipart/form-data;'))fail(400,'Choose a file using the upload form.');
   const form=await new Response(await limitedBytes(request,6*1024*1024),{headers:{'Content-Type':request.headers.get('content-type')}}).formData(),file=form.get('file');
   if(!file||typeof file==='string'||!file.size||file.size>5*1024*1024)fail(400,'Choose a JPG, PNG or PDF of at most 5 MB.');
   const bytes=new Uint8Array(await file.arrayBuffer());
   const pdf=bytes[0]===37&&bytes[1]===80&&bytes[2]===68&&bytes[3]===70&&file.type==='application/pdf';
   const png=bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71&&file.type==='image/png';
   const jpg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255&&file.type==='image/jpeg';
   if(!pdf&&!png&&!jpg)fail(400,'The file content must be JPG, PNG or PDF.');
   const count=await sql(db,'SELECT count(*) AS n FROM portal_files WHERE request_id=?',id).first();
   if(count.n>=3)fail(400,'A request supports up to three attachments.');
   const fileId=uid(),key='requests/'+id+'/'+fileId,name=file.name.replace(/[\x00-\x1f\/\\]/g,'_').slice(0,150);
   await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:file.type}});
   try{
    // Conditional insertion also protects the three-file cap during concurrent uploads.
    const result=await sql(db,'INSERT INTO portal_files (id,request_id,object_key,name,mime,size) SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM portal_files WHERE request_id=?)<3 AND EXISTS (SELECT 1 FROM portal_requests WHERE id=? AND service=?)',fileId,id,key,name,file.type,file.size,id,id,record.service).run();
    if(!result.meta.changes)fail(409,'The request moved departments or reached its attachment limit. Refresh before trying again.');
   }catch(error){await env.BUCKET.delete(key);throw error;}
   return json({saved:true,id:fileId},201);
  }
 }
 if(path.startsWith('/api/files/')&&method==='GET'){
  const file=await sql(db,'SELECT * FROM portal_files WHERE id=?',path.slice(11)).first();
  if(!file)fail(404,'File not found.');await visible(db,user,file.request_id);
  const object=await env.BUCKET.get(file.object_key);if(!object)fail(404,'File not found.');
  return new Response(object.body,{headers:{'Content-Type':file.mime,'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(file.name),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }
 fail(404,'This action is not available.');
}

export default {
 async fetch(request,env){
  const url=new URL(request.url);
  try{
   if(url.pathname==='/api/health')return json({ok:true,prototype:true,storage:!!env.DB,files:!!env.BUCKET});
   if(url.pathname.startsWith('/api/'))return await api(request,env);
   if(!['GET','HEAD'].includes(request.method))fail(405,'Method not supported.');
   const docsPath=url.pathname==='/docs/'?'/docs':url.pathname;
   if(typeof SWAGGER_ASSETS!=='undefined'&&Object.hasOwn(SWAGGER_ASSETS,docsPath)){
    const {data,mime}=SWAGGER_ASSETS[docsPath];
    return new Response(request.method==='HEAD'?null:data,{headers:{
     'Content-Type':mime+'; charset=utf-8',
     'Cache-Control':'no-cache',
     'X-Content-Type-Options':'nosniff',
     'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'self'",
    }});
   }
   if(url.pathname.startsWith('/images/')){
    const asset=typeof ASSETS!=='undefined'?ASSETS[url.pathname]:null;
    if(!asset)fail(404,'Image not found.');
    const bytes=Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0));
    return new Response(request.method==='HEAD'?null:bytes,{headers:{'Content-Type':asset.mime,'Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}});
   }
   if(url.pathname==='/'||/^\/(student|staff|services|announcements|welcome|login|profile|notifications|help|insights|search|campus)(\/|$)/.test(url.pathname)){
    return new Response(request.method==='HEAD'?null:PORTAL_PAGE,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'self'; media-src 'self' blob:; img-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; frame-ancestors 'self' https://chatgpt.com"}});
   }
   fail(404,'Page not found.');
  }catch(error){
   return json({detail:error instanceof Problem?error.message:'The portal could not complete this action. Please retry. Nothing has been confirmed as saved.'},error instanceof Problem?error.status:503);
  }
 }
};
