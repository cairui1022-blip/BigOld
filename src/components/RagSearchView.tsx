import React, { useState } from 'react';
import { Check, Copy, ExternalLink, Loader2, Search, SendHorizontal } from 'lucide-react';
import { apiPost } from '../lib/api.ts';
import { DOMAIN_TAGS } from '../lib/constants.ts';
import { formatDateShort } from '../lib/format.ts';
import { localizeDomain, useLanguage } from '../context/LanguageContext.tsx';
import type { RagQueryResponse, ViewpointRecord } from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';

interface RagSearchViewProps {
  onSelectEvidence: (vp: ViewpointRecord) => void;
  onOpenLeader: (leaderId: string) => void;
}

const STARTER_QUESTIONS = [
  '2029 年前 AI 规模扩张的最大瓶颈是算力芯片还是电力与电网？各位大佬怎么看？',
  '关于传统 SaaS 软件在 AI 智能体时代是否会消亡，纳德拉、奥特曼与卡帕西有哪些分歧？',
  '通用人形机器人何时规模化进入工厂和家庭？马斯克、黄仁勋和王兴兴的时间表对比。',
  '巴菲特、达利欧与杰米·戴蒙如何看待 AI 浪潮下的长期投资护城河与宏观周期？',
];

export function RagSearchView({ onSelectEvidence, onOpenLeader }: RagSearchViewProps) {
  const { lang, t } = useLanguage();
  const [question, setQuestion] = useState('');
  const [domainTag, setDomainTag] = useState('all');
  const [result, setResult] = useState<RagQueryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedMemo, setCopiedMemo] = useState(false);

  const runQuery = async (q: string) => {
    const trimmed = q.trim();
    if (trimmed.length < 2) return;
    setQuestion(trimmed);
    setLoading(true);
    setError(null);
    setCopiedMemo(false);
    try {
      const data = await apiPost<RagQueryResponse>('/api/rag/query', {
        question: trimmed,
        domainTag,
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '检索失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runQuery(question);
  };

  const handleCopyMemo = async () => {
    if (!result) return;
    const refs = result.citations
      .map(
        (c) =>
          `[${c.index}] ${c.viewpoint.leader.name} (${c.viewpoint.leader.company}, ${formatDateShort(c.viewpoint.publishedAt)}): ${c.viewpoint.summary} — "${c.viewpoint.evidenceQuote}"`
      )
      .join('\n');
    const md = `## 投研问答：${result.question}\n\n${result.answer}\n\n### 核心要点\n${result.keyTakeaways.map((k) => `- ${k}`).join('\n')}\n\n### 引用原声证据\n${refs}`;
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMemo(true);
      setTimeout(() => setCopiedMemo(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  // Make [1], [2] citation markers in the answer text clickable
  const renderAnswerWithCitations = (text: string) => {
    const parts = text.split(/(\[\d+\])/g);
    return parts.map((part, idx) => {
      const match = part.match(/^\[(\d+)\]$/);
      if (match && result) {
        const citeNum = Number(match[1]);
        const found = result.citations.find((c) => c.index === citeNum);
        if (found) {
          return (
            <button
              key={idx}
              onClick={() => onSelectEvidence(found.viewpoint)}
              className="inline-flex items-center font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline mx-0.5"
              title={`溯源：${found.viewpoint.leader.name}`}
            >
              [{citeNum}]
            </button>
          );
        }
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          {t('跨大佬自然语言检索（RAG）', 'Cross-Leader Research Q&A (RAG)')}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {t(
            '基于语义向量与关键词混合检索已入库原子观点库，所有结论严格绑定逐字原声角标。',
            'Hybrid semantic + lexical retrieval over verified leader viewpoints, with every claim grounded in clickable verbatim citations.'
          )}
        </p>
      </div>

      {/* Query Form */}
      <form
        onSubmit={handleSubmit}
        className="p-5 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-3"
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={t(
                '输入你的产业或投研问题，例如：各位大佬如何判断未来 5 年 AI 电力与核电路线？',
                'Ask a cross-leader research question, e.g. How do tech and finance CEOs view AI CapEx & energy?'
              )}
              className="w-full h-10 pl-10 pr-3 text-sm rounded-md bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>

          <select
            value={domainTag}
            onChange={(e) => setDomainTag(e.target.value)}
            className="h-10 px-3 text-xs font-medium rounded-md bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shrink-0"
            aria-label={t('限定检索赛道', 'Limit search domain')}
          >
            <option value="all">{t('全赛道检索', 'All Domains')}</option>
            {DOMAIN_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {t(`限定：${tag}`, `Domain: ${localizeDomain(tag, lang)}`)}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={loading || question.trim().length < 2}
            className="h-10 px-4 inline-flex items-center justify-center gap-1.5 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <SendHorizontal className="w-3.5 h-3.5" />
            )}
            {loading ? t('检索综合中...', 'Synthesizing...') : t('发起投研检索', 'Ask Leaders')}
          </button>
        </div>

        {/* Starter Research Prompts */}
        <div className="pt-1 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 dark:text-slate-500">
            {t('常用研究提问：', 'Suggested Questions:')}
          </span>
          {STARTER_QUESTIONS.map((q, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => void runQuery(q)}
              className="text-left text-xs text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:underline transition-colors"
            >
              {idx + 1}. {q.slice(0, 26)}…
            </button>
          ))}
        </div>
      </form>

      {error && (
        <div className="p-4 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Results Area */}
      {loading && (
        <div className="p-6 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-3 animate-pulse">
          <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/4" />
          <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-full" />
          <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-5/6" />
          <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-3/4" />
        </div>
      )}

      {!loading && result && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Synthesized Memo */}
          <section className="lg:col-span-7 p-6 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                跨大佬综合研判备忘录
              </h2>
              <button
                onClick={handleCopyMemo}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                {copiedMemo ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedMemo ? '已复制 Markdown' : '复制整篇备忘录'}
              </button>
            </div>

            {result.keyTakeaways.length > 0 && (
              <div className="p-4 rounded-md bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-2">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  核心结论摘要
                </h3>
                <ul className="space-y-1.5">
                  {result.keyTakeaways.map((pt, idx) => (
                    <li
                      key={idx}
                      className="text-xs leading-relaxed text-slate-800 dark:text-slate-200"
                    >
                      <span className="font-mono tabular-nums text-slate-400 mr-1.5">
                        0{idx + 1}.
                      </span>
                      {pt}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="text-sm leading-7 text-slate-800 dark:text-slate-200 whitespace-pre-line">
              {renderAnswerWithCitations(result.answer)}
            </div>
          </section>

          {/* Retrieved Verbatim Citations */}
          <aside className="lg:col-span-5 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                召回证据清单（点击角标溯源）
              </h3>
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Top {result.citations.length}
              </span>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[640px] overflow-y-auto">
              {result.citations.map((c) => (
                <div key={c.viewpoint.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400 shrink-0">
                        [{c.index}]
                      </span>
                      <button
                        onClick={() => onOpenLeader(c.viewpoint.leader.id)}
                        className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100 hover:underline truncate"
                      >
                        <LeaderAvatar
                          name={c.viewpoint.leader.name}
                          avatarUrl={c.viewpoint.leader.avatarUrl}
                          initials={c.viewpoint.leader.avatarInitials}
                          tone={c.viewpoint.leader.avatarTone}
                          size="xs"
                        />
                        <span className="truncate">{c.viewpoint.leader.name}</span>
                      </button>
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                      {c.viewpoint.targetYear ? `目标 ${c.viewpoint.targetYear}` : formatDateShort(c.viewpoint.publishedAt)}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {c.viewpoint.summary}
                  </p>

                  <button
                    onClick={() => onSelectEvidence(c.viewpoint)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    原声溯源
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
