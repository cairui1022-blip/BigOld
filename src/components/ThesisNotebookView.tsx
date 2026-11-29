import { GuestImportPanel } from './GuestImportPanel.tsx';
import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { DOMAIN_TAGS, type DomainTag } from '../lib/constants.ts';
import {
  formatDateShort,
  formatNotebookMarkdown,
  NOTEBOOK_ITEM_LABELS,
} from '../lib/format.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useResearchWorkspace } from '../context/ResearchWorkspaceContext.tsx';
import { NotebookTrackingPanel } from './NotebookTrackingPanel.tsx';
import type { LeaderRecord, ViewpointRecord } from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';

interface ThesisNotebookViewProps {
  viewpoints: ViewpointRecord[];
  leaders: LeaderRecord[];
  onSelectEvidence: (vp: ViewpointRecord) => void;
  onOpenLeader: (leaderId: string) => void;
}

export function ThesisNotebookView({
  viewpoints, leaders,
  onSelectEvidence,
  onOpenLeader,
}: ThesisNotebookViewProps) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const {
    notebooks,
    notebooksLoading,
    createNotebook,
    updateNotebook,
    deleteNotebook,
    addItemToNotebook,
    updateItemNote,
    deleteNotebookItem,
  } = useResearchWorkspace();

  const [selectedId, setSelectedId] = useState<string>('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDomain, setNewDomain] = useState<DomainTag>('AI与世界模型');
  const [newThesis, setNewThesis] = useState('');

  // Editable thesis summary on active notebook
  const [thesisDraft, setThesisDraft] = useState('');
  const [savingThesis, setSavingThesis] = useState(false);
  const [thesisSaved, setThesisSaved] = useState(false);

  // Add standalone personal note inside active notebook
  const [addingNote, setAddingNote] = useState(false);
  const [customNoteTitle, setCustomNoteTitle] = useState('');
  const [customNoteBody, setCustomNoteBody] = useState('');

  // Per-item personal judgment note editing
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemNoteDraft, setItemNoteDraft] = useState('');

  const [copiedMd, setCopiedMd] = useState(false);

  useEffect(() => {
    if (notebooks.length > 0 && !notebooks.some((n) => n.id === selectedId)) {
      setSelectedId(notebooks[0].id);
    }
  }, [notebooks, selectedId]);

  const activeNotebook = notebooks.find((n) => n.id === selectedId) ?? notebooks[0] ?? null;

  useEffect(() => {
    setThesisDraft(activeNotebook?.thesisSummary ?? '');
    setThesisSaved(false);
    setEditingItemId(null);
  }, [activeNotebook?.id, activeNotebook?.thesisSummary]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created = await createNotebook({
      title: newTitle.trim(),
      domainTag: newDomain,
      thesisSummary: newThesis.trim() || undefined,
    });
    setSelectedId(created.id);
    setNewTitle('');
    setNewThesis('');
    setShowCreateForm(false);
  };

  const handleSaveThesis = async () => {
    if (!activeNotebook) return;
    setSavingThesis(true);
    await updateNotebook(activeNotebook.id, { thesisSummary: thesisDraft });
    setSavingThesis(false);
    setThesisSaved(true);
    setTimeout(() => setThesisSaved(false), 1600);
  };

  const handleAddCustomNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNotebook || !customNoteTitle.trim() || !customNoteBody.trim()) return;
    await addItemToNotebook(activeNotebook.id, {
      itemType: 'custom_note',
      title: customNoteTitle.trim(),
      excerpt: customNoteBody.trim(),
    });
    setCustomNoteTitle('');
    setCustomNoteBody('');
    setAddingNote(false);
  };

  const handleCopyMarkdown = async () => {
    if (!activeNotebook) return;
    const md = formatNotebookMarkdown(activeNotebook);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownloadMarkdown = () => {
    if (!activeNotebook) return;
    const md = formatNotebookMarkdown(activeNotebook);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeNotebook.title.replace(/[^\w\u4e00-\u9fa5-]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {user && <GuestImportPanel key={user.uid} account={user.displayName || user.email || user.phone || user.uid} />}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {t('个人研报工作区与观点收藏夹', 'Personal Thesis Notebooks')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t(
              '把异动观点、前沿论文、圆桌会诊与科研转化线索归档至研究主题，沉淀你的独立判断并一键导出带原声角标的完整 Markdown 研报。',
              'Curate viewpoints, frontier papers, roundtable memos & lab-to-market signals into thesis notebooks and export clean Markdown briefings with citations.'
            )}
          </p>
        </div>

        <button
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          新建研报主题
        </button>
      </div>

      {/* Inline Create Notebook Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreate}
          className="p-5 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-3"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            新建投资 / 行业研报主题
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="研报名称（如：2027 具身智能与世界模型备忘录）*"
              className="sm:col-span-2 h-9 px-3 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              required
            />
            <select
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value as DomainTag)}
              className="h-9 px-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            >
              {DOMAIN_TAGS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            value={newThesis}
            onChange={(e) => setNewThesis(e.target.value)}
            placeholder="核心研究假设或待验证问题（选填）..."
            className="w-full p-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
            >
              创建主题
            </button>
          </div>
        </form>
      )}

      {/* Main Two-Pane Research Memo Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Notebook List */}
        <aside className="lg:col-span-4 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              我的研报主题
            </span>
            <span className="font-mono tabular-nums text-slate-400">
              {notebooks.length} 本 · {user ? '云端同步' : '本地保存'}
            </span>
          </div>

          {notebooksLoading ? (
            <div className="p-6 text-center text-xs text-slate-400">加载研报工作区...</div>
          ) : notebooks.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              暂无研报主题，点击右上角「新建研报主题」开始沉淀。
            </div>
          ) : (
            <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
              {notebooks.map((nb) => {
                const active = nb.id === activeNotebook?.id;
                return (
                  <div
                    key={nb.id}
                    className={`px-4 py-3.5 transition-colors flex items-start justify-between gap-2 ${
                      active
                        ? 'bg-slate-100/90 dark:bg-slate-800/80'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                    }`}
                  >
                    <button
                      onClick={() => setSelectedId(nb.id)}
                      className="flex-1 text-left min-w-0 space-y-1"
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {nb.title}
                      </p>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{nb.domainTag}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{nb.items.length} 条归档</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatDateShort(nb.updatedAt)}
                        </span>
                      </div>
                    </button>

                    {notebooks.length > 1 && (
                      <button
                        onClick={() => void deleteNotebook(nb.id)}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 shrink-0"
                        title="删除该研报主题"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        {/* Right: Active Notebook Canvas */}
        <section className="lg:col-span-8 space-y-5">
          {!activeNotebook ? (
            <div className="p-12 text-center rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
              请选择或创建一个研报主题开始归档。
            </div>
          ) : (
            <>
              {/* Notebook Header & Export Actions */}
              <div className="p-5 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{activeNotebook.domainTag}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        共 {activeNotebook.items.length} 条证据与摘录
                      </span>
                    </div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {activeNotebook.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => void handleCopyMarkdown()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      {copiedMd ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedMd ? '已复制 Markdown' : '复制研报 Markdown'}
                    </button>
                    <button
                      onClick={handleDownloadMarkdown}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      导出 .md
                    </button>
                  </div>
                </div>

                {/* Core Thesis Hypothesis Box */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      核心投资 / 研究假设（Thesis Summary）
                    </span>
                    <button
                      onClick={() => void handleSaveThesis()}
                      disabled={savingThesis}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                    >
                      {thesisSaved ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      {thesisSaved ? '已保存' : savingThesis ? '保存中...' : '保存假设'}
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={thesisDraft}
                    onChange={(e) => setThesisDraft(e.target.value)}
                    placeholder="写下这份研报的核心主线、待检验假设与时间窗口..."
                    className="w-full p-2.5 text-xs leading-relaxed rounded-md bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                  />
                </div>
              </div>

              <NotebookTrackingPanel key={activeNotebook.id} notebook={activeNotebook} leaders={leaders}
                viewpoints={viewpoints} onSelectEvidence={onSelectEvidence} />
              {/* Collected Items List */}
              <div className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    已归档证据、论文与推演片段
                  </span>
                  <button
                    onClick={() => setAddingNote((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    添加独立研判笔记
                  </button>
                </div>

                {addingNote && (
                  <form
                    onSubmit={handleAddCustomNote}
                    className="p-4 bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 space-y-2.5"
                  >
                    <input
                      type="text"
                      value={customNoteTitle}
                      onChange={(e) => setCustomNoteTitle(e.target.value)}
                      placeholder="笔记标题（如：2027 Q2 电网交付周期跟踪结论）"
                      className="w-full h-8 px-3 text-xs rounded-md bg-white dark:bg-[#141821] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                      required
                    />
                    <textarea
                      rows={3}
                      value={customNoteBody}
                      onChange={(e) => setCustomNoteBody(e.target.value)}
                      placeholder="记录你的交叉验证逻辑、估值思考或行动清单..."
                      className="w-full p-2.5 text-xs rounded-md bg-white dark:bg-[#141821] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                      required
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setAddingNote(false)}
                        className="px-2.5 py-1 text-xs text-slate-500"
                      >
                        取消
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                      >
                        添加到研报本
                      </button>
                    </div>
                  </form>
                )}

                {activeNotebook.items.length === 0 ? (
                  <div className="py-14 px-6 text-center space-y-2">
                    <FileText className="w-6 h-6 text-slate-300 dark:text-slate-700 mx-auto" />
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      该研报主题尚未归档条目。你可以在「近期异动流」「科研→产业追踪」「与大佬对话 / 圆桌会诊」中点击任意一条的「收入研报本」快速归档。
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {activeNotebook.items.map((item, idx) => (
                      <article key={item.id} className="p-5 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                              <span className="font-mono tabular-nums text-slate-400">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-blue-700 dark:text-blue-400">
                                {NOTEBOOK_ITEM_LABELS[item.itemType]}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {formatDateShort(item.createdAt)}
                              </span>
                            </div>
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {item.title}
                            </h3>
                          </div>

                          <button
                            onClick={() => void deleteNotebookItem(activeNotebook.id, item.id)}
                            className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 shrink-0"
                            title="移出研报本"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <p className="text-xs leading-6 text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                          {item.excerpt}
                        </p>

                        {item.viewpoint && (
                          <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <button
                              onClick={() => onOpenLeader(item.viewpoint!.leaderId)}
                              className="inline-flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200 hover:underline"
                            >
                              <LeaderAvatar
                                name={item.viewpoint.leader.name}
                                avatarUrl={item.viewpoint.leader.avatarUrl}
                                initials={item.viewpoint.leader.avatarInitials}
                                tone={item.viewpoint.leader.avatarTone}
                                size="xs"
                              />
                              <span>{item.viewpoint.leader.name}</span>
                              <span className="text-slate-400">
                                {formatDateShort(item.viewpoint.publishedAt)}
                              </span>
                            </button>
                            <button
                              onClick={() => onSelectEvidence(item.viewpoint!)}
                              className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline font-medium"
                            >
                              核验原声证据
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          </div>
                        )}

                        {/* Editable Personal Judgment Note */}
                        {editingItemId === item.id ? (
                          <div className="space-y-2 pt-1">
                            <textarea
                              rows={2}
                              value={itemNoteDraft}
                              onChange={(e) => setItemNoteDraft(e.target.value)}
                              placeholder="写下你的判断、质疑或投资推演..."
                              className="w-full p-2 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => setEditingItemId(null)}
                                className="px-2.5 py-1 text-xs text-slate-500"
                              >
                                取消
                              </button>
                              <button
                                onClick={async () => {
                                  await updateItemNote(activeNotebook.id, item.id, itemNoteDraft);
                                  setEditingItemId(null);
                                }}
                                className="px-3 py-1 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                              >
                                保存笔记
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="pt-1 flex items-start justify-between gap-3 text-xs">
                            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                              <span className="font-medium text-slate-800 dark:text-slate-200">
                                我的判断笔记：
                              </span>
                              {item.personalNote || '（尚未填写）'}
                            </p>
                            <button
                              onClick={() => {
                                setEditingItemId(item.id);
                                setItemNoteDraft(item.personalNote ?? '');
                              }}
                              className="text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
                            >
                              {item.personalNote ? '编辑笔记' : '添加笔记'}
                            </button>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
