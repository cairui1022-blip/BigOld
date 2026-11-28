import { relations } from 'drizzle-orm';
import {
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
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const leaders = pgTable('leaders', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  nameCn: text('name_cn'),
  title: text('title').notNull(),
  company: text('company').notNull(),
  category: text('category').notNull(), // 'AI与世界模型' | '算力与科技巨头' | '具身智能与硬件' | '能源与基础设施'
  avatarInitials: text('avatar_initials').notNull(),
  avatarTone: text('avatar_tone').notNull(),
  xHandle: text('x_handle'),
  youtubeKeywords: text('youtube_keywords').array().default([]).notNull(),
  coreValues: jsonb('core_values').$type<CoreValueItem[]>().default([]).notNull(),
  skillConfig: jsonb('skill_config').$type<LeaderSkillConfig | null>(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const rawContents = pgTable('raw_contents', {
  id: uuid('id').defaultRandom().primaryKey(),
  leaderId: uuid('leader_id')
    .references(() => leaders.id, { onDelete: 'cascade' })
    .notNull(),
  platform: text('platform').notNull(), // 'x' | 'youtube' | 'news' | 'manual'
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
  viewpointType: text('viewpoint_type').notNull(), // 'value' | 'prediction' | 'judgment'
  domainTag: text('domain_tag').notNull(), // 'AI与世界模型' | '能源' | '具身智能' | '软件' | '生活' | '就业'
  timeHorizon: text('time_horizon').notNull(), // '3y' | '5y' | '10y' | 'none'
  targetYear: integer('target_year'),
  reasoningPremise: text('reasoning_premise'),
  embedding: jsonb('embedding').$type<number[]>(),
  publishedAt: timestamp('published_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const horizonSyntheses = pgTable('horizon_syntheses', {
  id: serial('id').primaryKey(),
  timeHorizon: text('time_horizon').notNull(), // '3y' | '5y' | '10y'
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
