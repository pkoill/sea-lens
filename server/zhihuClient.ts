import { config, isOAuthConfigured } from './config.js';
import type { QuotaItem } from '../shared/types.js';

const DEVELOPER_BASE = 'https://developer.zhihu.com';
const OPENAPI_BASE = 'https://openapi.zhihu.com';

export class ZhihuApiError extends Error {
  readonly code: number | string;
  readonly httpStatus: number;
  readonly isQuotaOrRateLimit: boolean;

  constructor(message: string, code: number | string, httpStatus: number) {
    super(message);
    this.name = 'ZhihuApiError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.isQuotaOrRateLimit = code === 30001 || code === 30002 || httpStatus === 429;
  }
}

export interface ZhihuSearchRawItem {
  Title: string;
  ContentType: string;
  ContentID: string;
  ContentText: string;
  Url: string;
  CommentCount: number;
  VoteUpCount: number;
  AuthorName: string;
  AuthorAvatar: string;
  AuthorBadge: string;
  AuthorBadgeText: string;
  EditTime: number;
  CommentInfoList?: Array<{ Content: string }>;
  AuthorityLevel?: string;
  RankingScore?: number;
}

export interface ZhihuHotRawItem {
  Title: string;
  Url: string;
  ThumbnailUrl: string;
  Summary: string;
}

export interface ZhihuQuestionAnswerItem {
  ContentType: string;
  ContentToken: string;
  Url: string;
  Summary: string;
}

export interface ZhihuOAuthTokenResult {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

export interface ZhihuOAuthUserProfile {
  uid: string;
  hashId: string;
  fullname: string;
  gender: string;
  headline: string;
  description: string;
  avatarPath: string;
  url: string;
}

function buildBearerHeaders(extra?: Record<string, string>): Record<string, string> {
  if (!config.zhihuAccessSecret) {
    throw new ZhihuApiError('服务端未配置 ZHIHU_ACCESS_SECRET', 20001, 401);
  }
  return {
    Authorization: `Bearer ${config.zhihuAccessSecret}`,
    'X-Request-Timestamp': String(Math.floor(Date.now() / 1000)),
    'Content-Type': 'application/json',
    ...extra,
  };
}

/**
 * 无损保留大整数 uid（int64 可能超过 JS Number.MAX_SAFE_INTEGER）
 */
function parseJsonWithSafeUid(rawText: string): Record<string, unknown> {
  const safeText = rawText.replace(/"uid"\s*:\s*(\d{15,})/g, '"uid":"$1"');
  return JSON.parse(safeText) as Record<string, unknown>;
}

async function requestDeveloperApi<T>(
  pathWithQuery: string,
  options?: { method?: 'GET' | 'POST'; body?: unknown; oauthToken?: string; timeoutMs?: number }
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options?.timeoutMs ?? 15000);

  try {
    const extraHeaders: Record<string, string> = {};
    if (options?.oauthToken) {
      extraHeaders['X-OAuth-Token'] = options.oauthToken;
    }

    const res = await fetch(`${DEVELOPER_BASE}${pathWithQuery}`, {
      method: options?.method ?? 'GET',
      headers: buildBearerHeaders(extraHeaders),
      body: options?.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const text = await res.text();
    let json: { Code?: number; Message?: string; Data?: T; error?: { message?: string; code?: string } };
    try {
      json = JSON.parse(text);
    } catch {
      throw new ZhihuApiError(`知乎接口返回非 JSON 内容 (HTTP ${res.status})`, 'INVALID_JSON', res.status);
    }

    if (!res.ok) {
      const msg = json?.Message || json?.error?.message || `HTTP ${res.status}`;
      const code = json?.Code ?? json?.error?.code ?? res.status;
      throw new ZhihuApiError(msg, code, res.status);
    }

    if (typeof json.Code === 'number' && json.Code !== 0) {
      throw new ZhihuApiError(json.Message || `知乎接口错误码 ${json.Code}`, json.Code, res.status);
    }

    return json.Data as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchGlobalSearch(
  query: string,
  count = 6,
  options?: { filter?: string; searchDB?: 'all' | 'realtime' | 'static' }
): Promise<ZhihuSearchRawItem[]> {
  const params = new URLSearchParams({
    Query: query,
    Count: String(Math.min(Math.max(count, 1), 20)),
  });
  if (options?.filter) params.set('Filter', options.filter);
  if (options?.searchDB) params.set('SearchDB', options.searchDB);

  const data = await requestDeveloperApi<{ HasMore: boolean; Items?: ZhihuSearchRawItem[] }>(
    `/api/v1/content/global_search?${params.toString()}`
  );
  return data?.Items ?? [];
}

export async function fetchZhihuSearch(query: string, count = 6): Promise<ZhihuSearchRawItem[]> {
  const params = new URLSearchParams({
    Query: query,
    Count: String(Math.min(Math.max(count, 1), 10)),
  });

  const data = await requestDeveloperApi<{ HasMore: boolean; Items?: ZhihuSearchRawItem[] }>(
    `/api/v1/content/zhihu_search?${params.toString()}`
  );
  return data?.Items ?? [];
}

export async function fetchHotList(limit = 15): Promise<ZhihuHotRawItem[]> {
  const params = new URLSearchParams({
    Limit: String(Math.min(Math.max(limit, 1), 30)),
  });
  const data = await requestDeveloperApi<{ Total: number; Items?: ZhihuHotRawItem[] }>(
    `/api/v1/content/hot_list?${params.toString()}`
  );
  return data?.Items ?? [];
}

export async function fetchQuestionAnswers(
  questionUrl: string,
  limit = 10
): Promise<ZhihuQuestionAnswerItem[]> {
  const params = new URLSearchParams({
    QuestionUrl: questionUrl,
    Offset: '0',
    Limit: String(Math.min(Math.max(limit, 1), 50)),
  });
  const data = await requestDeveloperApi<{ Items?: ZhihuQuestionAnswerItem[] }>(
    `/api/v1/content/question_answers?${params.toString()}`
  );
  return data?.Items ?? [];
}

export async function fetchQuotas(): Promise<QuotaItem[]> {
  if (!config.zhihuAccessSecret) return [];
  const data = await requestDeveloperApi<QuotaItem[]>('/api/v1/quota');
  return Array.isArray(data) ? data : [];
}

export async function callZhidaCompletion(
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  model: 'zhida-fast-1p5' | 'zhida-thinking-1p5' | 'zhida-agent' = 'zhida-fast-1p5'
): Promise<{ content: string; reasoning?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 35000);
  try {
    const res = await fetch(`${DEVELOPER_BASE}/v1/chat/completions`, {
      method: 'POST',
      headers: buildBearerHeaders(),
      body: JSON.stringify({ model, messages, stream: false }),
      signal: controller.signal,
    });
    const text = await res.text();
    const json = JSON.parse(text) as {
      choices?: Array<{ message?: { content?: string; reasoning_content?: string } }>;
      error?: { message?: string; code?: string };
      Code?: number;
      Message?: string;
    };
    if (!res.ok || json.error || (typeof json.Code === 'number' && json.Code !== 0)) {
      throw new ZhihuApiError(
        json.error?.message || json.Message || `直答调用失败 (HTTP ${res.status})`,
        json.error?.code || json.Code || res.status,
        res.status
      );
    }
    const msg = json.choices?.[0]?.message;
    if (!msg?.content) {
      throw new ZhihuApiError('直答返回空内容', 'EMPTY_COMPLETION', res.status);
    }
    return { content: msg.content, reasoning: msg.reasoning_content };
  } finally {
    clearTimeout(timer);
  }
}

export function buildZhihuAuthorizeUrl(): string {
  if (!isOAuthConfigured()) {
    throw new ZhihuApiError('尚未配置知乎黑客松 OAuth 应用凭证（App ID / App Key）', 'OAUTH_NOT_CONFIGURED', 503);
  }
  const params = new URLSearchParams({
    redirect_uri: config.zhihuOAuthRedirectUri,
    app_id: config.zhihuOAuthAppId,
    response_type: 'code',
  });
  return `${OPENAPI_BASE}/authorize?${params.toString()}`;
}

export async function exchangeZhihuOAuthCode(authorizationCode: string): Promise<ZhihuOAuthTokenResult> {
  if (!isOAuthConfigured()) {
    throw new ZhihuApiError('尚未配置知乎黑客松 OAuth 应用凭证', 'OAUTH_NOT_CONFIGURED', 503);
  }
  const form = new URLSearchParams({
    app_id: config.zhihuOAuthAppId,
    app_key: config.zhihuOAuthAppKey,
    grant_type: 'authorization_code',
    redirect_uri: config.zhihuOAuthRedirectUri,
    code: authorizationCode,
  });

  const res = await fetch(`${OPENAPI_BASE}/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });

  const text = await res.text();
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new ZhihuApiError(`OAuth 换取 Token 返回非 JSON (HTTP ${res.status})`, 'OAUTH_INVALID_JSON', res.status);
  }

  // 知乎实测兼容：code: 20000 表示成功，优先检查 access_token 是否存在
  const payload = (typeof json.data === 'object' && json.data !== null ? json.data : json) as Record<
    string,
    unknown
  >;
  const accessToken = typeof payload.access_token === 'string' ? payload.access_token : '';
  if (!res.ok || !accessToken) {
    const errMsg =
      (typeof json.message === 'string' && json.message) ||
      (typeof json.msg === 'string' && json.msg) ||
      `OAuth 换取 Token 失败 (HTTP ${res.status})`;
    throw new ZhihuApiError(errMsg, String(json.code ?? res.status), res.status);
  }

  return {
    accessToken,
    tokenType: typeof payload.token_type === 'string' ? payload.token_type : 'Bearer',
    expiresIn: typeof payload.expires_in === 'number' ? payload.expires_in : 3600,
  };
}

export async function fetchZhihuOAuthUserProfile(oauthAccessToken: string): Promise<ZhihuOAuthUserProfile> {
  const tryExtractProfile = (rawText: string): ZhihuOAuthUserProfile | null => {
    try {
      const json = parseJsonWithSafeUid(rawText);
      const candidate = (
        typeof json.data === 'object' && json.data !== null && !Array.isArray(json.data)
          ? json.data
          : typeof json.Data === 'object' && json.Data !== null && !Array.isArray(json.Data)
            ? json.Data
            : typeof json.user === 'object' && json.user !== null && !Array.isArray(json.user)
              ? json.user
              : json
      ) as Record<string, unknown>;

      const uid = candidate.uid !== undefined && candidate.uid !== null ? String(candidate.uid) : '';
      const hashId =
        (typeof candidate.hash_id === 'string' && candidate.hash_id) ||
        (typeof candidate.UrlToken === 'string' && candidate.UrlToken) ||
        '';
      const fullname =
        (typeof candidate.fullname === 'string' && candidate.fullname) ||
        (typeof candidate.Fullname === 'string' && candidate.Fullname) ||
        (typeof candidate.name === 'string' && candidate.name) ||
        '';

      if (!uid && !hashId && !fullname) return null;

      return {
        uid: uid || hashId || `zhihu-${Date.now()}`,
        hashId,
        fullname: fullname || '知乎授权用户',
        gender: typeof candidate.gender === 'string' ? candidate.gender : 'unknown',
        headline:
          (typeof candidate.headline === 'string' && candidate.headline) ||
          (typeof candidate.Headline === 'string' && candidate.Headline) ||
          '',
        description: typeof candidate.description === 'string' ? candidate.description : '',
        avatarPath:
          (typeof candidate.avatar_path === 'string' && candidate.avatar_path) ||
          (typeof candidate.avatar_url === 'string' && candidate.avatar_url) ||
          (typeof candidate.AvatarUrl === 'string' && candidate.AvatarUrl) ||
          '',
        url:
          (typeof candidate.url === 'string' && candidate.url) ||
          (typeof candidate.Url === 'string' && candidate.Url) ||
          '',
      };
    } catch {
      return null;
    }
  };

  // 路径 1：按 hackathon-user-profile-api.md 使用 Bearer OAuth Token
  try {
    const res1 = await fetch(`${OPENAPI_BASE}/user`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${oauthAccessToken}` },
    });
    if (res1.ok) {
      const parsed1 = tryExtractProfile(await res1.text());
      if (parsed1) return parsed1;
    }
  } catch {
    // 继续尝试路径 2
  }

  // 路径 2：兼容官方 hello-world-oauth 示例（Access Secret + X-OAuth-Token）
  if (config.zhihuAccessSecret) {
    try {
      const res2 = await fetch(`${OPENAPI_BASE}/user`, {
        method: 'GET',
        headers: buildBearerHeaders({ 'X-OAuth-Token': oauthAccessToken }),
      });
      if (res2.ok) {
        const parsed2 = tryExtractProfile(await res2.text());
        if (parsed2) return parsed2;
      }
    } catch {
      // 回退至已验证有效的 OAuth Token 基础身份
    }
  }

  // 路径 3：只要 /access_token 已成功颁发有效 OAuth Token，不因 /user 资料字段差异阻断登录及后续关注/收藏读取
  return {
    uid: `zhihu-oauth-${Date.now()}`,
    hashId: '',
    fullname: '知乎已授权用户',
    gender: 'unknown',
    headline: '已通过知乎黑客松 OAuth 授权连接',
    description: '',
    avatarPath: '',
    url: '',
  };
}

export interface UserFolloweeRaw {
  Fullname: string;
  UrlToken: string;
  Url: string;
  AvatarUrl: string;
  Headline: string;
  FollowerCount: number;
}

export interface UserCollectionRaw {
  ContentType: string;
  Url: string;
  LikeCount: number;
  Title: string;
  Summary: string;
}

export interface UserFavlistRaw {
  UrlToken: number;
  Url: string;
  Title: string;
  Description: string;
  IsPublic: boolean;
}

export async function fetchAuthorizedUserData(oauthAccessToken: string): Promise<{
  followees: UserFolloweeRaw[];
  favlists: UserFavlistRaw[];
  collections: UserCollectionRaw[];
  contentsCount: number;
}> {
  const [followeesRes, favlistsRes, collectionsRes, contentsRes] = await Promise.allSettled([
    requestDeveloperApi<{ Items?: UserFolloweeRaw[] }>('/api/v1/user/followees?Limit=30', {
      oauthToken: oauthAccessToken,
    }),
    requestDeveloperApi<{ Items?: UserFavlistRaw[] }>('/api/v1/user/favlists?Limit=20', {
      oauthToken: oauthAccessToken,
    }),
    requestDeveloperApi<{ Items?: UserCollectionRaw[] }>('/api/v1/user/collections?Limit=20', {
      oauthToken: oauthAccessToken,
    }),
    requestDeveloperApi<{ Items?: unknown[]; Paging?: { Totals?: number } }>(
      '/api/v1/user/contents?ContentType=all&Limit=10',
      { oauthToken: oauthAccessToken }
    ),
  ]);

  // 若全部因为鉴权失败则显式抛错，绝不静默切换为 Access Secret 本人数据
  const rejectedAuth = [followeesRes, favlistsRes, collectionsRes, contentsRes].find(
    (r) => r.status === 'rejected' && r.reason instanceof ZhihuApiError && r.reason.code === 20001
  );
  if (rejectedAuth && rejectedAuth.status === 'rejected') {
    throw rejectedAuth.reason;
  }

  return {
    followees: followeesRes.status === 'fulfilled' ? followeesRes.value?.Items ?? [] : [],
    favlists: favlistsRes.status === 'fulfilled' ? favlistsRes.value?.Items ?? [] : [],
    collections: collectionsRes.status === 'fulfilled' ? collectionsRes.value?.Items ?? [] : [],
    contentsCount:
      contentsRes.status === 'fulfilled'
        ? contentsRes.value?.Paging?.Totals ?? contentsRes.value?.Items?.length ?? 0
        : 0,
  };
}
