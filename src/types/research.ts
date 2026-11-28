import type { CoreValueItem, LeaderSkillConfig, SynthesisPoint } from '../db/schema.ts';
import type { DomainTag, PlatformType, TimeHorizon, ViewpointType } from '../lib/constants.ts';

export type {
  CoreValueItem,
  LeaderSkillConfig,
  SynthesisPoint,
  DomainTag,
  PlatformType,
  TimeHorizon,
  ViewpointType,
};

export interface LeaderRecord {
  id: string;
  name: string;
  nameCn: string | null;
  title: string;
  company: string;
  category: string;
  avatarInitials: string;
  avatarTone: string;
  xHandle: string | null;
  youtubeKeywords: string[];
  coreValues: CoreValueItem[];
  skillConfig: LeaderSkillConfig;
  viewpointCount?: number;
  latestPublishedAt?: string | null;
}

export interface LeaderChatMessageRecord {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  skillName: string | null;
  citations: Array<{
    index: number;
    viewpoint: ViewpointRecord;
  }>;
  createdAt: string;
}

export interface ViewpointRecord {
  id: string;
  leaderId: string;
  rawContentId: string | null;
  summary: string;
  evidenceQuote: string;
  evidenceTranslation: string | null;
  videoTimestampSec: number | null;
  viewpointType: ViewpointType;
  domainTag: DomainTag;
  timeHorizon: TimeHorizon;
  targetYear: number | null;
  reasoningPremise: string | null;
  publishedAt: string;
  leader: {
    id: string;
    name: string;
    nameCn: string | null;
    title: string;
    company: string;
    avatarInitials: string;
    avatarTone: string;
    xHandle: string | null;
  };
  source: {
    id: string;
    platform: PlatformType;
    sourceUrl: string;
    title: string | null;
    rawText: string;
  } | null;
}

export interface HorizonMatrixResponse {
  timeHorizon: '3y' | '5y' | '10y';
  targetYearLabel: number;
  leaders: LeaderRecord[];
  domains: DomainTag[];
  cells: Record<string, Record<string, ViewpointRecord[]>>; // domain -> leaderId -> viewpoints
  synthesis: {
    consensus: SynthesisPoint[];
    divergence: SynthesisPoint[];
    updatedAt: string | null;
  };
}

export interface LeaderProfileResponse {
  leader: LeaderRecord;
  roadmap: {
    '3y': ViewpointRecord[];
    '5y': ViewpointRecord[];
    '10y': ViewpointRecord[];
  };
  evolutionByDomain: Record<
    string,
    Array<{
      year: number;
      viewpoints: ViewpointRecord[];
    }>
  >;
  allViewpoints: ViewpointRecord[];
}

export interface PkComparisonResponse {
  domainTag: DomainTag | 'all';
  leaderA: LeaderRecord;
  leaderB: LeaderRecord;
  viewpointsA: ViewpointRecord[];
  viewpointsB: ViewpointRecord[];
}

export interface RagQueryResponse {
  question: string;
  answer: string;
  keyTakeaways: string[];
  citations: Array<{
    index: number;
    score: number;
    viewpoint: ViewpointRecord;
  }>;
}
