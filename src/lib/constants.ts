export const DOMAIN_TAGS = [
  'AI与世界模型',
  '能源',
  '具身智能',
  '软件',
  '生活',
  '就业',
  '半导体与算力基础设施',
  '电力与电网',
  '汽车与自动驾驶',
  '金融与资本配置',
  '公共政策与治理',
  '医药与生命科学',
  '工业制造与物流',
] as const;

export type DomainTag = (typeof DOMAIN_TAGS)[number];

export const LEADER_CATEGORIES = [
  'AI与世界模型',
  '前沿科研与学术',
  '算力与科技巨头',
  '具身智能与硬件',
  '能源与基础设施',
  '智能汽车与消费制造',
  '金融投资与宏观',
  '电商互联网与云',
  '公共政策与治理',
  '医药与生命科学',
  '工业制造与物流',
] as const;

export type LeaderCategory = (typeof LEADER_CATEGORIES)[number];

export const VIEWPOINT_TYPES = ['value', 'prediction', 'judgment'] as const;
export type ViewpointType = (typeof VIEWPOINT_TYPES)[number];

export const SHORT_TERM_HORIZONS = ['1m', '3m', '6m', '9m', '12m'] as const;
export type ShortTermHorizon = (typeof SHORT_TERM_HORIZONS)[number];

export const LONG_TERM_HORIZONS = ['1y', '3y', '5y', '10y'] as const;
export type LongTermHorizon = (typeof LONG_TERM_HORIZONS)[number];

export const MATRIX_HORIZONS = [
  ...SHORT_TERM_HORIZONS,
  ...LONG_TERM_HORIZONS,
] as const;
export type MatrixHorizon = (typeof MATRIX_HORIZONS)[number];

export const TIME_HORIZONS = [
  ...SHORT_TERM_HORIZONS,
  ...LONG_TERM_HORIZONS,
  'none',
] as const;
export type TimeHorizon = (typeof TIME_HORIZONS)[number];

export const PLATFORMS = ['x', 'social', 'youtube', 'paper', 'podcast', 'interview', 'filing', 'news', 'manual'] as const;
export type PlatformType = (typeof PLATFORMS)[number];

export const VERIFICATION_STATUSES = [
  'pending',
  'fulfilled',
  'partially_met',
  'delayed',
  'falsified',
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const BRIDGE_STAGES = [
  'theoretical',
  'prototype',
  'early_capex',
  'mass_deployment',
] as const;
export type BridgeStage = (typeof BRIDGE_STAGES)[number];

export const NOTEBOOK_ITEM_TYPES = [
  'viewpoint',
  'roundtable',
  'chat',
  'bridge',
  'custom_note',
] as const;
export type NotebookItemType = (typeof NOTEBOOK_ITEM_TYPES)[number];
