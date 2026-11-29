import type { DateDetails } from '../lib/viewpointDates.ts';
import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export interface CoreValueItem {
  title: string;
  detail: string;
  frequency: string;
}

export interface LeaderSkillConfig {
  skillName: string;
  personaSummary: string;
  coreValues: string[];
  coreCapabilities: string[];
  thinkingFrameworks: string[];
  speakingStyle: string;
  evaluationChecklist: string[];
  redLines: string[];
  customSystemPrompt: string;
  useDatabaseViewpoints: boolean;
  updatedAt: string;
}

export interface SynthesisPoint {
  text: string;
  citations: Array<{
    viewpointId: string;
    leaderName: string;
    label: string;
  }>;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email'),
  phone: text('phone').unique(),
  passwordHash: text('password_hash'),
  authProvider: text('auth_provider').default('firebase').notNull(), // 'firebase' | 'phone'
  role: text('role').default('user').notNull(), // 'user' | 'admin'
  displayName: text('display_name'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const systemSettings = pgTable('system_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const leaders = pgTable('leaders', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  nameCn: text('name_cn'),
  title: text('title').notNull(),
  company: text('company').notNull(),
  category: text('category').notNull(), // 'AI与世界模型' | '前沿科研与学术' | '算力与科技巨头' | '具身智能与硬件' | '能源与基础设施' | '智能汽车与消费制造' | '金融投资与宏观' | '电商互联网与云'
  avatarInitials: text('avatar_initials').notNull(),
  avatarTone: text('avatar_tone').notNull(),
  avatarUrl: text('avatar_url'),
  xHandle: text('x_handle'),
  youtubeKeywords: text('youtube_keywords').array().default([]).notNull(),
  coreValues: jsonb('core_values').$type<CoreValueItem[]>().default([]).notNull(),
  skillConfig: jsonb('skill_config').$type<LeaderSkillConfig | null>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const rawContents = pgTable('raw_contents', {
  id: uuid('id').defaultRandom().primaryKey(),
  leaderId: uuid('leader_id').references(() => leaders.id, { onDelete: 'set null' }),
  platform: text('platform').notNull(),
  sourceUrl: text('source_url').notNull().unique(),
  title: text('title'),
  rawText: text('raw_text').notNull(),
  publishedAt: timestamp('published_at', { withTimezone: true }).notNull(),
  status: text('status').default('processed').notNull(), // 'pending' | 'processed' | 'noise'
  createdByUid: text('created_by_uid'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const atomicViewpoints = pgTable('atomic_viewpoints', {
  id: uuid('id').defaultRandom().primaryKey(),
  leaderId: uuid('leader_id')
    .references(() => leaders.id, { onDelete: 'cascade' })
    .notNull(),
  rawContentId: uuid('raw_content_id').references(() => rawContents.id, {
    onDelete: 'set null',
  }),
  summary: text('summary').notNull(),
  evidenceQuote: text('evidence_quote').notNull(),
  evidenceTranslation: text('evidence_translation'),
  videoTimestampSec: integer('video_timestamp_sec'),
  screenshotUrl: text('screenshot_url'),
  sourceCitation: text('source_citation'),
  viewpointType: text('viewpoint_type').notNull(), // 'value' | 'prediction' | 'judgment'
  domainTag: text('domain_tag').notNull(), // 'AI与世界模型' | '能源' | '具身智能' | '软件' | '生活' | '就业'
  timeHorizon: text('time_horizon').notNull(), // '1m' | '3m' | '6m' | '9m' | '12m' | '1y' | '3y' | '5y' | '10y' | 'none'
  targetYear: integer('target_year'),
  reasoningPremise: text('reasoning_premise'),
  verificationStatus: text('verification_status').default('pending').notNull(), // 'pending' | 'fulfilled' | 'partially_met' | 'delayed' | 'falsified'
  verificationNote: text('verification_note'),
  verificationEvidenceUrl: text('verification_evidence_url'),
  verifiedAt: timestamp('verified_at', { withTimezone: true }),
  sourceDateVerified: boolean('source_date_verified').default(false).notNull(),
  dateDetails: jsonb('date_details').$type<DateDetails>(),
  embedding: jsonb('embedding').$type<number[]>(),
  publishedAt: timestamp('published_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const horizonSyntheses = pgTable('horizon_syntheses', {
  id: serial('id').primaryKey(),
  timeHorizon: text('time_horizon').notNull(), // '1m' | '3m' | '6m' | '9m' | '12m' | '1y' | '3y' | '5y' | '10y'
  domainTag: text('domain_tag').notNull(), // 'all' or specific domain
  consensus: jsonb('consensus').$type<SynthesisPoint[]>().default([]).notNull(),
  divergence: jsonb('divergence').$type<SynthesisPoint[]>().default([]).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const leaderChatMessages = pgTable('leader_chat_messages', {
  id: uuid('id').defaultRandom().primaryKey(),
  userUid: text('user_uid').notNull(),
  leaderId: uuid('leader_id')
    .references(() => leaders.id, { onDelete: 'cascade' })
    .notNull(),
  role: text('role').notNull(), // 'user' | 'assistant'
  content: text('content').notNull(),
  skillName: text('skill_name'),
  citedViewpointIds: jsonb('cited_viewpoint_ids').$type<string[]>().default([]).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const userWatchlists = pgTable('user_watchlists', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull().unique(),
  leaderIds: text('leader_ids').array().default([]).notNull(),
  domains: text('domains').array().default([]).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const researchNotebooks = pgTable('research_notebooks', {
  guestImportKey: text('guest_import_key').unique(),
  tracking: jsonb('tracking').$type<import('../types/research.ts').NotebookTracking>(),
  readIds: text('read_ids').array().default([]).notNull(),
  id: uuid('id').defaultRandom().primaryKey(),
  userUid: text('user_uid').notNull(),
  title: text('title').notNull(),
  thesisSummary: text('thesis_summary'),
  domainTag: text('domain_tag').default('AI与世界模型').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const notebookItems = pgTable('notebook_items', {
  guestImportKey: text('guest_import_key').unique(),
  id: uuid('id').defaultRandom().primaryKey(),
  notebookId: uuid('notebook_id')
    .references(() => researchNotebooks.id, { onDelete: 'cascade' })
    .notNull(),
  userUid: text('user_uid').notNull(),
  itemType: text('item_type').notNull(), // 'viewpoint' | 'roundtable' | 'chat' | 'bridge' | 'custom_note'
  viewpointId: uuid('viewpoint_id').references(() => atomicViewpoints.id, {
    onDelete: 'set null',
  }),
  title: text('title').notNull(),
  excerpt: text('excerpt').notNull(),
  personalNote: text('personal_note'),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const paperProductBridges = pgTable('paper_product_bridges', {
  id: uuid('id').defaultRandom().primaryKey(),
  themeTitle: text('theme_title').notNull().unique(),
  domainTag: text('domain_tag').notNull(),
  stage: text('stage').notNull(), // 'theoretical' | 'prototype' | 'early_capex' | 'mass_deployment'
  estimatedLagMonths: integer('estimated_lag_months').notNull(),
  paperViewpointId: uuid('paper_viewpoint_id')
    .references(() => atomicViewpoints.id, { onDelete: 'cascade' })
    .notNull(),
  industryViewpointIds: text('industry_viewpoint_ids').array().default([]).notNull(),
  translationMechanism: text('translation_mechanism').notNull(),
  commercialSignal: text('commercial_signal').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const leadersRelations = relations(leaders, ({ many }) => ({
  rawContents: many(rawContents),
  viewpoints: many(atomicViewpoints),
  chatMessages: many(leaderChatMessages),
}));

export const rawContentsRelations = relations(rawContents, ({ one, many }) => ({
  leader: one(leaders, {
    fields: [rawContents.leaderId],
    references: [leaders.id],
  }),
  viewpoints: many(atomicViewpoints),
}));

export const atomicViewpointsRelations = relations(atomicViewpoints, ({ one }) => ({
  leader: one(leaders, {
    fields: [atomicViewpoints.leaderId],
    references: [leaders.id],
  }),
  rawContent: one(rawContents, {
    fields: [atomicViewpoints.rawContentId],
    references: [rawContents.id],
  }),
}));

export const leaderChatMessagesRelations = relations(leaderChatMessages, ({ one }) => ({
  leader: one(leaders, {
    fields: [leaderChatMessages.leaderId],
    references: [leaders.id],
  }),
}));

export const researchNotebooksRelations = relations(researchNotebooks, ({ many }) => ({
  items: many(notebookItems),
}));

export const notebookItemsRelations = relations(notebookItems, ({ one }) => ({
  notebook: one(researchNotebooks, {
    fields: [notebookItems.notebookId],
    references: [researchNotebooks.id],
  }),
  viewpoint: one(atomicViewpoints, {
    fields: [notebookItems.viewpointId],
    references: [atomicViewpoints.id],
  }),
}));

export const paperProductBridgesRelations = relations(paperProductBridges, ({ one }) => ({
  paperViewpoint: one(atomicViewpoints, {
    fields: [paperProductBridges.paperViewpointId],
    references: [atomicViewpoints.id],
  }),
}));
