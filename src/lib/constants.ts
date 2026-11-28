export const DOMAIN_TAGS = [
  'AI与世界模型',
  '能源',
  '具身智能',
  '软件',
  '生活',
  '就业',
] as const;

export type DomainTag = (typeof DOMAIN_TAGS)[number];

export const VIEWPOINT_TYPES = ['value', 'prediction', 'judgment'] as const;
export type ViewpointType = (typeof VIEWPOINT_TYPES)[number];

export const TIME_HORIZONS = ['3y', '5y', '10y', 'none'] as const;
export type TimeHorizon = (typeof TIME_HORIZONS)[number];

export const PLATFORMS = ['x', 'youtube', 'news', 'manual'] as const;
export type PlatformType = (typeof PLATFORMS)[number];
