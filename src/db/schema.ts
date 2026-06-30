import { integer, pgTable, serial, text, timestamp, real } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  name: text('name'),
  picture: text('picture'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const leads = pgTable('leads', {
  id: text('id').primaryKey(), // e.g. MIG-1001
  fullName: text('full_name').notNull(),
  phone: text('phone').notNull(),
  email: text('email').notNull(),
  visaCategory: text('visa_category').notNull(), // Study, Work, PR, Visitor, Spouse
  ieltsScore: real('ielts_score').notNull(),
  docStatus: integer('doc_status').notNull().default(0), // % of documents collected
  stage: text('stage').notNull().default('Intake'), // Intake, Eligibility Check, Retained, etc.
  owner: text('owner').notNull().default('Unassigned'),
  nextAction: text('next_action').notNull(), // Date YYYY-MM-DD
  score: integer('score').notNull().default(5),
  userId: integer('user_id').references(() => users.id), // Owner in user table
  createdAt: timestamp('created_at').defaultNow(),
});

export const callLogs = pgTable('call_logs', {
  id: serial('id').primaryKey(),
  leadId: text('lead_id').references(() => leads.id).notNull(),
  notes: text('notes').notNull(),
  durationSeconds: integer('duration_seconds').default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  leads: many(leads),
}));

export const leadsRelations = relations(leads, ({ one, many }) => ({
  user: one(users, {
    fields: [leads.userId],
    references: [users.id],
  }),
  callLogs: many(callLogs),
}));

export const callLogsRelations = relations(callLogs, ({ one }) => ({
  lead: one(leads, {
    fields: [callLogs.leadId],
    references: [leads.id],
  }),
}));
