import crypto from 'node:crypto';
import type { AuthUser, TargetRegion, UserRadarDomain, UserRadarProfile } from '../shared/types.js';
import { config } from './config.js';
import {
  fetchAuthorizedUserData,
  type UserCollectionRaw,
  type UserFolloweeRaw,
} from './zhihuClient.js';

export interface SessionRecord {
  sessionId: string;
  user: AuthUser;
  oauthAccessToken?: string;
  expiresAt: number;
}

const sessions = new Map<string, SessionRecord>();

export const SESSION_COOKIE_NAME = 'sealens_sid';

export function createOAuthSession(
  user: AuthUser,
  oauthAccessToken: string,
  expiresInSec: number
): SessionRecord {
  const sessionId = crypto.randomBytes(24).toString('hex');
  const record: SessionRecord = {
    sessionId,
    user,
    oauthAccessToken,
    expiresAt: Date.now() + Math.max(expiresInSec, 300) * 1000,
  };
  sessions.set(sessionId, record);
  return record;
}

export function createDemoSession(): SessionRecord {
  const sessionId = crypto.randomBytes(24).toString('hex');
  const record: SessionRecord = {
    sessionId,
    user: {
      uid: 'demo-reviewer-2026',
      fullname: '湾区出海评委体验号',
      headline: '大湾区智能硬件与跨境贸易观察者（评审免登录体验态）',
      avatarPath: '',
      authType: 'demo_reviewer',
      isDemo: true,
    },
    expiresAt: Date.now() + 12 * 60 * 60 * 1000,
  };
  sessions.set(sessionId, record);
  return record;
}

export function getSession(sessionId?: string): SessionRecord | null {
  if (!sessionId) return null;
  const rec = sessions.get(sessionId);
  if (!rec) return null;
  if (Date.now() > rec.expiresAt) {
    sessions.delete(sessionId);
    return null;
  }
  return rec;
}

export function deleteSession(sessionId?: string): void {
  if (sessionId) sessions.delete(sessionId);
}

const RADAR_BUCKETS: Array<{
  domain: string;
  regex: RegExp;
  gapHint: string;
  recommendedQuery: string;
  targetRegion: TargetRegion;
}> = [
  {
    domain: '供应链与硬件工程',
    regex: /(硬件|供应链|工厂|芯片|嵌入式|深圳|顺德|东莞|制造|电子|结构|开模|模具|电池)/i,
    gapHint: '建议补充关注珠三角硬件制造与结构工程师答主，预防公模品控与退货暗礁。',
    recommendedQuery: '深圳 智能硬件 供应链 开模 避坑',
    targetRegion: 'us_eu',
  },
  {
    domain: '跨境电商与流量增长',
    regex: /(跨境|亚马逊|amazon|shopify|独立站|tiktok|shopee|出海|广告|流量|品牌|dtc|众筹|kickstarter)/i,
    gapHint: '建议关注一线 DTC 独立站与 TikTok Shop 操盘手，摸清真实广告成本与转化模型。',
    recommendedQuery: '独立站 Kickstarter 硬件 众筹 冷启动',
    targetRegion: 'us_eu',
  },
  {
    domain: '海外合规与关税法务',
    regex: /(合规|认证|ce|fcc|fda|epr|关税|法务|商标|专利|tro|税务|海关|清关|安规)/i,
    gapHint: '这是最容易导致封店扣货的认知盲区，务必补齐欧盟 EPR、美标 UL/FCC 与专利检索知识。',
    recommendedQuery: '欧美 亚马逊 合规 认证 EPR 专利 TRO',
    targetRegion: 'us_eu',
  },
  {
    domain: '外贸实务与收款风控',
    regex: /(外贸|询盘|信用证|账期|中信保|货代|海运|清关|b2b|买家|外贸厂|收款|离岸)/i,
    gapHint: '接 B2B 大单前需补足外贸询盘背调、样品风控与收款账期底线意识。',
    recommendedQuery: '外贸 询盘 避坑 中信保 OA 账期',
    targetRegion: 'gba_hk',
  },
  {
    domain: '区域文化与新兴市场',
    regex: /(东南亚|泰国|马来|越南|印尼|中东|沙特|拉美|香港|粤港澳|本土化|海外生活)/i,
    gapHint: '开拓东南亚、港澳或中东市场前，需先了解当地气候、宗教、插头制式与消费分层。',
    recommendedQuery: '东南亚 消费分层 本土化 避坑',
    targetRegion: 'sea',
  },
];

function buildRadarFromItems(
  user: AuthUser,
  sourceMode: 'oauth_live' | 'demo_sample',
  followees: UserFolloweeRaw[],
  favlistCount: number,
  collections: UserCollectionRaw[],
  contentCount: number,
  notice?: string
): UserRadarProfile {
  const corpusItems = [
    ...followees.map((f) => `${f.Fullname} ${f.Headline}`),
    ...collections.map((c) => `${c.Title} ${c.Summary}`),
  ];

  const domains: UserRadarDomain[] = RADAR_BUCKETS.map((bucket) => {
    const matched = corpusItems.filter((text) => bucket.regex.test(text)).length;
    const coverage = Math.min(96, matched === 0 ? 12 : Math.round(28 + Math.min(matched, 8) * 8.5));
    return {
      domain: bucket.domain,
      coverage,
      matchedCount: matched,
      gapHint: bucket.gapHint,
    };
  });

  const sortedGaps = [...RADAR_BUCKETS]
    .map((b, idx) => ({ bucket: b, coverage: domains[idx].coverage }))
    .sort((a, b) => a.coverage - b.coverage)
    .slice(0, 3);

  return {
    user,
    sourceMode,
    notice,
    followeeCount: followees.length,
    favlistCount,
    collectionCount: collections.length,
    contentCount,
    domains,
    topFollowees: followees.slice(0, 6).map((f) => ({
      fullname: f.Fullname,
      headline: f.Headline || '知乎答主',
      url: f.Url,
      followerCount: f.FollowerCount || 0,
    })),
    recentCollections: collections.slice(0, 6).map((c) => ({
      title: c.Title,
      summary: (c.Summary || '').slice(0, 120),
      url: c.Url,
      likeCount: c.LikeCount || 0,
    })),
    blindSpots: sortedGaps.map(({ bucket, coverage }) => ({
      title: `${bucket.domain}（当前覆盖度 ${coverage}%）`,
      reason: bucket.gapHint,
      recommendedQuery: bucket.recommendedQuery,
      targetRegion: bucket.targetRegion,
    })),
  };
}

const DEMO_FOLLOWEES: UserFolloweeRaw[] = [
  {
    Fullname: '大湾区硬件出海实录',
    UrlToken: 'gba-hardware',
    Url: 'https://www.zhihu.com/',
    AvatarUrl: '',
    Headline: '深圳智能硬件研发 / 消费电子供应链与海外众筹复盘',
    FollowerCount: 48200,
  },
  {
    Fullname: '顺德小家电结构老陈',
    UrlToken: 'shunde-me',
    Url: 'https://www.zhihu.com/',
    AvatarUrl: '',
    Headline: '12 年小家电开模与品控经验，专注咖啡机与宠物电器',
    FollowerCount: 23500,
  },
  {
    Fullname: '出海品牌增长笔记',
    UrlToken: 'dtc-growth',
    Url: 'https://www.zhihu.com/',
    AvatarUrl: '',
    Headline: 'Shopify 独立站与 Kickstarter 硬件众筹操盘手',
    FollowerCount: 61900,
  },
  {
    Fullname: '嵌入式端侧 AI 研究所',
    UrlToken: 'edge-ai',
    Url: 'https://www.zhihu.com/',
    AvatarUrl: '',
    Headline: 'ESP32 / STM32 / 智能物联网产品落地',
    FollowerCount: 31800,
  },
];

const DEMO_COLLECTIONS: UserCollectionRaw[] = [
  {
    ContentType: 'answer',
    Url: 'https://www.zhihu.com/',
    LikeCount: 1580,
    Title: '深圳硬件团队第一次做 Kickstarter 众筹：从打样到交付的完整避坑复盘',
    Summary: '详解北美户外电子品类广告投放、KOC 寄样节奏与带电物流排期，避免资金链断裂。',
  },
  {
    ContentType: 'article',
    Url: 'https://www.zhihu.com/',
    LikeCount: 920,
    Title: '智能宠物硬件出海东南亚：防潮防蚁与低价分层打法拆解',
    Summary: '对比新加坡、马来西亚与泰国消费力差异，拆解一壳双板降低认证成本的工程方案。',
  },
  {
    ContentType: 'answer',
    Url: 'https://www.zhihu.com/',
    LikeCount: 640,
    Title: '大二工科生做硬件独立项目如何对接珠三角小批量 SMT 与开模供应链？',
    Summary: '分享 50-500 套小批量试产的 BOM 管控与模具成本评估要点。',
  },
];

export async function buildUserRadarProfile(session: SessionRecord): Promise<UserRadarProfile> {
  if (session.user.isDemo || !session.oauthAccessToken) {
    return buildRadarFromItems(
      session.user,
      'demo_sample',
      DEMO_FOLLOWEES,
      3,
      DEMO_COLLECTIONS,
      4,
      '当前处于评审演示账号模式（展示模拟关注与收藏样本）。接入真实知乎 OAuth 后，将实时读取授权用户的关注列表与收藏夹生成个人补盲雷达。'
    );
  }

  if (!config.zhihuAccessSecret) {
    return buildRadarFromItems(
      session.user,
      'oauth_live',
      [],
      0,
      [],
      0,
      '已完成知乎 OAuth 登录，但服务端未配置 ZHIHU_ACCESS_SECRET，暂无法调用用户关注与收藏接口。'
    );
  }

  const data = await fetchAuthorizedUserData(session.oauthAccessToken);
  return buildRadarFromItems(
    session.user,
    'oauth_live',
    data.followees,
    data.favlists.length,
    data.collections,
    data.contentsCount
  );
}
