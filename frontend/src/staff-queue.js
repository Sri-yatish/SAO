const queueChoices = {
 status: [['','All statuses'],['open','Open requests'],['Submitted','Submitted'],['Assigned','Assigned'],['In Progress','In Progress'],['Needs Information','Needs Information'],['student-replied','Student replied'],['Resolved','Resolved'],['Closed','Closed'],['Reopened','Reopened']],
 assignment: [['','Anyone'],['unassigned','Unassigned'],['mine','Assigned to me']],
 sort: [['newest','Most recent activity'],['oldest','Oldest activity']],
};

function staffServices() {
 let scope = [];
 try { scope = JSON.parse(state.user?.service_scope || '[]'); } catch {}
 return state.user?.role === 'owner' || !scope.length ? SERVICES : SERVICES.filter(s => scope.includes(s[0]));
}

function staffQueueParams(values = {}) {
 const params = new URLSearchParams();
 for (const key of ['q','service','status','assignment','sort','page']) {
  if (values[key]) params.set(key, values[key]);
 }
 return params;
}

function staffQueueHref(values = {}) {
 const params = staffQueueParams(values).toString();
 return '/staff/' + (params ? '?' + params : '');
}

function queueSelect(name, label, choices, value) {
 return '<label class="field"><span>'+label+'</span><select name="'+name+'">'+
  choices.map(([key,title]) => '<option value="'+E(key)+'"'+(key===value?' selected':'')+'>'+E(title)+'</option>').join('')+
  '</select></label>';
}

async function staffQueuePage() {
 if (!isStaff()) throw new Error('This page is for approved officers.');
 const services = staffServices();
 const params = new URLSearchParams(location.search);
 const filters = {};
 for (const key of ['q','service','status','assignment','sort','page']) {
  filters[key] = params.get(key) || '';
 }
 filters.q = filters.q.slice(0,100);
 state.staffQueueReturn = staffQueueHref(filters);
 const query = staffQueueParams(filters);
 query.set('queue','1');
 const data = await api('/requests?'+query);
 const queueCards = [
  ['active','Open requests','open','','open'],
  ['unassigned','Unassigned','open','unassigned','waiting'],
  ['mine','Assigned to me','open','mine','unread'],
  ['waiting','Needs information','Needs Information','','waiting'],
  ['replied','Student replied','student-replied','','resolved'],
 ];
 const counts = '<section aria-label="Requests across your permitted services" class="workspace-stat-grid staff-queue-stats">'+
  queueCards.map(([key,label,status,assignment,tone]) => {
   const href = staffQueueHref({status,assignment});
   return '<a class="stat '+tone+'" data-nav href="'+E(href)+'"><strong>'+E(data.queue[key])+'</strong><span>'+E(label)+'</span></a>';
  }).join('')+'</section>';
 const controls = '<form class="panel staff-queue-filters" id="staff-queue-filters" aria-label="Filter request queue">'+
  '<label class="field queue-search"><span>Search requests</span><input name="q" maxlength="100" value="'+E(filters.q)+'" placeholder="Request ID, subject or service"></label>'+
  queueSelect('service','Department',[['','All permitted services'],...services.map(s=>[s[0],s[1]])],filters.service)+
  queueSelect('status','Status',queueChoices.status,filters.status)+
  queueSelect('assignment','Assignment',queueChoices.assignment,filters.assignment)+
  queueSelect('sort','Sort by',queueChoices.sort,filters.sort||'newest')+
  '<div class="queue-filter-actions"><button class="btn">Apply Filters</button><a class="text-link" data-nav href="/staff/">Clear filters</a></div></form>';
 return heading('Staff Workspace','Review requests across your permitted services.',
  '<button type="button" class="btn outline" id="retry-page">Refresh Queue</button>')+
  counts+controls+ticketList(data,page=>staffQueueHref({...filters,page}))+footer;
}

function staffFollowupForm(record, transitions) {
 if (record.status !== 'Needs Information' && !transitions.includes('Needs Information')) return '';
 return '<details class="staff-followup"><summary>Request information</summary>'+
  '<form id="staff-followup-form" data-request="'+E(record.id)+'" data-version="'+E(record.version)+'">'+
  '<div class="upload-error" role="alert"></div>'+
  '<label class="field"><span>What should the student provide?</span><textarea name="message" required maxlength="2000" rows="3"></textarea>'+
  '<small>This message appears in the student’s request. The status moves to Needs Information.</small></label>'+
  '<button class="btn">Send Information Request</button></form></details>';
}

function staffTransferForm(record) {
 if (state.user?.role !== 'owner' || ['Resolved','Closed'].includes(record.status)) return '';
 const destinations = SERVICES.filter(([id]) => id !== record.service && state.configuration?.[id]?.enabled !== 0);
 if (!destinations.length) return '';
 return '<details class="staff-followup staff-transfer"><summary>Transfer to another department</summary>'+
  '<form id="staff-transfer-form" data-request="'+E(record.id)+'" data-version="'+E(record.version)+'">'+
  '<div class="upload-error" role="alert"></div>'+
  '<label class="field"><span>Receiving department</span><select name="service" required><option value="">Choose a department</option>'+
  destinations.map(([id,name])=>'<option value="'+E(id)+'">'+E(name)+'</option>').join('')+'</select></label>'+
  '<label class="field"><span>Reason for transfer</span><textarea name="reason" required minlength="5" maxlength="500" rows="3"></textarea>'+
  '<small>The student can see this reason. The case returns to Submitted for the receiving department to assign.</small></label>'+
  '<p class="muted">Authorized staff in the receiving department can view the request, its conversation, files and staff notes.</p>'+
  '<button class="btn outline">Transfer Request</button></form></details>';
}
