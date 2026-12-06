import { Compass, ExternalLink, Loader2, Radar, ShieldCheck, UserCheck } from 'lucide-react';
import type { AuthUser, TargetRegion, UserRadarProfile } from '../../shared/types';

interface UserRadarViewProps {
  user: AuthUser | null;
  oauthConfigured: boolean;
  profile: UserRadarProfile | null;
  loading: boolean;
  error?: string;
  onDemoLogin: () => Promise<void>;
  onJumpToAnalyze: (query: string, region: TargetRegion) => void;
}

export function UserRadarView({
  user,
  oauthConfigured,
  profile,
  loading,
  error,
  onDemoLogin,
  onJumpToAnalyze,
}: UserRadarViewProps) {
  if (!user) {
    return (
      <section className="panel empty-auth-card">
        <Radar size={34} color="var(--ocean)" />
        <h3>开启你的知乎专属「出海情报补盲雷达」</h3>
        <p>
          通过知乎 OAuth 授权读取你在知乎关注的行业答主与公开收藏夹，自动盘点你在「供应链、跨境增长、海外合规、外贸风控、区域本土化」五大维度的知识覆盖度，精准找出最容易踩雷的认知盲区。
        </p>
        <div className="auth-cta-row">
          {oauthConfigured ? (
            <a className="auth-btn" href="/auth/zhihu/login">
              <UserCheck size={15} />
              知乎 OAuth 授权登录
            </a>
          ) : (
            <span className="badge preset" style={{ padding: '7px 12px', fontSize: 12.5 }}>
              当前尚未配置黑客松 OAuth 赛事凭证，可先用评审体验账号完整体验
            </span>
          )}
          <button type="button" className="auth-btn secondary" onClick={onDemoLogin}>
            <ShieldCheck size={15} />
            启用评审演示账号一键体验
          </button>
        </div>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="panel loading-strip">
        <Loader2 size={18} className="spin" />
        正在分析你的知乎关注列表与公开收藏夹，绘制出海知识覆盖度...
      </section>
    );
  }

  if (error || !profile) {
    return (
      <section className="panel empty-auth-card">
        <h3>暂无法生成个人出海情报雷达</h3>
        <p>{error || '请刷新重试或重新授权知乎登录。'}</p>
      </section>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {profile.notice && (
        <div className="notice-bar">
          <span>{profile.notice}</span>
          <span className={`badge ${profile.sourceMode === 'oauth_live' ? 'live' : 'preset'}`}>
            {profile.sourceMode === 'oauth_live' ? '知乎 OAuth 实时数据' : '评审演示样本'}
          </span>
        </div>
      )}

      <section className="panel" style={{ padding: '18px 20px' }}>
        <div className="section-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="section-title">
              <Compass size={17} color="var(--ocean)" />
              {profile.user.fullname} 的出海认知覆盖体检
            </h2>
            <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 4 }}>
              {profile.user.headline || '基于知乎关注与公开收藏夹构建的五大出海能力维度'}
            </div>
          </div>
          <div className="notice-badges tabular">
            <span className="badge cached">已分析关注：{profile.followeeCount} 人</span>
            <span className="badge cached">公开收藏夹：{profile.favlistCount} 个</span>
            <span className="badge cached">近期收藏：{profile.collectionCount} 条</span>
          </div>
        </div>

        <div className="radar-profile-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>五大出海情报维度覆盖度</div>
            {profile.domains.map((d) => {
              const cls = d.coverage >= 65 ? 'low' : d.coverage >= 40 ? 'medium' : 'high';
              return (
                <div
                  key={d.domain}
                  style={{
                    border: '1px solid var(--grid)',
                    borderRadius: 8,
                    padding: '10px 12px',
                    background: '#fafbfd',
                  }}
                >
                  <div
                    className="tabular"
                    style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 13 }}
                  >
                    <strong>{d.domain}</strong>
                    <span style={{ color: 'var(--ink-secondary)' }}>
                      匹配 {d.matchedCount} 条 · 覆盖 {d.coverage}%
                    </span>
                  </div>
                  <div className="dim-bar-track" style={{ height: 7, marginBottom: 6 }}>
                    <div className={`dim-bar-fill ${cls}`} style={{ width: `${d.coverage}%` }} />
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>{d.gapHint}</div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 13.5 }}>最优先补齐的 3 个认知盲区</div>
            {profile.blindSpots.map((spot) => (
              <div
                key={spot.title}
                style={{
                  border: '1px solid #f0c2c4',
                  background: '#fffafa',
                  borderRadius: 8,
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--crimson)' }}>{spot.title}</div>
                <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>{spot.reason}</div>
                <div>
                  <button
                    type="button"
                    className="link-action"
                    onClick={() => onJumpToAnalyze(spot.recommendedQuery, spot.targetRegion)}
                  >
                    一键在海镜沙盘深挖「{spot.recommendedQuery}」
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="evidence-columns">
        <div className="evidence-col">
          <div className="evidence-col-header">
            <h3>关注的高价值答主</h3>
            <span className="section-sub tabular">{profile.topFollowees.length} 位</span>
          </div>
          {profile.topFollowees.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>当前账号公开关注列表为空。</div>
          ) : (
            <div className="evidence-list">
              {profile.topFollowees.map((f, idx) => (
                <div className="evidence-item" key={`${f.fullname}-${idx}`}>
                  <div className="evidence-title-row">
                    <a className="evidence-title" href={f.url} target="_blank" rel="noreferrer">
                      {f.fullname} <ExternalLink size={11} style={{ verticalAlign: 'middle' }} />
                    </a>
                    <span className="section-sub tabular">{f.followerCount.toLocaleString()} 关注者</span>
                  </div>
                  <p className="evidence-summary">{f.headline}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="evidence-col">
          <div className="evidence-col-header">
            <h3>近期公开收藏干货</h3>
            <span className="section-sub tabular">{profile.recentCollections.length} 条</span>
          </div>
          {profile.recentCollections.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>当前账号近期公开收藏为空。</div>
          ) : (
            <div className="evidence-list">
              {profile.recentCollections.map((c, idx) => (
                <div className="evidence-item" key={`${c.title}-${idx}`}>
                  <div className="evidence-title-row">
                    <a className="evidence-title" href={c.url} target="_blank" rel="noreferrer">
                      {c.title} <ExternalLink size={11} style={{ verticalAlign: 'middle' }} />
                    </a>
                    <span className="section-sub tabular">{c.likeCount} 赞</span>
                  </div>
                  <p className="evidence-summary">{c.summary || '点击查看原文'}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
