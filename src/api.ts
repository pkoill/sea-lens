import type {
  AnalysisMode,
  AnalysisReport,
  AuthUser,
  HotTopicItem,
  PresetSummary,
  SystemStatus,
  TargetRegion,
  UserRadarProfile,
} from '../shared/types';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });
  const data = (await res.json()) as { ok?: boolean; data?: T; error?: string };
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `请求失败 (${res.status})`);
  }
  return data.data as T;
}

export async function getSystemStatus(): Promise<SystemStatus> {
  return requestJson<SystemStatus>('/api/status');
}

export async function getPresets(): Promise<PresetSummary[]> {
  return requestJson<PresetSummary[]>('/api/presets');
}

export async function getPresetReport(key: string): Promise<AnalysisReport> {
  return requestJson<AnalysisReport>(`/api/presets/${encodeURIComponent(key)}`);
}

export async function analyzeExport(payload: {
  mode: AnalysisMode;
  region: TargetRegion;
  query: string;
  presetKey?: string;
  forceLive?: boolean;
  useZhida?: boolean;
}): Promise<AnalysisReport> {
  return requestJson<AnalysisReport>('/api/analyze', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getHotExportTopics(
  live = false
): Promise<{ source: string; notice?: string; items: HotTopicItem[] }> {
  const res = await fetch(`/api/hot-export${live ? '?live=1' : ''}`, { credentials: 'include' });
  const json = (await res.json()) as {
    ok: boolean;
    source: string;
    notice?: string;
    data: HotTopicItem[];
    error?: string;
  };
  if (!res.ok || !json.ok) {
    throw new Error(json.error || '获取湾区风向失败');
  }
  return { source: json.source, notice: json.notice, items: json.data };
}

export async function getAuthMe(): Promise<{
  authenticated: boolean;
  user: AuthUser | null;
  oauthConfigured: boolean;
}> {
  const res = await fetch('/api/auth/me', { credentials: 'include' });
  const json = (await res.json()) as {
    ok: boolean;
    authenticated: boolean;
    user: AuthUser | null;
    oauthConfigured: boolean;
  };
  return {
    authenticated: Boolean(json.authenticated),
    user: json.user || null,
    oauthConfigured: Boolean(json.oauthConfigured),
  };
}

export async function loginDemoReviewer(): Promise<AuthUser> {
  const res = await fetch('/api/auth/demo', { method: 'POST', credentials: 'include' });
  const json = (await res.json()) as { ok: boolean; user?: AuthUser; error?: string };
  if (!res.ok || !json.ok || !json.user) {
    throw new Error(json.error || '评审体验登录失败');
  }
  return json.user;
}

export async function logoutSession(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
}

export async function getUserRadar(): Promise<UserRadarProfile> {
  return requestJson<UserRadarProfile>('/api/user/radar');
}
