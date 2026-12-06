import { useEffect, useState } from 'react';
import { Compass, ExternalLink } from 'lucide-react';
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
import {
  analyzeExport,
  getAuthMe,
  getHotExportTopics,
  getPresetReport,
  getPresets,
  getSystemStatus,
  getUserRadar,
  loginDemoReviewer,
  logoutSession,
} from './api';
import { HeaderBar, type ActiveTab } from './components/HeaderBar';
import { ControlDeck } from './components/ControlDeck';
import { AgentPipelineBar } from './components/AgentPipelineBar';
import { RadarOverview } from './components/RadarOverview';
import { ProfitSimulator } from './components/ProfitSimulator';
import { InquiryXRayScanner } from './components/InquiryXRayScanner';
import { EvidenceArena } from './components/EvidenceArena';
import { ActionWorkbench } from './components/ActionWorkbench';
import { HotExportTicker } from './components/HotExportTicker';
import { UserRadarView } from './components/UserRadarView';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('market');
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [presets, setPresets] = useState<PresetSummary[]>([]);
  const [region, setRegion] = useState<TargetRegion>('us_eu');
  const [query, setQuery] = useState('便携意式咖啡机 出海 欧美 亚马逊 独立站');
  const [activePresetKey, setActivePresetKey] = useState<string | undefined>('coffee-us-eu');
  const [forceLive, setForceLive] = useState(false);
  const [useZhida, setUseZhida] = useState(false);

  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [hotItems, setHotItems] = useState<HotTopicItem[]>([]);
  const [hotSource, setHotSource] = useState('preset_demo');
  const [hotNotice, setHotNotice] = useState<string | undefined>(undefined);
  const [hotLoading, setHotLoading] = useState(false);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [oauthConfigured, setOauthConfigured] = useState(false);
  const [radarProfile, setRadarProfile] = useState<UserRadarProfile | null>(null);
  const [radarLoading, setRadarLoading] = useState(false);
  const [radarError, setRadarError] = useState<string | undefined>(undefined);

  const refreshStatus = async () => {
    try {
      const s = await getSystemStatus();
      setStatus(s);
    } catch {
      // 忽略偶发状态刷新失败
    }
  };

  const loadUserRadar = async () => {
    setRadarLoading(true);
    setRadarError(undefined);
    try {
      const data = await getUserRadar();
      setRadarProfile(data);
    } catch (err) {
      setRadarError(err instanceof Error ? err.message : '加载个人情报雷达失败');
    } finally {
      setRadarLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const authErr = params.get('auth_error');
    const urlTab = params.get('tab');
    if (authErr) {
      setErrorMsg(authErr);
    }
    const initialTab: ActiveTab =
      urlTab === 'radar' || urlTab === 'inquiry' || urlTab === 'market' ? urlTab : 'market';
    setActiveTab(initialTab);
    const initialPresetKey = initialTab === 'inquiry' ? 'inquiry-oem' : 'coffee-us-eu';

    // 第一优先级：毫秒级本地接口先行渲染首屏沙盘，消除等待留白
    void (async () => {
      try {
        const [presetList, defaultReport, hotRes, authRes] = await Promise.all([
          getPresets(),
          getPresetReport(initialPresetKey),
          getHotExportTopics(false),
          getAuthMe(),
        ]);
        setPresets(presetList);
        setReport(defaultReport);
        setActivePresetKey(defaultReport.presetKey);
        setRegion(defaultReport.region);
        setQuery(defaultReport.query);
        setHotItems(hotRes.items);
        setHotSource(hotRes.source);
        setHotNotice(hotRes.notice);
        setUser(authRes.user);
        setOauthConfigured(authRes.oauthConfigured);
        if (authRes.authenticated) {
          void loadUserRadar();
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : '初始化加载失败，请检查服务连接');
      }
    })();

    // 第二优先级：异步刷新知乎实时配额，不阻塞首屏渲染
    void refreshStatus();
  }, []);

  const handleSelectTab = async (tab: ActiveTab) => {
    setActiveTab(tab);
    setErrorMsg(null);
    if (tab === 'inquiry' && report?.mode !== 'inquiry') {
      const inquiryPreset = presets.find((p) => p.mode === 'inquiry');
      if (inquiryPreset) {
        setRegion(inquiryPreset.region);
        setQuery(inquiryPreset.query);
        setActivePresetKey(inquiryPreset.key);
        const rep = await getPresetReport(inquiryPreset.key);
        setReport(rep);
      }
    } else if (tab === 'market' && report?.mode === 'inquiry') {
      const mktPreset = presets.find((p) => p.mode === 'market');
      if (mktPreset) {
        setRegion(mktPreset.region);
        setQuery(mktPreset.query);
        setActivePresetKey(mktPreset.key);
        const rep = await getPresetReport(mktPreset.key);
        setReport(rep);
      }
    } else if (tab === 'radar' && user && !radarProfile) {
      void loadUserRadar();
    }
  };

  const handleSelectPreset = async (preset: PresetSummary) => {
    setErrorMsg(null);
    setActiveTab(preset.mode);
    setRegion(preset.region);
    setQuery(preset.query);
    setActivePresetKey(preset.key);
    if (!forceLive) {
      try {
        const rep = await getPresetReport(preset.key);
        setReport(rep);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : '加载示范案例失败');
      }
    } else {
      await executeAnalyze(preset.mode, preset.region, preset.query, preset.key, true);
    }
  };

  const executeAnalyze = async (
    targetMode: AnalysisMode,
    targetRegion: TargetRegion,
    targetQuery: string,
    presetKey?: string,
    overrideForceLive?: boolean
  ) => {
    setAnalyzing(true);
    setErrorMsg(null);
    try {
      const result = await analyzeExport({
        mode: targetMode,
        region: targetRegion,
        query: targetQuery,
        presetKey,
        forceLive: overrideForceLive ?? forceLive,
        useZhida,
      });
      setReport(result);
      void refreshStatus();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '双源分析失败，请稍后重试');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = () => {
    const mode: AnalysisMode = activeTab === 'inquiry' ? 'inquiry' : 'market';
    const matchedPreset = presets.find(
      (p) => p.key === activePresetKey && p.query.trim() === query.trim() && p.region === region
    );
    void executeAnalyze(mode, region, query, matchedPreset?.key, matchedPreset ? forceLive : true);
  };

  const handleRegionChange = (nextRegion: TargetRegion) => {
    setRegion(nextRegion);
    // 如果在市场模式下点击海图切到了东南亚，且当前在看预设，智能联动对应标杆预设体验更丝滑
    if (activeTab === 'market' && nextRegion === 'sea' && activePresetKey === 'coffee-us-eu') {
      const petPreset = presets.find((p) => p.key === 'pet-sea');
      if (petPreset) {
        void handleSelectPreset(petPreset);
        return;
      }
    }
    if (activeTab === 'market' && nextRegion === 'us_eu' && activePresetKey === 'pet-sea') {
      const coffeePreset = presets.find((p) => p.key === 'coffee-us-eu');
      if (coffeePreset) {
        void handleSelectPreset(coffeePreset);
        return;
      }
    }
    setActivePresetKey(undefined);
  };

  const handleRefreshHotLive = async () => {
    setHotLoading(true);
    try {
      const res = await getHotExportTopics(true);
      setHotItems(res.items);
      setHotSource(res.source);
      setHotNotice(res.notice);
      void refreshStatus();
    } catch (err) {
      setHotNotice(err instanceof Error ? err.message : '同步知乎热榜失败');
    } finally {
      setHotLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    const demoUser = await loginDemoReviewer();
    setUser(demoUser);
    setErrorMsg(null);
    await loadUserRadar();
  };

  const handleLogout = async () => {
    await logoutSession();
    setUser(null);
    setRadarProfile(null);
  };

  const handleJumpToAnalyze = (nextQuery: string, nextRegion: TargetRegion) => {
    setActiveTab('market');
    setRegion(nextRegion);
    setQuery(nextQuery);
    setActivePresetKey(undefined);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    void executeAnalyze('market', nextRegion, nextQuery, undefined, false);
  };

  const dataSourceBadge = (rep: AnalysisReport) => {
    if (rep.dataSource === 'live_api') return <span className="badge live">知乎实时双源 API</span>;
    if (rep.dataSource === 'cached_api') return <span className="badge cached">服务端 24h 缓存</span>;
    return <span className="badge preset">湾区标杆样本库</span>;
  };

  const engineBadge = (rep: AnalysisReport) => {
    if (rep.engineMode === 'llm_enhanced') return <span className="badge live">大模型深度归纳</span>;
    if (rep.engineMode === 'zhida_ai') return <span className="badge live">知乎直答 AI 增强</span>;
    return <span className="badge cached">双源结构化裁决引擎</span>;
  };

  return (
    <div className="app-root">
      <HeaderBar
        activeTab={activeTab}
        onSelectTab={(t) => void handleSelectTab(t)}
        status={status}
        user={user}
        oauthConfigured={oauthConfigured}
        onDemoLogin={handleDemoLogin}
        onLogout={handleLogout}
      />

      {activeTab !== 'radar' && (
        <ControlDeck
          mode={activeTab}
          region={region}
          query={query}
          activePresetKey={activePresetKey}
          presets={presets}
          forceLive={forceLive}
          useZhida={useZhida}
          loading={analyzing}
          onModeSwitch={(m) => void handleSelectTab(m)}
          onRegionChange={handleRegionChange}
          onQueryChange={(q) => {
            setQuery(q);
            setActivePresetKey(undefined);
          }}
          onToggleForceLive={setForceLive}
          onToggleUseZhida={setUseZhida}
          onSelectPreset={(p) => void handleSelectPreset(p)}
          onSubmit={handleSubmit}
        />
      )}

      <main className="page-shell">
        {errorMsg && (
          <div className="notice-bar error" role="alert">
            <span>{errorMsg}</span>
            <button type="button" className="link-action" onClick={() => setErrorMsg(null)}>
              关闭提示
            </button>
          </div>
        )}

        {activeTab === 'radar' ? (
          <UserRadarView
            user={user}
            oauthConfigured={oauthConfigured}
            profile={radarProfile}
            loading={radarLoading}
            error={radarError}
            onDemoLogin={handleDemoLogin}
            onJumpToAnalyze={handleJumpToAnalyze}
          />
        ) : (
          <>
            <AgentPipelineBar loading={analyzing} report={report} />

            {report && !analyzing && (
              <>
                <div className="notice-bar">
                  <div className="notice-badges">
                    {dataSourceBadge(report)}
                    {engineBadge(report)}
                    {report.degradedNotice && <span>{report.degradedNotice}</span>}
                  </div>
                  {report.dataSource === 'preset_demo' && (
                    <button
                      type="button"
                      className="link-action primary-outline"
                      onClick={() =>
                        void executeAnalyze(
                          report.mode,
                          report.region,
                          report.query,
                          report.presetKey,
                          true
                        )
                      }
                    >
                      立即调用知乎实时双源刷新本案
                    </button>
                  )}
                </div>

                <RadarOverview report={report} />

                {report.mode === 'inquiry' ? (
                  <InquiryXRayScanner inquiryText={report.query} />
                ) : (
                  <ProfitSimulator report={report} />
                )}

                <EvidenceArena report={report} />
                <ActionWorkbench report={report} />
              </>
            )}

            <HotExportTicker
              items={hotItems}
              source={hotSource}
              notice={hotNotice}
              loading={hotLoading}
              onRefreshLive={() => void handleRefreshHotLive()}
              onPickTopic={handleJumpToAnalyze}
            />
          </>
        )}
      </main>

      <footer className="enterprise-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <Compass size={16} />
            <strong>海镜 SeaLens Enterprise</strong>
            <span>· 知乎黑客松 S3「湾区共创季」AI × 出海赛道作品</span>
          </div>
          <div className="footer-links">
            <span>知乎开放能力驱动：全网搜索 · 站内搜索 · 热榜 · 直答 · 黑客松 OAuth</span>
            <a href="https://github.com/pkoill/sea-lens" target="_blank" rel="noreferrer">
              GitHub 开源仓库 <ExternalLink size={12} style={{ verticalAlign: 'middle' }} />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
