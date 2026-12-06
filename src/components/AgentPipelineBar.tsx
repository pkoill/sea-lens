import { useEffect, useState } from 'react';
import { CheckCircle2, Cpu, Globe, Loader2, Scale, Users } from 'lucide-react';
import type { AnalysisReport } from '../../shared/types';

interface AgentPipelineBarProps {
  loading: boolean;
  report: AnalysisReport | null;
}

export function AgentPipelineBar({ loading, report }: AgentPipelineBarProps) {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (!loading) {
      setActiveStep(4);
      return;
    }
    setActiveStep(0);
    const t1 = setTimeout(() => setActiveStep(1), 450);
    const t2 = setTimeout(() => setActiveStep(2), 1100);
    const t3 = setTimeout(() => setActiveStep(3), 1850);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [loading]);

  const stages = [
    {
      idx: 0,
      icon: Cpu,
      name: '供应链特征拆解',
      metric: report
        ? report.mode === 'inquiry'
          ? '条款风险扫描完成'
          : `${report.regionLabel.slice(0, 4)}准入特征锁定`
        : '解析品类 BOM 与安规',
    },
    {
      idx: 1,
      icon: Globe,
      name: '知乎全网公开检索',
      metric: report ? `抓取外部证据 ${report.globalEvidence.length} 条` : '并发调取 global_search',
    },
    {
      idx: 2,
      icon: Users,
      name: '知乎内行实测深潜',
      metric: report ? `提取一线实测 ${report.zhihuEvidence.length} 条` : '并发调取 zhihu_search',
    },
    {
      idx: 3,
      icon: Scale,
      name: '双源对撞与风控裁决',
      metric: report
        ? `识别焦点对撞 ${report.confrontations.length} 组 · ${report.overallScore}分`
        : '交叉核验生成行动包',
    },
  ];

  return (
    <section className="pipeline-bar" aria-label="多智能体协同推演流水线">
      {stages.map((stage, i) => {
        const Icon = stage.icon;
        const isDone = !loading && Boolean(report);
        const isCurrent = loading && activeStep === stage.idx;
        const isPassed = loading && activeStep > stage.idx;

        return (
          <div
            className={`pipeline-node ${isCurrent ? 'running' : ''} ${isDone || isPassed ? 'done' : ''}`}
            key={stage.name}
          >
            <div className="pipeline-node-icon">
              {isCurrent ? (
                <Loader2 size={15} className="spin" />
              ) : isDone || isPassed ? (
                <CheckCircle2 size={15} />
              ) : (
                <Icon size={15} />
              )}
            </div>
            <div className="pipeline-node-text">
              <div className="pipeline-node-title">
                <span className="mono-step">0{i + 1}</span>
                {stage.name}
              </div>
              <div className="pipeline-node-metric tabular">{stage.metric}</div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
