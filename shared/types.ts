export type AnalysisMode = 'market' | 'inquiry';

export type TargetRegion = 'us_eu' | 'sea' | 'gba_hk' | 'mea_latam';

export type RiskLevel = 'low' | 'medium' | 'high';

export type SignalStatus = 'green' | 'amber' | 'red';

export type DataSourceKind = 'live_api' | 'cached_api' | 'preset_demo';

export type EngineModeKind = 'llm_enhanced' | 'zhida_ai' | 'rule_synthesizer';

export interface RadarDimension {
  key: 'compliance' | 'margin' | 'returns' | 'localization' | 'insider';
  label: string;
  /** 0-100 越低代表风险越高，越高代表越顺畅 */
  score: number;
  riskLevel: RiskLevel;
  rationale: string;
}

export interface EvidenceItem {
  id: string;
  source: 'global' | 'zhihu' | 'question_answer';
  title: string;
  summary: string;
  url: string;
  authorName?: string;
  authorAvatar?: string;
  authorBadge?: string;
  voteUpCount?: number;
  commentCount?: number;
  authorityLevel?: string;
  editTime?: number;
  featuredComments?: string[];
  stance: 'opportunity' | 'warning' | 'fact';
}

export interface ConfrontationPoint {
  id: string;
  topic: string;
  globalClaim: string;
  zhihuReality: string;
  verdict: 'conflict' | 'verified' | 'caution';
  verdictLabel: string;
  advice: string;
  globalRefUrl?: string;
  zhihuRefUrl?: string;
}

export interface DraftVariant {
  tone: 'western_pro' | 'gba_concise' | 'sea_direct';
  toneLabel: string;
  subject: string;
  body: string;
  strategyNotes: string[];
}

export interface ChecklistItem {
  id: string;
  category: string;
  title: string;
  detail: string;
  priority: 'must' | 'recommended';
}

export interface InquiryAuditDetail {
  authenticityScore: number;
  buyerProfile: string;
  suspiciousSignals: string[];
  verificationQuestions: string[];
  paymentGuardrail: string;
}

export interface AnalysisReport {
  id: string;
  presetKey?: string;
  mode: AnalysisMode;
  region: TargetRegion;
  regionLabel: string;
  query: string;
  createdAt: string;
  dataSource: DataSourceKind;
  engineMode: EngineModeKind;
  degradedNotice?: string;
  overallScore: number;
  signal: SignalStatus;
  headlineVerdict: string;
  veteranSummary: string;
  redFlags: string[];
  opportunities: string[];
  radar: RadarDimension[];
  confrontations: ConfrontationPoint[];
  globalEvidence: EvidenceItem[];
  zhihuEvidence: EvidenceItem[];
  drafts: DraftVariant[];
  checklist: ChecklistItem[];
  inquiryAudit?: InquiryAuditDetail;
}

export interface PresetSummary {
  key: string;
  mode: AnalysisMode;
  region: TargetRegion;
  regionLabel: string;
  label: string;
  query: string;
  tag: string;
}

export interface QuotaItem {
  APIID: string;
  APIName: string;
  TotalQuota: number;
  TotalUsed: number;
  RemainingQuota: number;
}

export interface SystemStatus {
  zhihuApiConfigured: boolean;
  oauthConfigured: boolean;
  llmConfigured: boolean;
  demoLoginEnabled: boolean;
  cacheEntries: number;
  quotas: QuotaItem[];
  quotaError?: string;
}

export interface AuthUser {
  uid: string;
  hashId?: string;
  fullname: string;
  headline: string;
  avatarPath: string;
  authType: 'zhihu_oauth' | 'demo_reviewer';
  isDemo: boolean;
}

export interface UserRadarDomain {
  domain: string;
  coverage: number;
  matchedCount: number;
  gapHint: string;
}

export interface UserRadarProfile {
  user: AuthUser;
  sourceMode: 'oauth_live' | 'demo_sample';
  notice?: string;
  followeeCount: number;
  favlistCount: number;
  collectionCount: number;
  contentCount: number;
  domains: UserRadarDomain[];
  topFollowees: Array<{
    fullname: string;
    headline: string;
    url: string;
    followerCount: number;
  }>;
  recentCollections: Array<{
    title: string;
    summary: string;
    url: string;
    likeCount: number;
  }>;
  blindSpots: Array<{
    title: string;
    reason: string;
    recommendedQuery: string;
    targetRegion: TargetRegion;
  }>;
}

export interface HotTopicItem {
  title: string;
  url: string;
  summary: string;
  thumbnailUrl?: string;
  exportAngle: string;
  suggestedRegion: TargetRegion;
}
