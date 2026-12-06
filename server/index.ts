import express from 'express';
import cookieParser from 'cookie-parser';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import type { HotTopicItem, SystemStatus, TargetRegion } from '../shared/types.js';
import { config, isLlmConfigured, isOAuthConfigured, ROOT_DIR } from './config.js';
import { PersistentCache } from './cache.js';
import { FALLBACK_HOT_EXPORT_TOPICS, PRESET_LIST, PRESET_REPORTS } from './presets.js';
import { runExportAnalysis } from './analyzer.js';
import {
  SESSION_COOKIE_NAME,
  buildUserRadarProfile,
  createDemoSession,
  createOAuthSession,
  deleteSession,
  getSession,
} from './oauth.js';
import {
  ZhihuApiError,
  buildZhihuAuthorizeUrl,
  exchangeZhihuOAuthCode,
  fetchHotList,
  fetchQuotas,
  fetchZhihuOAuthUserProfile,
} from './zhihuClient.js';

const app = express();
const cache = new PersistentCache(config.cacheFilePath);

app.disable('x-powered-by');
app.use(express.json({ limit: '512kb' }));
app.use(cookieParser());

// 基础安全头（放行知乎官方域名内嵌预览）
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "frame-ancestors 'self' https://zhihu.com https://*.zhihu.com");
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'sea-lens' });
});

const AnalyzeSchema = z.object({
  mode: z.enum(['market', 'inquiry']).default('market'),
  region: z.enum(['us_eu', 'sea', 'gba_hk', 'mea_latam']).default('us_eu'),
  query: z.string().trim().min(2, '请输入至少 2 个字符的产品名称或海外询盘内容').max(3000),
  presetKey: z.string().optional(),
  forceLive: z.boolean().optional(),
  useZhida: z.boolean().optional(),
});

function setSessionCookie(res: express.Response, sessionId: string, maxAgeMs: number): void {
  res.cookie(SESSION_COOKIE_NAME, sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.nodeEnv === 'production' && config.zhihuOAuthRedirectUri.startsWith('https://'),
    maxAge: maxAgeMs,
    path: '/',
  });
}

// 1. 系统状态与知乎 API 实时额度（查询 quota 不消耗业务额度）
app.get('/api/status', async (_req, res) => {
  const status: SystemStatus = {
    zhihuApiConfigured: Boolean(config.zhihuAccessSecret),
    oauthConfigured: isOAuthConfigured(),
    llmConfigured: isLlmConfigured(),
    demoLoginEnabled: config.demoLoginEnabled,
    cacheEntries: cache.size(),
    quotas: [],
  };

  if (config.zhihuAccessSecret) {
    try {
      const { value } = await cache.getOrCompute('system:quota', 60 * 1000, () => fetchQuotas());
      status.quotas = value;
    } catch (err) {
      status.quotaError = err instanceof Error ? err.message : '无法获取额度';
    }
  }

  res.json({ ok: true, data: status });
});

// 2. 精选示范案例列表与详情
app.get('/api/presets', (_req, res) => {
  res.json({ ok: true, data: PRESET_LIST });
});

app.get('/api/presets/:key', (req, res) => {
  const report = PRESET_REPORTS[req.params.key];
  if (!report) {
    res.status(404).json({ ok: false, error: '未找到指定示范案例' });
    return;
  }
  res.json({ ok: true, data: report });
});

// 3. 核心双源出海情报研判接口
app.post('/api/analyze', async (req, res) => {
  const parsed = AnalyzeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      ok: false,
      error: parsed.error.issues[0]?.message || '请求参数有误',
    });
    return;
  }

  try {
    const report = await runExportAnalysis(cache, parsed.data);
    res.json({ ok: true, data: report });
  } catch (err) {
    const message = err instanceof Error ? err.message : '分析服务暂时不可用';
    res.status(500).json({ ok: false, error: message });
  }
});

// 4. 湾区风向热榜（默认提供精选风向，显式 live=1 时才触发知乎热榜 API 并缓存 6 小时）
app.get('/api/hot-export', async (req, res) => {
  const wantLive = req.query.live === '1';

  const cachedHot = cache.get<HotTopicItem[]>('hot:export');
  if (cachedHot && !wantLive) {
    res.json({ ok: true, source: 'cached_api', data: cachedHot });
    return;
  }

  if (!wantLive || !config.zhihuAccessSecret) {
    res.json({ ok: true, source: 'preset_demo', data: FALLBACK_HOT_EXPORT_TOPICS });
    return;
  }

  try {
    const rawItems = await fetchHotList(15);
    const exportKeywords = /(出海|跨境|外贸|关税|芯片|硬件|AI|人工智能|香港|深圳|大湾区|汽车|电动|亚马逊|美元|贸易|海外|电商|制造|品牌)/i;

    const prioritized = [...rawItems].sort((a, b) => {
      const aHit = exportKeywords.test(`${a.Title} ${a.Summary}`) ? 1 : 0;
      const bHit = exportKeywords.test(`${b.Title} ${b.Summary}`) ? 1 : 0;
      return bHit - aHit;
    });

    const mapped: HotTopicItem[] = prioritized.slice(0, 6).map((item) => {
      let suggestedRegion: TargetRegion = 'us_eu';
      if (/(东南亚|泰国|马来|越南|印尼)/.test(item.Title)) suggestedRegion = 'sea';
      else if (/(香港|澳门|大湾区|深圳|广东)/.test(item.Title)) suggestedRegion = 'gba_hk';
      else if (/(中东|沙特|迪拜|巴西|拉美)/.test(item.Title)) suggestedRegion = 'mea_latam';

      return {
        title: item.Title,
        url: item.Url,
        summary: item.Summary || '点击带入海镜沙盘，交叉验真该议题背后的出海影响与供应链机会。',
        thumbnailUrl: item.ThumbnailUrl || undefined,
        exportAngle: `${item.Title.slice(0, 26)} 出海 影响`,
        suggestedRegion,
      };
    });

    const finalList = mapped.length > 0 ? mapped : FALLBACK_HOT_EXPORT_TOPICS;
    cache.set('hot:export', finalList, 6 * 60 * 60 * 1000);
    res.json({ ok: true, source: 'live_api', data: finalList });
  } catch (err) {
    const notice =
      err instanceof ZhihuApiError && err.isQuotaOrRateLimit
        ? '知乎热榜当日额度已满，已自动回退至湾区风向精选榜单。'
        : '知乎热榜暂时不可用，已展示湾区风向精选榜单。';
    res.json({ ok: true, source: 'preset_demo', notice, data: FALLBACK_HOT_EXPORT_TOPICS });
  }
});

// 5. 知乎黑客松 OAuth 登录、回调、演示登录与退出
app.get('/api/auth/me', (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getSession(sid);
  if (!session) {
    res.json({ ok: true, authenticated: false, user: null, oauthConfigured: isOAuthConfigured() });
    return;
  }
  res.json({
    ok: true,
    authenticated: true,
    user: session.user,
    oauthConfigured: isOAuthConfigured(),
  });
});

app.get('/auth/zhihu/login', (_req, res) => {
  if (!isOAuthConfigured()) {
    res.redirect('/?auth_error=' + encodeURIComponent('尚未填入黑客松 OAuth App ID / App Key，可先使用评审演示登录体验'));
    return;
  }
  try {
    const authUrl = buildZhihuAuthorizeUrl();
    res.redirect(authUrl);
  } catch (err) {
    const msg = err instanceof Error ? err.message : '发起知乎授权失败';
    res.redirect('/?auth_error=' + encodeURIComponent(msg));
  }
});

app.get('/auth/zhihu/callback', async (req, res) => {
  // 严格兼容知乎实测回调参数 authorization_code 与通用参数 code
  const authCode =
    (typeof req.query.authorization_code === 'string' && req.query.authorization_code.trim()) ||
    (typeof req.query.code === 'string' && req.query.code.trim()) ||
    '';

  if (!authCode) {
    res.redirect('/?auth_error=' + encodeURIComponent('未收到知乎授权码，授权已取消或失败'));
    return;
  }

  try {
    const tokenRes = await exchangeZhihuOAuthCode(authCode);
    const profile = await fetchZhihuOAuthUserProfile(tokenRes.accessToken);
    const session = createOAuthSession(
      {
        uid: profile.uid,
        hashId: profile.hashId,
        fullname: profile.fullname,
        headline: profile.headline,
        avatarPath: profile.avatarPath,
        authType: 'zhihu_oauth',
        isDemo: false,
      },
      tokenRes.accessToken,
      tokenRes.expiresIn
    );
    setSessionCookie(res, session.sessionId, tokenRes.expiresIn * 1000);
    res.redirect('/?tab=radar&auth_ok=1');
  } catch (err) {
    const msg = err instanceof Error ? err.message : '知乎 OAuth 换取用户信息失败';
    res.redirect('/?auth_error=' + encodeURIComponent(msg));
  }
});

app.post('/api/auth/demo', (_req, res) => {
  if (!config.demoLoginEnabled) {
    res.status(403).json({ ok: false, error: '演示账号已关闭' });
    return;
  }
  const session = createDemoSession();
  setSessionCookie(res, session.sessionId, 12 * 60 * 60 * 1000);
  res.json({ ok: true, user: session.user });
});

app.post('/api/auth/logout', (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  deleteSession(sid);
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

// 6. 个人出海情报补盲雷达（需知乎 OAuth 或评审演示会话）
app.get('/api/user/radar', async (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  const session = getSession(sid);
  if (!session) {
    res.status(401).json({ ok: false, error: '请先登录知乎账号或启用评审体验账号' });
    return;
  }

  try {
    const radar = await buildUserRadarProfile(session);
    res.json({ ok: true, data: radar });
  } catch (err) {
    if (err instanceof ZhihuApiError && err.code === 20001) {
      deleteSession(sid);
      res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
      res.status(401).json({ ok: false, error: '知乎授权已失效或过期，请重新登录授权' });
      return;
    }
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : '读取个人出海情报雷达失败',
    });
  }
});

// 生产环境托管构建后的前端静态资源
const distDir = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(config.port, () => {
  console.log(`[SeaLens] 海镜服务端已启动：http://localhost:${config.port}`);
  console.log(
    `[SeaLens] 状态：知乎API=${Boolean(config.zhihuAccessSecret)} | OAuth=${isOAuthConfigured()} | LLM=${isLlmConfigured()}`
  );
});
