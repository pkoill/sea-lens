import { BookOpen, ExternalLink, Globe, Scale, ThumbsUp } from 'lucide-react';
import type { AnalysisReport, EvidenceItem } from '../../shared/types';

interface EvidenceArenaProps {
  report: AnalysisReport;
}

function stanceBadge(stance: EvidenceItem['stance']) {
  if (stance === 'warning') {
    return <span className="badge danger">避坑预警</span>;
  }
  if (stance === 'opportunity') {
    return <span className="badge live">机会线索</span>;
  }
  return <span className="badge cached">客观事实</span>;
}

export function EvidenceArena({ report }: EvidenceArenaProps) {
  return (
    <section aria-label="双源交叉验真对撞台">
      <div className="section-head">
        <h2 className="section-title">
          <Scale size={17} color="var(--ocean)" />
          双源交叉验真对撞台
        </h2>
        <span className="section-sub">
          全网公开趋势 × 知乎一线内行实测逐项对质，拆穿纸面高毛利与信息差陷阱
        </span>
      </div>

      <div className="confrontation-stack">
        {report.confrontations.map((item) => (
          <article className="cf-card" key={item.id}>
            <div className="cf-card-head">
              <span className="cf-topic">{item.topic}</span>
              <span className={`cf-verdict-tag ${item.verdict}`}>{item.verdictLabel}</span>
            </div>
            <div className="cf-body">
              <div className="cf-col">
                <div className="cf-col-label">
                  <span>全网 / 海外公开口径</span>
                  {item.globalRefUrl && (
                    <a href={item.globalRefUrl} target="_blank" rel="noreferrer">
                      查看原文 <ExternalLink size={11} style={{ verticalAlign: 'middle' }} />
                    </a>
                  )}
                </div>
                <p>{item.globalClaim}</p>
              </div>
              <div className="cf-col">
                <div className="cf-col-label">
                  <span>知乎一线实测与反面拆解</span>
                  {item.zhihuRefUrl && (
                    <a href={item.zhihuRefUrl} target="_blank" rel="noreferrer">
                      查看知乎原文 <ExternalLink size={11} style={{ verticalAlign: 'middle' }} />
                    </a>
                  )}
                </div>
                <p>{item.zhihuReality}</p>
              </div>
            </div>
            <div className="cf-advice">
              <strong>海镜落地建议：</strong>
              {item.advice}
            </div>
          </article>
        ))}
      </div>

      <div className="evidence-columns">
        <div className="evidence-col">
          <div className="evidence-col-header">
            <h3>
              <Globe size={15} color="var(--ocean)" />
              全网公开情报溯源
            </h3>
            <span className="section-sub tabular">{report.globalEvidence.length} 条</span>
          </div>
          {report.globalEvidence.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--ink-muted)', padding: '12px 0' }}>
              本次未拉取到全网公开条目（可能因关键词过长或当日搜索额度已达上限），可缩短关键词后重试。
            </div>
          ) : (
            <div className="evidence-list">
              {report.globalEvidence.map((item) => (
                <div className="evidence-item" key={item.id}>
                  <div className="evidence-title-row">
                    <a className="evidence-title" href={item.url} target="_blank" rel="noreferrer">
                      {item.title}
                    </a>
                    {stanceBadge(item.stance)}
                  </div>
                  <div className="evidence-meta tabular">
                    <span>来源：全网检索</span>
                    {item.authorityLevel && <span>权威等级 Lv.{item.authorityLevel}</span>}
                    {item.authorName && <span>发布：{item.authorName}</span>}
                  </div>
                  <p className="evidence-summary">{item.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="evidence-col">
          <div className="evidence-col-header">
            <h3>
              <BookOpen size={15} color="var(--ocean)" />
              知乎一线答主实测溯源
            </h3>
            <span className="section-sub tabular">{report.zhihuEvidence.length} 条</span>
          </div>
          {report.zhihuEvidence.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--ink-muted)', padding: '12px 0' }}>
              本次未匹配到知乎站内条目（可能触发配额限制或关键词过窄），请检查右上角额度或换用更通用的品类词。
            </div>
          ) : (
            <div className="evidence-list">
              {report.zhihuEvidence.map((item) => (
                <div className="evidence-item" key={item.id}>
                  <div className="evidence-title-row">
                    <a className="evidence-title" href={item.url} target="_blank" rel="noreferrer">
                      {item.title}
                    </a>
                    {stanceBadge(item.stance)}
                  </div>
                  <div className="evidence-meta tabular">
                    <span>答主：{item.authorName || '知乎用户'}</span>
                    {item.authorBadge && <span>{item.authorBadge}</span>}
                    {typeof item.voteUpCount === 'number' && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <ThumbsUp size={11} />
                        {item.voteUpCount}
                      </span>
                    )}
                    {typeof item.commentCount === 'number' && <span>{item.commentCount} 评论</span>}
                  </div>
                  <p className="evidence-summary">{item.summary}</p>
                  {item.featuredComments && item.featuredComments.length > 0 && (
                    <div className="comment-quote">
                      高赞评论摘录：{item.featuredComments[0]}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
