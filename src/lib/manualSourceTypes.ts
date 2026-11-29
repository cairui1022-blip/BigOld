import type { DomainTag, PlatformType } from './constants.ts';

export const MAX_SOURCE_TEXT = 40000;
export const MAX_SOURCE_VIDEO = 12 * 1024 * 1024;
export const SOURCE_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'] as const;

export type SourceQuote = {
  leaderName: string;
  speakerLabel?: string;
  summary: string;
  evidenceQuote: string;
  videoTimestampSec: number | null;
  domainTag: DomainTag | '';
};

export type ManualSourceDraft = {
  sourceUrl: string;
  sourceTitle: string;
  platform: PlatformType;
  publishedAt: string;
  rawText: string;
  suggestedLeader: string;
  quotes: SourceQuote[];
  notice?: string;
};
