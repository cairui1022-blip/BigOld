import type { ForecastTimeline } from '../lib/forecastTimeline.ts';
import type { DateDetails } from '../lib/viewpointDates.ts';
import type { CoreValueItem, LeaderSkillConfig, SynthesisPoint } from '../db/schema.ts';
import type {
  BridgeStage,
  DomainTag,
  MatrixHorizon,
  NotebookItemType,
  PlatformType,
  TimeHorizon,
  VerificationStatus,
  ViewpointType,
} from '../lib/constants.ts';

export type {
  CoreValueItem,
  LeaderSkillConfig,
  SynthesisPoint,
  BridgeStage,
  DomainTag,
  MatrixHorizon,
  NotebookItemType,
  PlatformType,
  TimeHorizon,
  VerificationStatus,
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
  avatarUrl: string | null;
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

export interface RoundtableLeaderReply {
  leader: {
    id: string;
    name: string;
    nameCn: string | null;
    company: string;
    title: string;
    avatarInitials: string;
    avatarTone: string;
    avatarUrl: string | null;
  };
  skillName: string;
  reply: string;
  citations: Array<{
    index: number;
    viewpoint: ViewpointRecord;
  }>;
}

export interface RoundtableResponse {
  prompt: string;
  createdAt: string;
  replies: RoundtableLeaderReply[];
  synthesis: {
    sharedBlindSpots: string[];
    consensusPoints: string[];
    coreDivergences: string[];
    actionableNextStep: string;
  };
}

export interface ViewpointRecord {
  id: string;
  leaderId: string;
  rawContentId: string | null;
  summary: string;
  evidenceQuote: string;
  evidenceTranslation: string | null;
  videoTimestampSec: number | null;
  screenshotUrl: string | null;
  sourceCitation: string | null;
  viewpointType: ViewpointType;
  domainTag: DomainTag;
  timeHorizon: TimeHorizon;
  targetYear: number | null;
  reasoningPremise: string | null;
  verificationStatus: VerificationStatus;
  verificationNote: string | null;
  verificationEvidenceUrl: string | null;
  verifiedAt: string | null;
  createdAt: string;
  publishedAt: string;
  sourceDateVerified: boolean;
  sourcePublishedDate: string | null;
  dateDetails?: DateDetails | null;
  leader: {
    id: string;
    name: string;
    nameCn: string | null;
    title: string;
    company: string;
    avatarInitials: string;
    avatarTone: string;
    avatarUrl: string | null;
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
  timeHorizon: MatrixHorizon;
  timeline: ForecastTimeline;
  targetLabel: string;
  leaders: LeaderRecord[];
  domains: DomainTag[];
  cells: Record<string, Record<string, ViewpointRecord[]>>;
  synthesis: {
    consensus: SynthesisPoint[];
    divergence: SynthesisPoint[];
    updatedAt: string | null;
  };
}

export interface TrackRecordSummary {
  totalCalibrated: number;
  fulfilled: number;
  partiallyMet: number;
  delayed: number;
  falsified: number;
  pending: number;
  calibratedViewpoints: ViewpointRecord[];
}

export interface LeaderBiographyItem {
  period: string;
  description: string;
  source: { label: string; url: string };
}

export interface LeaderBiography {
  career: LeaderBiographyItem[];
  achievements: LeaderBiographyItem[];
}

export type LeaderPortraitCredit =
  | { kind: 'photo'; author: string; license: string; url: string }
  | { kind: 'illustration'; referenceUrl?: string };

export interface LeaderProfileResponse {
  leader: LeaderRecord;
  biography: LeaderBiography | null;
  portraitCredit: LeaderPortraitCredit | null;
  forecastTimeline: ForecastTimeline;
  roadmap: {
    '1m': ViewpointRecord[];
    '3m': ViewpointRecord[];
    '6m': ViewpointRecord[];
    '9m': ViewpointRecord[];
    '12m': ViewpointRecord[];
    '1y': ViewpointRecord[];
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
  trackRecord: TrackRecordSummary;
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

export interface WatchlistConfig {
  leaderIds: string[];
  domains: DomainTag[];
  persisted: boolean;
  updatedAt: string | null;
}

export type PersonCoverage = {
  id: string;
  name: string;
  nameCn: string | null;
  category: string;
  viewpoints: number;
  recentVerified: number;
  independentSources: number;
  platforms: PlatformType[];
  latestPublishedDate: string | null;
};

export type CoverageResponse = {
  from: string;
  through: string;
  people: PersonCoverage[];
};

export interface WeeklyDigestResponse {
  generatedAt: string;
  scopeSummary: string;
  windowStart: string;
  timeZone: string;
  backfilled: ViewpointRecord[];
  backfilledTotal: number;
  basicSummary: string;
  aiAvailable: boolean;
  headline: string;
  attitudeShifts: Array<{
    leaderId: string;
    leaderName: string;
    domainTag: DomainTag;
    earlierYear: number;
    laterYear: number;
    earlierViewpointId: string;
    earlierSummary: string;
    laterSummary: string;
    shiftAnalysis: string;
    viewpointId: string;
  }>;
  convergenceSignals: Array<{
    domainTag: DomainTag;
    signalTitle: string;
    detail: string;
    leaders: string[];
    viewpointIds: string[];
  }>;
  watchlistHighlights: ViewpointRecord[];
  aiExecutiveSummary: string | null;
}

export interface NotebookItemRecord {
  id: string;
  notebookId: string;
  itemType: NotebookItemType;
  viewpointId: string | null;
  title: string;
  excerpt: string;
  personalNote: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  viewpoint: ViewpointRecord | null;
}

export interface NotebookTracking {
  since: string;
  leaderIds: string[];
  domains: DomainTag[];
  keyword: string;
}
export interface ResearchNotebookRecord {
  tracking?: NotebookTracking | null;
  readIds?: string[];
  id: string;
  title: string;
  thesisSummary: string | null;
  domainTag: DomainTag;
  createdAt: string;
  updatedAt: string;
  items: NotebookItemRecord[];
}

export interface PaperProductBridgeRecord {
  id: string;
  themeTitle: string;
  domainTag: DomainTag;
  stage: BridgeStage;
  estimatedLagMonths: number;
  translationMechanism: string;
  commercialSignal: string;
  paperViewpoint: ViewpointRecord;
  industryViewpoints: ViewpointRecord[];
}
