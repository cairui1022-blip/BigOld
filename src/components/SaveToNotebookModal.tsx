import React, { useEffect, useState } from 'react';
import { BookmarkCheck, Loader2, Plus, X } from 'lucide-react';
import { DOMAIN_TAGS, type DomainTag } from '../lib/constants.ts';
import { NOTEBOOK_ITEM_LABELS } from '../lib/format.ts';
import { useResearchWorkspace } from '../context/ResearchWorkspaceContext.tsx';

export function SaveToNotebookModal() {
  const {
    saveDraft,
    closeSaveToNotebook,
    notebooks,
    createNotebook,
    addItemToNotebook,
  } = useResearchWorkspace();

  const [selectedNotebookId, setSelectedNotebookId] = useState<string>('');
  const [creatingNew, setCreatingNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDomain, setNewDomain] = useState<DomainTag>('AI与世界模型');
  const [personalNote, setPersonalNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedDone, setSavedDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!saveDraft) return;
    setSelectedNotebookId(notebooks[0]?.id ?? '');
    setCreatingNew(notebooks.length === 0);
    setNewTitle('');
    setPersonalNote(saveDraft.defaultNote ?? '');
    setSavedDone(false);
    setError(null);
  }, [saveDraft, notebooks]);

  if (!saveDraft) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      let targetId = selectedNotebookId;
      if (creatingNew || !targetId) {
        if (!newTitle.trim()) {
          setError('请输入新研报主题名称');
          setSaving(false);
          return;
        }
        const created = await createNotebook({
          title: newTitle.trim(),
          domainTag: newDomain,
        });
        targetId = created.id;
      }

      await addItemToNotebook(targetId, {
        ...saveDraft,
        personalNote,
      });
      setSavedDone(true);
      setTimeout(() => {
        closeSaveToNotebook();
      }, 650);
    } catch (err) {
      setError(err instanceof Error ? err.message : '收入研报本失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 dark:bg-black/70 backdrop-blur-[1px]"
      onClick={closeSaveToNotebook}
      role="dialog"
      aria-modal="true"
      aria-label="收藏到个人研报本"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-xl bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              收藏到个人研报工作区
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {NOTEBOOK_ITEM_LABELS[saveDraft.itemType]} · 归档后可附注个人判断并一键导出 Markdown
            </p>
          </div>
          <button
            type="button"
            onClick={closeSaveToNotebook}
            className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
            aria-label="关闭"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Preview of Item Being Saved */}
        <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-1">
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
            {saveDraft.title}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
            {saveDraft.excerpt}
          </p>
        </div>

        {/* Notebook Selector or Quick-Create */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              目标研报主题
            </span>
            {notebooks.length > 0 && (
              <button
                type="button"
                onClick={() => setCreatingNew((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
              >
                <Plus className="w-3 h-3" />
                {creatingNew ? '选择已有研报本' : '新建研报主题'}
              </button>
            )}
          </div>

          {creatingNew ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="如：2027 具身智能投资备忘录"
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
          ) : (
            <select
              value={selectedNotebookId}
              onChange={(e) => setSelectedNotebookId(e.target.value)}
              className="w-full h-9 px-3 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            >
              {notebooks.map((nb) => (
                <option key={nb.id} value={nb.id}>
                  {nb.title}（{nb.items.length} 条）
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Personal Note */}
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
            我的独立判断笔记（选填）
          </span>
          <textarea
            rows={3}
            value={personalNote}
            onChange={(e) => setPersonalNote(e.target.value)}
            placeholder="记录你对这条观点/论文/会诊结论的认可点、质疑或关联投资标的..."
            className="w-full p-2.5 text-xs leading-relaxed rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />
        </label>

        {error && (
          <p className="text-xs text-red-700 dark:text-red-300">{error}</p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={closeSaveToNotebook}
            className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={saving || savedDone}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : savedDone ? (
              <BookmarkCheck className="w-3.5 h-3.5 text-emerald-500" />
            ) : null}
            {savedDone ? '已收入研报本' : saving ? '保存中...' : '确认收入研报本'}
          </button>
        </div>
      </form>
    </div>
  );
}
