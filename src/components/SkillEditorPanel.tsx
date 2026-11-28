import React, { useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Loader2,
  MessageSquare,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { apiGet, apiPost, apiPut } from '../lib/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import type { LeaderRecord, LeaderSkillConfig } from '../types/research.ts';
import { LeaderAvatar } from './LeaderAvatar.tsx';

interface SkillEditorPanelProps {
  leaders: LeaderRecord[];
  initialLeaderId?: string | null;
  onSkillUpdated: () => void;
  onOpenChatWithLeader: (leaderId: string) => void;
}

function StringListEditor({
  label,
  hint,
  items,
  placeholder,
  onChange,
}: {
  label: string;
  hint: string;
  items: string[];
  placeholder: string;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');

  const addItem = () => {
    const val = draft.trim();
    if (!val) return;
    onChange([...items, val]);
    setDraft('');
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">{label}</span>
        <span className="text-[11px] text-slate-400">{hint}</span>
      </div>

      <div className="space-y-1.5">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <span className="text-[11px] font-mono tabular-nums text-slate-400 w-5 shrink-0">
              {String(idx + 1).padStart(2, '0')}
            </span>
            <input
              type="text"
              value={item}
              onChange={(e) => {
                const copy = [...items];
                copy[idx] = e.target.value;
                onChange(copy);
              }}
              className="flex-1 h-8 px-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() => onChange(items.filter((_, i) => i !== idx))}
              className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 shrink-0"
              aria-label="删除条目"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 pt-0.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addItem();
            }
          }}
          placeholder={placeholder}
          className="flex-1 h-8 px-2.5 text-xs rounded-md bg-white dark:bg-[#141821] border border-dashed border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
        />
        <button
          type="button"
          onClick={addItem}
          className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          添加
        </button>
      </div>
    </div>
  );
}

export function SkillEditorPanel({
  leaders,
  initialLeaderId,
  onSkillUpdated,
  onOpenChatWithLeader,
}: SkillEditorPanelProps) {
  const { isAdmin } = useAuth();
  const [selectedId, setSelectedId] = useState<string>(initialLeaderId || leaders[0]?.id || '');
  const [skill, setSkill] = useState<LeaderSkillConfig | null>(null);
  const [compiledPrompt, setCompiledPrompt] = useState('');
  const [viewpointCount, setViewpointCount] = useState(0);
  const [showPromptPreview, setShowPromptPreview] = useState(false);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [distilling, setDistilling] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialLeaderId) {
      setSelectedId(initialLeaderId);
    } else if (!selectedId && leaders.length > 0) {
      setSelectedId(leaders[0].id);
    }
  }, [initialLeaderId, leaders, selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setSavedNotice(null);

    apiGet<{
      skill: LeaderSkillConfig;
      compiledPrompt: string;
      viewpointCount: number;
    }>(`/api/leaders/${encodeURIComponent(selectedId)}/skill`)
      .then((res) => {
        if (cancelled) return;
        setSkill(res.skill);
        setCompiledPrompt(res.compiledPrompt);
        setViewpointCount(res.viewpointCount);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '加载 Skill 失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const selectedLeader = leaders.find((l) => l.id === selectedId) ?? null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !skill) return;
    if (!isAdmin) {
      setError('请先在独立管理端完成管理员验证再保存 Skill 配置。');
      return;
    }
    setSaving(true);
    setError(null);
    setSavedNotice(null);
    try {
      const cleaned: LeaderSkillConfig = {
        ...skill,
        skillName: skill.skillName.trim(),
        personaSummary: skill.personaSummary.trim(),
        speakingStyle: skill.speakingStyle.trim(),
        coreValues: skill.coreValues.map((s) => s.trim()).filter(Boolean),
        coreCapabilities: skill.coreCapabilities.map((s) => s.trim()).filter(Boolean),
        thinkingFrameworks: skill.thinkingFrameworks.map((s) => s.trim()).filter(Boolean),
        evaluationChecklist: skill.evaluationChecklist.map((s) => s.trim()).filter(Boolean),
        redLines: skill.redLines.map((s) => s.trim()).filter(Boolean),
        customSystemPrompt: skill.customSystemPrompt.trim(),
      };
      const res = await apiPut<{ skill: LeaderSkillConfig; compiledPrompt: string }>(
        `/api/leaders/${encodeURIComponent(selectedId)}/skill`,
        cleaned
      );
      setSkill(res.skill);
      setCompiledPrompt(res.compiledPrompt);
      setSavedNotice('Skill 配置已保存生效，立即与该大佬对话将直接调用新配置。');
      onSkillUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存 Skill 失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDistill = async () => {
    if (!selectedId || !isAdmin) return;
    setDistilling(true);
    setError(null);
    setSavedNotice(null);
    try {
      const res = await apiPost<{ skill: LeaderSkillConfig; compiledPrompt: string }>(
        `/api/leaders/${encodeURIComponent(selectedId)}/skill/distill`,
        {}
      );
      setSkill(res.skill);
      setCompiledPrompt(res.compiledPrompt);
      setSavedNotice('已基于该大佬最新入库语料由 AI 重新提炼并保存 Skill。');
      onSkillUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI 重构 Skill 失败');
    } finally {
      setDistilling(false);
    }
  };

  const handleReset = async () => {
    if (!selectedId || !isAdmin) return;
    setResetting(true);
    setError(null);
    setSavedNotice(null);
    try {
      const res = await apiPost<{ skill: LeaderSkillConfig; compiledPrompt: string }>(
        `/api/leaders/${encodeURIComponent(selectedId)}/skill/reset`,
        {}
      );
      setSkill(res.skill);
      setCompiledPrompt(res.compiledPrompt);
      setSavedNotice('已恢复为系统默认 Skill 模板。');
      onSkillUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : '重置失败');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Leader List */}
      <aside className="lg:col-span-4 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            选择要配置 Skill 的大佬
          </span>
          <span className="text-[11px] font-mono tabular-nums text-slate-400">
            {leaders.length} 位
          </span>
        </div>
        <div className="max-h-[680px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
          {leaders.map((leader) => {
            const active = leader.id === selectedId;
            return (
              <button
                key={leader.id}
                onClick={() => setSelectedId(leader.id)}
                className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors ${
                  active
                    ? 'bg-slate-100/90 dark:bg-slate-800/80'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                }`}
              >
                <LeaderAvatar
                  name={leader.name}
                  avatarUrl={leader.avatarUrl}
                  initials={leader.avatarInitials}
                  tone={leader.avatarTone}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {leader.name}
                    </span>
                    <span className="text-[11px] text-slate-400 truncate">
                      {leader.company}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {leader.skillConfig.skillName}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Skill Form Editor */}
      <div className="lg:col-span-8 space-y-4">
        {loading || !skill || !selectedLeader ? (
          <div className="p-8 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-xs text-slate-400 text-center">
            正在加载 Skill 封装配置...
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="p-5 sm:p-6 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-6"
          >
            {/* Editor Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3 min-w-0">
                <LeaderAvatar
                  name={selectedLeader.name}
                  avatarUrl={selectedLeader.avatarUrl}
                  initials={selectedLeader.avatarInitials}
                  tone={selectedLeader.avatarTone}
                  size="md"
                />
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {selectedLeader.name} Skill 配置
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    修改并保存后，「与大佬对话」模块将立即调用最新 Skill
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleDistill()}
                  disabled={distilling || !isAdmin}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
                >
                  {distilling ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  {distilling ? '提炼中...' : 'AI 基于语料重构'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleReset()}
                  disabled={resetting || !isAdmin}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  恢复默认
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChatWithLeader(selectedLeader.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-700 text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  立即与 TA 对话
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            {savedNotice && (
              <div className="p-3 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{savedNotice}</span>
              </div>
            )}

            {/* Core Identity Fields */}
            <div className="grid grid-cols-1 gap-4">
              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Skill 名称
                </span>
                <input
                  type="text"
                  value={skill.skillName}
                  onChange={(e) => setSkill({ ...skill, skillName: e.target.value })}
                  className="w-full h-9 px-3 text-xs font-medium rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  required
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  角色定位与观察视角（Persona Summary）
                </span>
                <textarea
                  rows={2}
                  value={skill.personaSummary}
                  onChange={(e) => setSkill({ ...skill, personaSummary: e.target.value })}
                  className="w-full p-2.5 text-xs leading-relaxed rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  required
                />
              </label>
            </div>

            {/* Structured Cognitive Pillars */}
            <div className="space-y-5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <StringListEditor
                label="01. 核心价值观（Core Values）"
                hint="决定大佬的底层信念与价值排序"
                items={skill.coreValues}
                placeholder="新增一条底层价值观后点击添加..."
                onChange={(next) => setSkill({ ...skill, coreValues: next })}
              />

              <StringListEditor
                label="02. 核心能力圈（Core Capabilities）"
                hint="决定大佬最擅长剖析的问题域与专业深度"
                items={skill.coreCapabilities}
                placeholder="新增一条核心能力圈..."
                onChange={(next) => setSkill({ ...skill, coreCapabilities: next })}
              />

              <StringListEditor
                label="03. 思考方式与分析框架（Thinking Frameworks）"
                hint="决定大佬拆解用户输入的推理方法"
                items={skill.thinkingFrameworks}
                placeholder="新增一条标志性思考框架..."
                onChange={(next) => setSkill({ ...skill, thinkingFrameworks: next })}
              />

              <StringListEditor
                label="04. 审视用户输入的检查清单（Evaluation Checklist）"
                hint="对话中必问的关键核验问题"
                items={skill.evaluationChecklist}
                placeholder="新增一条审视检查问题..."
                onChange={(next) => setSkill({ ...skill, evaluationChecklist: next })}
              />

              <StringListEditor
                label="05. 思维红线与反对方向（Red Lines）"
                hint="触发大佬明确质疑或反对的信号"
                items={skill.redLines}
                placeholder="新增一条思维红线..."
                onChange={(next) => setSkill({ ...skill, redLines: next })}
              />
            </div>

            {/* Speaking Style + Grounding Toggle + Custom System Prompt */}
            <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  表达风格与对话语气（Speaking Style）
                </span>
                <textarea
                  rows={2}
                  value={skill.speakingStyle}
                  onChange={(e) => setSkill({ ...skill, speakingStyle: e.target.value })}
                  className="w-full p-2.5 text-xs leading-relaxed rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  required
                />
              </label>

              <label className="flex items-start gap-2.5 p-3 rounded-md bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={skill.useDatabaseViewpoints}
                  onChange={(e) =>
                    setSkill({ ...skill, useDatabaseViewpoints: e.target.checked })
                  }
                  className="mt-0.5 rounded border-slate-300"
                />
                <div className="text-xs space-y-0.5">
                  <span className="font-medium text-slate-900 dark:text-slate-100 block">
                    对话时自动挂载该大佬已入库的真实原声观点（当前库内 {viewpointCount} 条）
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 block">
                    开启后，大佬回复时将自动引用真实公开观点并生成可点击的 [1] [2] 溯源角标。
                  </span>
                </div>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  高级附加指令（Custom System Prompt）
                </span>
                <textarea
                  rows={3}
                  value={skill.customSystemPrompt}
                  onChange={(e) => setSkill({ ...skill, customSystemPrompt: e.target.value })}
                  placeholder="可选：补充特定回应格式、提问风格或行业侧重指令..."
                  className="w-full p-2.5 text-xs leading-relaxed font-mono rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>

            {/* Compiled Prompt Preview Toggle + Save Button */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setShowPromptPreview((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  {showPromptPreview ? '收起编译后 Skill Prompt 预览' : '预览编译后的完整 Skill System Prompt'}
                </button>

                <button
                  type="submit"
                  disabled={saving || !isAdmin}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  {saving ? '保存中...' : '保存 Skill 配置'}
                </button>
              </div>

              {showPromptPreview && (
                <pre className="p-3.5 rounded-md bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-[11px] leading-relaxed font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap max-h-80 overflow-y-auto">
                  {compiledPrompt}
                </pre>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
