import { useEffect, useState } from 'react';
import { Check, ClipboardCheck, Copy, Download, Mail } from 'lucide-react';
import type { AnalysisReport } from '../../shared/types';

interface ActionWorkbenchProps {
  report: AnalysisReport;
}

function buildMarkdownBrief(report: AnalysisReport, checkedIds: Set<string>): string {
  const lines: string[] = [
    `# 海镜 SeaLens 出海研判简报`,
    '',
    `- **任务模式**：${report.mode === 'inquiry' ? '海外询盘照妖镜' : '市场避坑沙盘'}`,
    `- **目标航线**：${report.regionLabel}`,
    `- **研判对象**：${report.query}`,
    `- **综合指数**：${report.overallScore} / 100`,
    `- **核心判定**：${report.headlineVerdict}`,
    `- **生成时间**：${new Date(report.createdAt).toLocaleString('zh-CN')}`,
    '',
    `## 一、老炮总评`,
    report.veteranSummary,
    '',
    `## 二、五维通航评分`,
    ...report.radar.map((d) => `- **${d.label}**（${d.score}/100）：${d.rationale}`),
    '',
    `## 三、双源交叉验真对撞`,
    ...report.confrontations.flatMap((c, idx) => [
      `### ${idx + 1}. ${c.topic}（${c.verdictLabel}）`,
      `- 全网/海外口径：${c.globalClaim}`,
      `- 知乎一线实测：${c.zhihuReality}`,
      `- 落地建议：${c.advice}`,
      '',
    ]),
    `## 四、合规与避坑核对清单`,
    ...report.checklist.map(
      (item) => `- [${checkedIds.has(item.id) ? 'x' : ' '}] **${item.category}｜${item.title}**：${item.detail}`
    ),
    '',
    `## 五、原始情报溯源`,
    ...report.zhihuEvidence.map(
      (z) => `- [知乎] [${z.title}](${z.url})（${z.authorName || '知乎用户'}，${z.voteUpCount ?? 0} 赞）`
    ),
    ...report.globalEvidence.map((g) => `- [全网] [${g.title}](${g.url})`),
  ];
  return lines.join('\n');
}

export function ActionWorkbench({ report }: ActionWorkbenchProps) {
  const [subTab, setSubTab] = useState<'draft' | 'checklist'>('draft');
  const [toneIndex, setToneIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setToneIndex(0);
    setCheckedIds(new Set());
  }, [report.id]);

  const activeDraft = report.drafts[toneIndex] || report.drafts[0];
  const checkedCount = checkedIds.size;
  const totalChecks = report.checklist.length || 1;
  const progressPct = Math.round((checkedCount / totalChecks) * 100);

  const handleCopyDraft = async () => {
    if (!activeDraft) return;
    const text = `Subject: ${activeDraft.subject}\n\n${activeDraft.body}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // 忽略剪贴板权限拒绝
    }
  };

  const handleDownloadBrief = () => {
    const md = buildMarkdownBrief(report, checkedIds);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `海镜研判简报-${report.region}-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section className="panel workbench" aria-label="一键出海行动工作台">
      <div className="wb-tabs">
        <div className="wb-tab-group">
          <button
            type="button"
            className={`wb-tab ${subTab === 'draft' ? 'active' : ''}`}
            onClick={() => setSubTab('draft')}
          >
            <Mail size={14} />
            {report.mode === 'inquiry' ? '防坑反试探回复草稿' : '跨文化商务与建联草稿'}
          </button>
          <button
            type="button"
            className={`wb-tab ${subTab === 'checklist' ? 'active' : ''}`}
            onClick={() => setSubTab('checklist')}
          >
            <ClipboardCheck size={14} />
            合规与避坑核对清单（{checkedCount}/{report.checklist.length}）
          </button>
        </div>

        <button type="button" className="link-action" onClick={handleDownloadBrief}>
          <Download size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          导出 Markdown 简报
        </button>
      </div>

      {subTab === 'draft' && activeDraft && (
        <div>
          <div className="tone-selector">
            {report.drafts.map((d, idx) => (
              <button
                key={d.tone}
                type="button"
                className={`tone-btn ${idx === toneIndex ? 'active' : ''}`}
                onClick={() => setToneIndex(idx)}
              >
                {d.toneLabel}
              </button>
            ))}
          </div>

          <div className="draft-box">
            <div className="draft-subject">
              <span>
                <strong>邮件主题：</strong>
                {activeDraft.subject}
              </span>
              <button type="button" className="link-action" onClick={handleCopyDraft}>
                {copied ? (
                  <>
                    <Check size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    已复制全文
                  </>
                ) : (
                  <>
                    <Copy size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    复制主题与正文
                  </>
                )}
              </button>
            </div>
            <pre className="draft-pre">{activeDraft.body}</pre>
            <div className="draft-notes">
              <strong>跨文化策略拆解：</strong>
              {activeDraft.strategyNotes.join('；')}
            </div>
          </div>
        </div>
      )}

      {subTab === 'checklist' && (
        <div>
          <div className="checklist-progress tabular">
            <span style={{ fontWeight: 600 }}>出海风控就绪度</span>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <span style={{ fontWeight: 700, color: 'var(--emerald)' }}>{progressPct}%</span>
          </div>

          <div className="checklist-items">
            {report.checklist.map((item) => {
              const isChecked = checkedIds.has(item.id);
              return (
                <label className={`checklist-item ${isChecked ? 'checked' : ''}`} key={item.id}>
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleCheck(item.id)}
                    style={{ marginTop: 3 }}
                  />
                  <div style={{ flex: 1 }}>
                    <div className="chk-title">
                      <span
                        className={`badge ${item.priority === 'must' ? 'danger' : 'cached'}`}
                        style={{ marginRight: 8 }}
                      >
                        {item.priority === 'must' ? '红线必查' : '建议执行'}
                      </span>
                      [{item.category}] {item.title}
                    </div>
                    <div className="chk-detail">{item.detail}</div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
