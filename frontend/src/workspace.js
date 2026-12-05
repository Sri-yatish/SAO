// Campus workspace navigation and presentation use the existing hosted APIs.
// Office labels describe enquiry routing, not verified institutional integration.
const OFFICES = [
 ['support','Student Affairs','Guidance and student support'],
 ['academics','Programme Office','Academic programme enquiries'],
 ['placements','Placement Office','Career resources and placement enquiries'],
 ['transport','Travel & Transport','Travel information and transport concerns'],
 ['facilities','Campus Facilities','Utilities and maintenance support'],
 ['healthcare','Health & Safety','Wellbeing information and signposting'],
];
const OFFICE_FOR = {library:'Library',hostel:'Hostel / Accommodation',dining:'Mess / Dining',transport:'Travel & Transport',healthcare:'Health Centre',facilities:'Facilities / Maintenance',documents:'Programme Office',support:'Student Affairs',clubs:'Clubs / Committees',sports:'Sports',placements:'Placement Office',it:'IT / Computer Centre',banking:'Banking / Postal Provider',map:'Campus Support', 'lost-found':'Student Support'};
const TOPICS = {
 academics:['Academic Resources','Programme Office','academics-concept.svg','Find programme-related guidance and ask for help with academic resources.','Academic records, course registration and institute portals are not connected to this hosted prototype.','documents'],
 events:['Campus & Sports Events','Clubs / Committees','events-concept.svg','Find officer-published updates and ask about campus activities.','View officer-published synthetic project events. These are not official institute events; external event registration is not integrated.','clubs'],
 appointments:['Office Appointments','Student Affairs','student-services-concept-640.webp','Send an enquiry to the appropriate service to ask about meeting an officer.','Prototype appointment requests are available for services enabled by the owner. A requested slot is not a confirmed appointment until an officer confirms it; this is not an official institute calendar.','support'],
};
const iconPaths={home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',book:'M3 4h5a5 5 0 0 1 4 2 5 5 0 0 1 4-2h5v16h-5a5 5 0 0 0-4 2 5 5 0 0 0-4-2H3z M12 6v16',case:'M3 7h18v14H3z M8 7V3h8v4 M3 12h18',file:'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h8',calendar:'M3 5h18v16H3z M3 10h18 M7 2v6 M17 2v6',help:'M9 8a3 3 0 1 1 4 3c-1 1-1 1-1 3 M12 18v1',search:'M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',person:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-2a8 8 0 0 1 16 0v2',arrow:'M4 12h16 M14 6l6 6-6 6'};
function wi(name){return '<svg class="wi" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+(iconPaths[name]||iconPaths.grid)+'"/></svg>';}

const serviceMarks = {
 library: 'book', hostel: 'bed', dining: 'dining', transport: 'bus', healthcare: 'health',
 facilities: 'building', documents: 'file', support: 'headset', clubs: 'group', sports: 'trophy',
 placements: 'case', it: 'monitor', banking: 'bank', map: 'pin', 'lost-found': 'box',
};
Object.assign(iconPaths, {
 bed: 'M3 18V6 M3 15h18v5 M3 11h5a2 2 0 0 1 2 2v2 M10 10h8a3 3 0 0 1 3 3v2',
 dining: 'M4 3v7a3 3 0 0 0 6 0V3 M7 3v18 M19 3c-3 2-4 6-4 10h4 M19 3v18',
 bus: 'M4 15V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9l-1 3H5Z M4 11h16 M7 18v2 m10-2v2 M7 15h1 m8 0h1',
 health: 'M9 4h6v5h5v6h-5v5H9v-5H4V9h5Z',
 building: 'M3 21h18 M6 21V5h12v16 M10 21v-4h4v4 M9 8h1 m4 0h1 m-6 4h1 m4 0h1',
 headset: 'M4 13v-2a8 8 0 0 1 16 0v4 M4 12h3v6H4z M17 12h3v6h-3z M20 18c0 2-2 3-5 3h-2',
 group: 'M15 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M6 20v-2a6 6 0 0 1 12 0v2 M4 10a2 2 0 0 0 0 4 M20 10a2 2 0 0 1 0 4 M2 19v-1a4 4 0 0 1 3-4 M22 19v-1a4 4 0 0 0-3-4',
 trophy: 'M7 3h10v7a5 5 0 0 1-10 0z M7 5H3v3a4 4 0 0 0 4 4 m10-7h4v3a4 4 0 0 1-4 4 M12 15v5 M8 21h8',
 monitor: 'M3 4h18v13H3z M12 17v4 M8 21h8', bank: 'M3 9 12 3l9 6z M5 10v8 m5-8v8 m4-8v8 m5-8v8 M3 21h18',
 pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 box: 'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10 M8 5l9 4',
 bell: 'M5 16h14l-2-3V9a5 5 0 0 0-10 0v4z M10 20h4',
 pulse: 'M3 12h4l3-6 4 12 3-6h4',
});
function workspaceLink(label, to, icon = 'grid') {
 const active = (location.pathname.replace(/\/$/, '') || '/') === (to.replace(/\/$/, '') || '/');
 return '<a data-nav class="nav'+(active?' active':'')+'"'+(active?' aria-current="page"':'')+' href="'+E(to)+'">'+wi(icon)+'<span>'+E(label)+'</span></a>';
}
function nav() {
 const groups = [
  ['CAMPUS', [['Home','/','home'],...(state.user?.approved?[['Dashboard','/student/dashboard/','pulse']]:[]),['Student Affairs','/services/','grid'],['My Requests & Tracking','/student/requests/','file'],['Notifications','/notifications/','bell'],['Events & Announcements','/announcements/','calendar'],['Help & FAQs','/help/','help']]],
  ['MY PORTAL', [['Profile','/profile/','person'],['Insights','/insights/','pulse'],['Office Appointments','/campus/appointments/','calendar'],...(isStaff() && location.pathname.startsWith('/staff') ? [['Raise a Request','/student/report/','file']] : [])]],
 ];
 if (isStaff()) groups.push(['STAFF WORKSPACE', [['Office Dashboard','/staff/','case'],['Publish Announcements','/announcements/','calendar']]]);
 if (state.user?.role==='owner') groups.push(['PORTAL MANAGEMENT', [['People & Access','/staff/access/','person'],['Service Configuration','/staff/services/'],['Audit & Backup','/staff/audit/','file']]]);
 groups.push(['DEPARTMENTS', [
  ['Student Support','/services/support/','headset'],['Library','/services/library/','book'],['Documents / Certificates','/services/documents/','file'],['Campus Placements','/services/placements/','case'],['Sports','/services/sports/','trophy'],['Academics','/campus/academics/','book'],['IT Support / Computer Centre','/services/it/','monitor'],['Banking & Postal Services','/services/banking/','bank'],['Campus Map & Directions','/services/map/','pin'],['Lost & Found','/services/lost-found/','box'],['Hostel & Accommodation','/services/hostel/','bed'],['Student Facilities','/services/facilities/','building'],['Campus & Sports Events','/campus/events/','calendar'],['Mess & Dining','/services/dining/','dining'],['Travel & Transport','/services/transport/','bus'],['Healthcare','/services/healthcare/','health'],['Clubs & Committees','/services/clubs/','group'],
 ]]);
 document.getElementById('navigation').innerHTML = groups.map(([label,items])=>'<div class="side-label">'+label+'</div>'+items.map(x=>workspaceLink(...x)).join('')).join('');
 document.getElementById('profile').innerHTML = state.user
  ? '<b>'+E(state.user.name)+'</b>'+E(workspaceRole())+' · <a target="_top" href="/signout-with-chatgpt?return_to=%2F">Sign out</a>'
  : '<a class="top-signin" target="_top" href="/signin-with-chatgpt?return_to=%2F">Sign in</a>';
}
function workspaceRole() {
 return state.user?.role==='owner'?'Portal owner':isStaff()?'Staff officer':'Student';
}
function cards(list) {
 if (!list.length) return '<section class="panel empty"><p>No services match your search.</p></section>';
 return '<div class="service-grid">'+list.map(([id,name,description,image])=>{
  const service = state.configuration?.[id];
  return '<a class="service-card" data-nav href="/services/'+id+'/">'+
   '<div class="service-art"><img class="service-image" src="/images/'+image+'" alt="" loading="lazy" decoding="async"><span class="service-mark">'+wi(serviceMarks[id])+'</span></div>'+
   '<div class="card-body"><h3>'+E(name)+'</h3><p>'+E(description)+'</p>'+
   '<small class="office-label">Enquiry desk: '+E(service?.owner_label||OFFICE_FOR[id])+'</small>'+
   '<span class="card-cta">'+(service?.enabled===0?'View guidance · Intake paused':'Explore service')+wi('arrow')+'</span></div></a>';
 }).join('')+'</div>';
}
function workspaceSearch(q=''){return '<form class="workspace-search" id="workspace-search"><label for="workspace-query">What can we help you find?</label><div>'+wi('search')+'<input id="workspace-query" type="search" name="q" maxlength="160" placeholder="Search services, offices, requests and announcements…" value="'+E(q)+'"><button class="btn gold">Search</button></div></form>';}
function officeCards(){return '<div class="office-grid">'+OFFICES.map(([id,title,desc])=>'<a data-nav class="office-card" href="'+(id==='academics'?'/campus/academics/':'/services/'+id+'/')+'">'+wi(id==='placements'?'case':id==='academics'?'book':'grid')+'<h3>'+title+'</h3><p>'+desc+'</p><span class="card-cta">View guidance</span></a>').join('')+'</div>';}

function lobby() {
 const primary = state.user
  ? btn('Open Dashboard','/student/dashboard/','gold')
  : '<a class="btn gold" target="_top" href="/signin-with-chatgpt?return_to=%2Fstudent%2Fdashboard%2F">Sign in</a>';
 return '<section class="hero lobby-hero" aria-labelledby="lobby-title">'+
  '<img src="/images/campus-lobby-dusk.jpg" alt="" fetchpriority="high">'+
  '<div class="lobby-atmosphere" aria-hidden="true"></div>'+
  '<div class="hero-content"><p class="eyebrow">IIM LUCKNOW · STUDENT AFFAIRS</p>'+
  '<h1 id="lobby-title">LEVEL UP YOUR <em>CAMPUS EXPERIENCE.</em></h1>'+
  '<p>Your campus services, support, and requests—all in one place.</p>'+
  '<div class="actions">'+primary+btn('Explore Services','/services/','outline')+'</div></div>'+
  '<span class="hero-note">Campus concept illustration</span></section>'+
  '<div class="lobby-shortcuts">'+[
   ['file','My Requests & Tracking','See request status and replies','/student/requests/'],
   ['calendar','Campus & Sports Events','See campus activities and updates','/campus/events/'],
   ['headset','Student Support','Find guidance and contact the right desk','/services/support/'],
  ].map(([icon,title,desc,href])=>'<a class="lobby-shortcut" data-nav href="'+href+'"><span class="shortcut-icon">'+wi(icon)+'</span><span><strong>'+E(title)+'</strong><small>'+E(desc)+'</small></span>'+wi('arrow')+'</a>').join('')+
  '</div><section aria-labelledby="lobby-services"><div class="section-heading"><div><h2 id="lobby-services">Student Affairs Services</h2><p>Find the department that can help.</p></div><a data-nav class="text-link" href="/services/">View all services</a></div>'+cards(SERVICES)+'</section>'+footer;
}
function dashboardProfile() {
 const user = state.user;
 if (!user?.approved) return '';
 return '<section class="dashboard-profile panel" aria-label="Profile"><span class="profile-mark">'+wi('person')+'</span><div>'+
  '<p class="eyebrow">'+E(workspaceRole())+'</p><h2>'+E(user.name)+'</h2>'+
  (user.programme?'<p>'+E(user.programme)+'</p>':'')+
  (user.hostel?'<p>'+E(user.hostel)+'</p>':'')+
  '<a data-nav class="text-link" href="/profile/">My Profile</a></div></section>';
}
function home() {
 return heading('Student dashboard','Find campus support, follow your requests and connect with the right office.',btn('My Requests & Tracking','/student/requests/','gold'))+
  '<div class="dashboard-overview">'+dashboardProfile()+
  '<div id="workspace-stats"><p class="muted" role="status">Loading your request overview…</p></div></div>'+
  '<div class="home-grid"><div>'+
  '<div class="quick"><strong>Quick Actions</strong>'+[
   ['calendar','View Events','/campus/events/'],['bell','Announcements','/announcements/'],['headset','Contact Support','/services/support/'],
  ].map(([icon,label,to])=>'<a data-nav href="'+to+'">'+wi(icon)+E(label)+'</a>').join('')+'</div>'+
  workspaceSearch()+
  '<section aria-labelledby="dashboard-services"><div class="section-heading"><div><h2 id="dashboard-services">STUDENT AFFAIRS</h2><p>Choose the service that handles your enquiry.</p></div><a data-nav class="text-link" href="/services/">All services</a></div>'+
  cards(SERVICES)+'</section>'+
  '<div class="section-heading"><h2>Find the right office</h2></div>'+officeCards()+
  '<section class="panel recent-panel"><div class="section-heading"><h2>My recent activity</h2><a data-nav class="text-link" href="/student/requests/">View all</a></div><div id="workspace-recent"><p class="muted">Loading saved requests…</p></div></section>'+
  '<div id="home-summary"></div></div>'+
  '<aside class="right-rail">'+
  '<section class="panel"><div class="section-heading"><h2>Announcements</h2><a data-nav class="text-link" href="/announcements/">View all</a></div><div id="home-notices"><p class="muted">Loading published announcements…</p></div></section>'+
  '<section class="panel campus-highlight"><h2>Upcoming events</h2><img class="aside-image" src="/images/clubs-concept.svg" alt="" loading="lazy"><div id="home-events"><p class="muted">Loading published prototype events…</p></div><a data-nav class="text-link" href="/campus/events/">View campus events</a></section>'+
  '<section class="panel"><h2>Need help finding a service?</h2><p class="muted">Search the portal guide or contact Student Support.</p>'+btn('Help & FAQs','/help/','outline')+'</section>'+
  '</aside></div>'+footer;
}
async function hydrateWorkspace(seq){
 const set=(id,html)=>{const el=document.getElementById(id);if(seq===state.sequence&&el)el.innerHTML=html;};
 const outcomes=await Promise.allSettled([api('/summary'),api('/requests?page=1&q='),api('/notifications')]);
 if(seq!==state.sequence)return;
 const [overview,recent,notifications]=outcomes;
 if(overview.status==='fulfilled'){
  const data=overview.value,count=status=>data.statuses.find(x=>x.status===status)?.count||0,total=data.statuses.reduce((n,x)=>n+x.count,0);
  set('workspace-stats','<div class="workspace-stat-grid">'+[[total-count('Resolved')-count('Closed'),'Open requests','/student/requests/','open'],[count('Needs Information'),'Awaiting information','/student/requests/','waiting'],[count('Resolved'),'Resolved — ready to review','/student/requests/','resolved'],[notifications.status==='fulfilled'?notifications.value.length:'—','Unread request updates','/notifications/','unread']].map(([n,label,to,tone])=>'<a data-nav class="stat '+tone+'" href="'+to+'"><strong>'+n+'</strong><span>'+label+'</span></a>').join('')+'</div>');
  set('home-summary',summary(data));
 }else set('workspace-stats','<p class="error">Request overview could not load. Use Refresh to try again.</p>');
 set('workspace-recent',recent.status==='fulfilled'?(recent.value.items.length?recent.value.items.slice(0,3).map(r=>'<a data-nav class="recent-item" href="/student/requests/'+E(r.id)+'/"><div><small>'+E(r.id)+' · '+E(serviceName(r.service))+'</small><h3>'+E(r.subject)+'</h3><span class="muted">Updated '+E(fmt(r.updated))+'</span></div>'+badge(r.status)+'</a>').join(''):'<p class="muted">No saved requests yet.</p>'):'<p class="error">Recent activity could not load. Open My Requests to retry.</p>');
}
function topicPage(id){const t=TOPICS[id];return heading(t[0],t[1]+' · Campus guidance')+'<section class="panel narrow"><img class="service-detail-image" src="/images/'+t[2]+'" alt="'+E(t[0])+' illustration"><h2 style="margin-top:24px">'+E(t[0])+'</h2><p>'+E(t[3])+'</p><p class="muted">'+E(t[4])+'</p><div class="actions">'+requestAction(t[5], id)+btn(id==='events'?'View Announcements':'View Service Guidance',id==='events'?'/announcements/':'/services/'+t[5]+'/','outline')+'</div></section>'+footer;}
async function searchPage(){
 const q=(new URLSearchParams(location.search).get('q')||'').trim().slice(0,160),terms=q.toLowerCase().split(/\s+/).filter(Boolean),match=value=>terms.every(t=>value.toLowerCase().includes(t));
 const found=q?SERVICES.filter(s=>match(s[1]+' '+s[2]+' '+OFFICE_FOR[s[0]])):[];
 let html=heading('Search the portal','Services and offices are public. Signed-in students search only their own requests and permitted announcements.')+workspaceSearch(q);
 if(!q)return html+'<section class="panel"><p>Try “library”, “placement”, “hostel” or a saved request ID.</p></section>'+footer;
 html+='<div class="section-heading"><h2>Services & offices</h2></div>'+(found.length?cards(found):'<p class="muted">No matching services.</p>');
 const topics=Object.entries(TOPICS).filter(([,t])=>match(t[0]+' '+t[1]+' '+t[3]));
 if(topics.length)html+='<section class="panel"><h2>Campus guidance</h2>'+topics.map(([id,t])=>'<p><a data-nav class="text-link" href="/campus/'+id+'/">'+E(t[0])+'</a></p>').join('')+'</section>';
 if(state.user?.approved){
  const results=await Promise.allSettled([api('/requests?page=1&q='+encodeURIComponent(q)),api('/notices')]);
  html+='<section class="panel"><h2>Requests in your permitted scope</h2>'+(results[0].status==='fulfilled'?searchRequests(results[0].value,q):'<p class="error">Request search could not load. Try again.</p>')+'</section>';
  html+='<section class="panel"><h2>Announcements</h2>'+(results[1].status==='fulfilled'?noticeList(results[1].value.filter(n=>match(n.title+' '+n.body))):'<p class="error">Announcements could not load. Try again.</p>')+'</section>';
 }else html+='<section class="panel"><p class="muted">Sign in with your own account to search your saved demo requests and campus announcements.</p>'+btn('Open My Requests','/student/requests/','outline')+'</section>';
 return html+footer;
}
function searchRequests(data,q){return data.items.length?data.items.map(r=>'<a data-nav class="recent-item" href="/student/requests/'+E(r.id)+'/"><div><small>'+E(r.id)+' · '+E(serviceName(r.service))+'</small><h3>'+E(r.subject)+'</h3></div>'+badge(r.status)+'</a>').join('')+(data.total>data.items.length?'<p class="muted">Showing the first '+data.items.length+' of '+data.total+' matches. Open My Requests and search “'+E(q)+'” to page through all results.</p>':''):'<p class="muted">No matching requests.</p>';}
document.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){const field=document.querySelector('#workspace-query')||document.querySelector('#global-search input');if(field){event.preventDefault();field.focus();}}});

function officialCampusLinks() {
 const links=[
  ['Student Corner','Student resources, clubs and campus life.','https://www.iiml.ac.in/student-corner'],
  ['Campus Contact Directory','Find the institute’s office contact information.','https://www.iiml.ac.in/index.php/contact-us/contact-directory'],
  ['Student Committees','Find the mess, infrastructure, sports and other student committees.','https://iiml.ac.in/student-committees'],
 ];
 return '<section class="panel official-resources" aria-labelledby="official-resources-title"><h2 id="official-resources-title">Official IIM Lucknow Resources</h2><div class="office-grid">'+links.map(([name,description,href])=>
  '<a class="office-card" href="'+E(href)+'" target="_blank" rel="noopener noreferrer"><h3>'+E(name)+'</h3><p>'+E(description)+'</p></a>'
 ).join('')+'</div></section>';
}
