import {sqliteTable, text, integer, uniqueIndex} from 'drizzle-orm/sqlite-core';
export const members = sqliteTable('portal_members', {
  id: text('id').primaryKey(), email:text('email').notNull(), name:text('name').notNull(),
  role:text('role').notNull(), approved:integer('approved').notNull().default(0),
  version:integer('version').notNull().default(0), created:text('created').notNull(),
  programme:text('programme').notNull().default(''), hostel:text('hostel').notNull().default(''),
  serviceScope:text('service_scope').notNull().default('[]'),
});
export const requests = sqliteTable('portal_requests', {
  id:text('id').primaryKey(), owner:text('owner').notNull().references(()=>members.id),
  service:text('service').notNull(), subject:text('subject').notNull(), description:text('description').notNull(),
  location:text('location').notNull().default(''), status:text('status').notNull().default('Submitted'),
  assignee:text('assignee').references(()=>members.id), version:integer('version').notNull().default(0),
  clientRef:text('client_ref').notNull(), created:text('created').notNull(), updated:text('updated').notNull(),
}, table=>[uniqueIndex('portal_request_idempotency').on(table.owner,table.clientRef)]);
export const messages = sqliteTable('portal_messages', {
  id:text('id').primaryKey(), requestId:text('request_id').notNull().references(()=>requests.id),
  author:text('author').notNull().references(()=>members.id), body:text('body').notNull(), created:text('created').notNull(),
});
export const files = sqliteTable('portal_files', {
  id:text('id').primaryKey(), requestId:text('request_id').notNull().references(()=>requests.id),
  objectKey:text('object_key').notNull(), name:text('name').notNull(), mime:text('mime').notNull(), size:integer('size').notNull(),
});
export const updates = sqliteTable('portal_updates', {
  id:text('id').primaryKey(), requestId:text('request_id').notNull().references(()=>requests.id),
  actor:text('actor').notNull().references(()=>members.id), body:text('body').notNull(), created:text('created').notNull(),
});
export const notices = sqliteTable('portal_notices', {
  id:text('id').primaryKey(), author:text('author').notNull().references(()=>members.id),
  title:text('title').notNull(), body:text('body').notNull(), created:text('created').notNull(),
  service:text('service').notNull().default(''),expires:text('expires').notNull().default(''),
});
export const serviceConfig = sqliteTable('portal_service_config', {
  id:text('id').primaryKey(),enabled:integer('enabled').notNull().default(1),guidance:text('guidance').notNull().default(''),
  version:integer('version').notNull().default(0),updated:text('updated').notNull(),
  ownerLabel:text('owner_label').notNull().default(''),eligibleProgrammes:text('eligible_programmes').notNull().default('[]'),
  appointmentsEnabled:integer('appointments_enabled').notNull().default(0),
});
export const reads = sqliteTable('portal_reads', {
  id:text('id').primaryKey(), userId:text('user_id').notNull().references(()=>members.id),
  requestId:text('request_id').notNull().references(()=>requests.id), updated:text('updated').notNull(),version:integer('version').notNull().default(-1),
},table=>[uniqueIndex('portal_read_unique').on(table.userId,table.requestId)]);
export const audit = sqliteTable('portal_audit', {
  id:text('id').primaryKey(),actor:text('actor').notNull().references(()=>members.id),
  action:text('action').notNull(),target:text('target').notNull(),created:text('created').notNull(),
});
export const assistantUsage = sqliteTable('portal_assistant_usage', {
  id:text('id').primaryKey(),used:integer('used').notNull().default(0),
});
export const feedback = sqliteTable('portal_feedback', {
  id:text('id').primaryKey(),userId:text('user_id').notNull().references(()=>members.id),
  task:text('task').notNull(),outcome:text('outcome').notNull(),rating:integer('rating').notNull(),
  notes:text('notes').notNull().default(''),clientRef:text('client_ref').notNull(),created:text('created').notNull(),
},table=>[uniqueIndex('portal_feedback_idempotency').on(table.userId,table.clientRef)]);
export const staffNotes = sqliteTable('portal_staff_notes', {
 id:text('id').primaryKey(),requestId:text('request_id').notNull().references(()=>requests.id),
 author:text('author').notNull().references(()=>members.id),body:text('body').notNull(),created:text('created').notNull(),
});
export const events = sqliteTable('portal_events', {
 id:text('id').primaryKey(),author:text('author').notNull().references(()=>members.id),
 service:text('service').notNull(),title:text('title').notNull(),description:text('description').notNull(),
 startAt:text('start_at').notNull(),endAt:text('end_at').notNull(),location:text('location').notNull(),created:text('created').notNull(),
});
export const appointments = sqliteTable('portal_appointments', {
 id:text('id').primaryKey(),student:text('student').notNull().references(()=>members.id),officer:text('officer').references(()=>members.id),
 service:text('service').notNull(),purpose:text('purpose').notNull(),reply:text('reply').notNull().default(''),
 startAt:text('start_at').notNull(),endAt:text('end_at').notNull(),status:text('status').notNull().default('Requested'),
 version:integer('version').notNull().default(0),clientRef:text('client_ref').notNull(),created:text('created').notNull(),
},table=>[uniqueIndex('portal_appointment_idempotency').on(table.student,table.clientRef)]);
export const noticeReads = sqliteTable('portal_notice_reads', {
 id:text('id').primaryKey(),userId:text('user_id').notNull().references(()=>members.id),noticeId:text('notice_id').notNull().references(()=>notices.id),created:text('created').notNull(),
},table=>[uniqueIndex('portal_notice_read_unique').on(table.userId,table.noticeId)]);
