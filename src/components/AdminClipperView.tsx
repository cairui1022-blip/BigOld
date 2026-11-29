import { DateDetailsFields } from './DateDetailsFields.tsx';
import type { DateDetails } from '../lib/viewpointDates.ts';
import { hasReviewEvidence, isReviewDue } from '../lib/format.ts';
import React, { useEffect, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiDelete, apiGet, apiPatch, apiPost } from '../lib/api.ts';
import { compressScreenshotFile } from '../lib/imageUpload.ts';
import { useAuth } from '../context/AuthContext.tsx';
import {
  DOMAIN_TAGS,
  LEADER_CATEGORIES,
  PLATFORMS,
  TIME_HORIZONS,
  VERIFICATION_STATUSES,
  VIEWPOINT_TYPES,
} from '../lib/constants.ts';
import {
  formatDateShort,
  HORIZON_LABELS,
  PLATFORM_LABELS,
  VERIFICATION_LABELS,
  VERIFICATION_TEXT_COLORS,
  VIEWPOINT_TYPE_LABELS,
} from '../lib/format.ts';
import type {
  DomainTag,
  LeaderRecord,
  PlatformType,
  TimeHorizon,
  VerificationStatus,
  ViewpointRecord,
  ViewpointType,
} from '../types/research.ts';
import { useAdminDraft } from '../lib/useAdminDraft.ts';
import { ManualSourcePanel, type IntakeProgress, type SupplementInput } from './ManualSourcePanel.tsx';
import { CoveragePanel } from './CoveragePanel.tsx';
import { CandidateReviewPanel } from './CandidateReviewPanel.tsx';
import { LeaderAvatar } from './LeaderAvatar.tsx';
import { SkillEditorPanel } from './SkillEditorPanel.tsx';

export type AdminTab = 'clipper' | 'skills' | 'curate' | 'sources' | 'candidates' | 'coverage';

interface AdminClipperViewProps {
  leaders: LeaderRecord[];
  initialTab?: AdminTab;
  initialSkillLeaderId?: string | null;
  onDataChanged: () => void;
  onSelectEvidence: (vp: ViewpointRecord) => void;
  onOpenChatWithLeader: (leaderId: string) => void;
}

const SAMPLE_CLIPPER_TEXT = `Interviewer: How do you view the software and energy landscape between now and 2029?
Speaker: Over the next 3 years, the bottleneck for deploying enterprise AI agents won't be model intelligence—it will be enterprise data governance and low-latency power infrastructure near metro regions. By 2029, more than 60% of routine ERP workflows will run autonomously with human exception handling. In five years, by 2031, on-site small gas turbines paired with battery buffers will become standard equipment for regional inference clusters.`;

export function AdminClipperView({
  leaders,
  initialTab = 'clipper',
  initialSkillLeaderId = null,
  onDataChanged,
  onSelectEvidence,
  onOpenChatWithLeader,
}: AdminClipperViewProps) {
  const { isAdmin } = useAuth();
  const [queueProgress, setQueueProgress] = useAdminDraft<Record<string, IntakeProgress>>('candidate-progress', {});
  const [supplement, setSupplement] = useState<SupplementInput | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, initialSkillLeaderId]);

  // Clipper state
  const [leaderId, setLeaderId] = useState(leaders[0]?.id ?? '');
  const [platform, setPlatform] = useState<PlatformType>('manual');
  const [sourceUrl, setSourceUrl] = useState('');
  const [title, setTitle] = useState('');
  const [sourceCitation, setSourceCitation] = useState('');
  const [clipperScreenshotUrl, setClipperScreenshotUrl] = useState('');
  const [publishedAt, setPublishedAt] = useState('');
  const [sourceDateVerified, setSourceDateVerified] = useState(false);
  const [editDateDetails, setEditDateDetails] = useState<DateDetails>({});
  const [editPublishedAt, setEditPublishedAt] = useState('');
  const [editSourceDateVerified, setEditSourceDateVerified] = useState(false);
  const [rawText, setRawText] = useState('');
  const [ingesting, setIngesting] = useState(false);
  const [ingestError, setIngestError] = useState<string | null>(null);
  const [ingestResult, setIngestResult] = useState<{
    isNoise: boolean;
    noiseReason: string | null;
    droppedHallucinations: number;
    viewpoints: ViewpointRecord[];
  } | null>(null);

  // Curate / Edit viewpoints state
  const [allVps, setAllVps] = useState<ViewpointRecord[]>([]);
  const [vpsLoading, setVpsLoading] = useState(false);
  const [curateSearch, setCurateSearch] = useState('');
  const [editingVp, setEditingVp] = useState<ViewpointRecord | null>(null);
  const [editSummary, setEditSummary] = useState('');
  const [editEvidenceQuote, setEditEvidenceQuote] = useState('');
  const [editEvidenceTranslation, setEditEvidenceTranslation] = useState('');
  const [editSourceCitation, setEditSourceCitation] = useState('');
  const [editSourceUrl, setEditSourceUrl] = useState('');
  const [editSharedSource, setEditSharedSource] = useState(false);
  const [editTimestampSec, setEditTimestampSec] = useState('');
  const [editScreenshotUrl, setEditScreenshotUrl] = useState('');
  const [editPremise, setEditPremise] = useState('');
  const [editDomain, setEditDomain] = useState<DomainTag>('AI与世界模型');
  const [editType, setEditType] = useState<ViewpointType>('prediction');
  const [editHorizon, setEditHorizon] = useState<TimeHorizon>('3y');
  const [editTargetYear, setEditTargetYear] = useState('');
  const [editVerificationStatus, setEditVerificationStatus] =
    useState<VerificationStatus>('pending');
  const [editVerificationNote, setEditVerificationNote] = useState('');
  const [editVerificationEvidenceUrl, setEditVerificationEvidenceUrl] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [curateError, setCurateError] = useState<string | null>(null);

  // Leader source management state
  const [newName, setNewName] = useState('');
  const [newNameCn, setNewNameCn] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newCategory, setNewCategory] = useState('AI与世界模型');
  const [newXHandle, setNewXHandle] = useState('');
  const [newYtKeywords, setNewYtKeywords] = useState('');
  const [newAvatarUrl, setNewAvatarUrl] = useState('');
  const [addingLeader, setAddingLeader] = useState(false);
  const [sourceError, setSourceError] = useState<string | null>(null);

  // Prompt spec viewer
  const [promptSpec, setPromptSpec] = useState<string>('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useEffect(() => {
    if (!leaderId && leaders.length > 0) {
      setLeaderId(leaders[0].id);
    }
  }, [leaders, leaderId]);

  const loadAllViewpoints = async () => {
    setVpsLoading(true);
    try {
      const res = await apiGet<{ viewpoints: ViewpointRecord[] }>('/api/viewpoints');
      setAllVps(res.viewpoints);
    } catch (err) {
      setCurateError(err instanceof Error ? err.message : '加载观点列表失败');
    } finally {
      setVpsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'curate') {
      void loadAllViewpoints();
    }
    if (activeTab === 'sources' && !promptSpec) {
      apiGet<{ systemPrompt: string }>('/api/prompts-spec')
        .then((res) => setPromptSpec(res.systemPrompt))
        .catch(() => {});
    }
  }, [activeTab, promptSpec]);

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      setIngestError('请先完成管理员身份验证，再执行 AI 拆解入库。');
      return;
    }
    setIngesting(true);
    setIngestError(null);
    setIngestResult(null);
    try {
      const res = await apiPost<{
        isNoise: boolean;
        noiseReason: string | null;
        droppedHallucinations: number;
        viewpoints: ViewpointRecord[];
      }>('/api/clipper/ingest', {
        leaderId,
        platform,
        sourceUrl: sourceUrl.trim() || undefined,
        title: title.trim() || undefined,
        sourceCitation: sourceCitation.trim() || undefined,
        screenshotUrl: clipperScreenshotUrl.trim() || undefined,
        publishedAt,
        sourceDateVerified,
        rawText: rawText.trim() || undefined,
      });
      setIngestResult(res);
      if (res.viewpoints.length > 0) {
        onDataChanged();
      }
    } catch (err) {
      setIngestError(err instanceof Error ? err.message : 'AI 拆解入库失败');
    } finally {
      setIngesting(false);
    }
  };

  const openEditModal = (vp: ViewpointRecord) => {
    setEditingVp(vp);
    setEditDateDetails(vp.dateDetails ?? {});
    setEditPublishedAt(vp.sourcePublishedDate ?? formatDateShort(vp.publishedAt));
    setEditSourceDateVerified(vp.sourceDateVerified);
    setEditSummary(vp.summary);
    setEditEvidenceQuote(vp.evidenceQuote);
    setEditEvidenceTranslation(vp.evidenceTranslation ?? '');
    setEditSourceCitation(vp.sourceCitation ?? '');
    setEditSourceUrl(vp.source?.sourceUrl ?? '');
    setEditSharedSource(false);
    setEditTimestampSec(
      vp.videoTimestampSec !== null && vp.videoTimestampSec !== undefined
        ? String(vp.videoTimestampSec)
        : ''
    );
    setEditScreenshotUrl(vp.screenshotUrl ?? '');
    setEditPremise(vp.reasoningPremise ?? '');
    setEditDomain(vp.domainTag);
    setEditType(vp.viewpointType);
    setEditHorizon(vp.timeHorizon);
    setEditTargetYear(vp.targetYear ? String(vp.targetYear) : '');
    setEditVerificationStatus(vp.verificationStatus ?? 'pending');
    setEditVerificationNote(vp.verificationNote ?? '');
    setEditVerificationEvidenceUrl(vp.verificationEvidenceUrl ?? '');
    setCurateError(null);
  };

  const openExistingViewpoint = async (id: string) => {
    try {
      const { viewpoint } = await apiGet<{ viewpoint: ViewpointRecord }>(`/api/viewpoints/${id}`);
      setActiveTab('curate');
      openEditModal(viewpoint);
    } catch (err) {
      setActiveTab('curate');
      setCurateError(err instanceof Error ? err.message : '加载已有观点失败');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVp) return;
    setSavingEdit(true);
    setCurateError(null);
    try {
      const parsedYear = editTargetYear.trim() ? Number(editTargetYear.trim()) : null;
      const parsedTs = editTimestampSec.trim() ? Number(editTimestampSec.trim()) : null;
      const trimmedSourceUrl = editSourceUrl.trim();
      const sourceUrlChanged =
        trimmedSourceUrl &&
        trimmedSourceUrl !== (editingVp.source?.sourceUrl ?? '') &&
        /^https?:\/\//i.test(trimmedSourceUrl);

      const dateChanged = editPublishedAt !== formatDateShort(editingVp.publishedAt);
      const detailsChanged = JSON.stringify(editDateDetails) !== JSON.stringify(editingVp.dateDetails ?? {});
      await apiPatch(`/api/viewpoints/${editingVp.id}`, {
        summary: editSummary.trim(),
        ...(dateChanged || detailsChanged || sourceUrlChanged ? { dateDetails: editDateDetails } : {}),
        ...(dateChanged ? { publishedAt: editPublishedAt } : {}),
        sourceDateVerified: editSourceDateVerified,
        evidenceQuote: editEvidenceQuote.trim(),
        evidenceTranslation: editEvidenceTranslation.trim() || null,
        sourceCitation: editSourceCitation.trim() || null,
        videoTimestampSec: parsedTs !== null && !Number.isNaN(parsedTs) ? parsedTs : null,
        screenshotUrl: editScreenshotUrl.trim() || null,
        ...(sourceUrlChanged ? { sourceUrl: trimmedSourceUrl, sourceEditScope: editSharedSource ? 'shared' : 'viewpoint' } : {}),
        reasoningPremise: editPremise.trim() || null,
        domainTag: editDomain,
        viewpointType: editType,
        timeHorizon: editHorizon,
        targetYear: parsedYear,
        verificationStatus: editVerificationStatus,
        verificationNote: editVerificationNote.trim() || null,
        verificationEvidenceUrl: editVerificationEvidenceUrl.trim() || null,
      });
      setEditingVp(null);
      await loadAllViewpoints();
      onDataChanged();
    } catch (err) {
      setCurateError(err instanceof Error ? err.message : '保存纠偏失败');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteViewpoint = async (id: string) => {
    setCurateError(null);
    try {
      await apiDelete(`/api/viewpoints/${id}`);
      setAllVps((prev) => prev.filter((v) => v.id !== id));
      onDataChanged();
    } catch (err) {
      setCurateError(err instanceof Error ? err.message : '删除观点失败');
    }
  };

  const handleCreateLeader = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      setSourceError('请先完成管理员身份验证再新增大佬配置。');
      return;
    }
    setAddingLeader(true);
    setSourceError(null);
    try {
      await apiPost('/api/leaders', {
        name: newName,
        nameCn: newNameCn || null,
        title: newTitle,
        company: newCompany,
        category: newCategory,
        xHandle: newXHandle || null,
        avatarUrl: newAvatarUrl.trim() || null,
        youtubeKeywords: newYtKeywords
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setNewName('');
      setNewNameCn('');
      setNewTitle('');
      setNewCompany('');
      setNewXHandle('');
      setNewYtKeywords('');
      setNewAvatarUrl('');
      onDataChanged();
    } catch (err) {
      setSourceError(err instanceof Error ? err.message : '新增大佬失败');
    } finally {
      setAddingLeader(false);
    }
  };

  const handleDeleteLeader = async (id: string) => {
    setSourceError(null);
    try {
      await apiDelete(`/api/leaders/${id}`);
      onDataChanged();
    } catch (err) {
      setSourceError(err instanceof Error ? err.message : '删除大佬失败');
    }
  };

  const [reviewFilter, setReviewFilter] = useState('all');
  const filteredCurate = allVps.filter((v) => {
    if (reviewFilter === 'due' && !isReviewDue(v)) return false;
    if (reviewFilter === 'evidence'
        && (v.viewpointType !== 'prediction' || v.verificationStatus === 'pending' || hasReviewEvidence(v))) return false;
    const q = curateSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      v.summary.toLowerCase().includes(q) ||
      v.leader.name.toLowerCase().includes(q) ||
      v.leader.nameCn?.toLowerCase().includes(q) ||
      v.domainTag.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            后台配置与投喂中心
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            配置每位大佬的价值观/能力/思考方式 Skill、手动投喂长文触发防幻觉拆解入库，并管理信源与观点纠偏。
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 self-start sm:self-auto shrink-0 overflow-x-auto max-w-full">
          {[
            { id: 'skills', label: '大佬 Skill 配置' },
            { id: 'clipper', label: '补充材料' },
            { id: 'candidates', label: '候选审核台' },
            { id: 'coverage', label: '人物覆盖看板' },
            { id: 'curate', label: '观点纠偏管理' },
            { id: 'sources', label: '人物信源与规范' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as AdminTab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === t.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Admin Auth Guard is handled by standalone /admin portal */}

      {/* TAB 0: Leader Skill Configuration */}
      {activeTab === 'skills' && (
        <SkillEditorPanel
          leaders={leaders}
          initialLeaderId={initialSkillLeaderId}
          onSkillUpdated={onDataChanged}
          onOpenChatWithLeader={onOpenChatWithLeader}
        />
      )}

      <div hidden={activeTab !== 'candidates'}>
        <CandidateReviewPanel onImported={onDataChanged} onOpenExisting={openExistingViewpoint}
          queueProgress={queueProgress} onOpenManual={() => setActiveTab('clipper')} onSupplement={input => { setSupplement(input); setActiveTab('clipper'); }} />
      </div>
      <div hidden={activeTab !== 'clipper'}>
        <ManualSourcePanel leaders={leaders} onImported={onDataChanged} onOpenExisting={openExistingViewpoint}
          prefill={supplement} onPrefillUsed={() => setSupplement(null)}
          onQueueProgress={(id, progress) => setQueueProgress(previous => ({ ...previous, [id]: progress }))} />
      </div>

      {activeTab === 'coverage' && <CoveragePanel onReviewPerson={name => {
        setCurateSearch(name);
        setReviewFilter('all');
        setActiveTab('curate');
      }} />}

      {/* TAB 1: Manual Clipper & AI Extraction */}
      {activeTab === 'clipper' && (
        <div className="space-y-4">
          <details className="space-y-3 rounded-lg border border-slate-200 p-4 dark:border-slate-800">
            <summary className="cursor-pointer text-xs font-semibold">高级投喂（指定人物与 AI 拆解）</summary>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleIngest}
            className="lg:col-span-7 p-5 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                投喂原始语料（文本 / 字幕 / URL）
              </h2>
              <button
                type="button"
                onClick={() => {
                  setTitle('2026 访谈节选：企业级智能体与区域电力基础设施');
                  setRawText(SAMPLE_CLIPPER_TEXT);
                  setPlatform('manual');
                }}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                填充测试访谈片段
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  对应大佬
                </span>
                <select
                  value={leaderId}
                  onChange={(e) => setLeaderId(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  required
                >
                  {leaders.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({l.company})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  来源平台
                </span>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as PlatformType)}
                  className="w-full h-9 px-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {PLATFORM_LABELS[p]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  原始发布日期（用于换算目标年份）
                </span>
                <input
                  type="date"
                  value={publishedAt}
                  onChange={(e) => { setSourceDateVerified(false); setPublishedAt(e.target.value); }}
                  className="w-full h-9 px-2.5 text-xs font-mono rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  required
                />
                <span className="block text-xs"><input type="checkbox" checked={sourceDateVerified}
                  onChange={(e) => setSourceDateVerified(e.target.checked)} /> 已核对出处、原话和日期</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  原始链接 URL（可选，支持 YouTube / X / 新闻链接）
                </span>
                <input
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full h-9 px-3 text-xs font-mono rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  访谈/文章标题（可选）
                </span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="例如：Lex Fridman Podcast #452 深度访谈"
                  className="w-full h-9 px-3 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  准确出处标注（选填，用于溯源角标）
                </span>
                <input
                  type="text"
                  value={sourceCitation}
                  onChange={(e) => setSourceCitation(e.target.value)}
                  placeholder="例如：NVIDIA GTC 2025 Keynote · 24:10"
                  className="w-full h-9 px-3 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                  视频关键帧截图存档（选填，YouTube 留空自动存帧）
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={
                      clipperScreenshotUrl.startsWith('data:image/')
                        ? '已选择本地视频截图（待入库）'
                        : clipperScreenshotUrl
                    }
                    onChange={(e) => setClipperScreenshotUrl(e.target.value)}
                    placeholder="粘贴图片链接或点击右侧上传"
                    className="flex-1 min-w-0 h-9 px-2.5 text-xs font-mono rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                  />
                  <label className="inline-flex items-center gap-1 px-2.5 h-9 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    上传
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        try {
                          const dataUrl = await compressScreenshotFile(file);
                          setClipperScreenshotUrl(dataUrl);
                        } catch (err) {
                          setIngestError(err instanceof Error ? err.message : '截图读取失败');
                        }
                      }}
                    />
                  </label>
                  {clipperScreenshotUrl && (
                    <button
                      type="button"
                      onClick={() => setClipperScreenshotUrl('')}
                      className="p-2 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      title="清除截图"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                原始正文 / 访谈文字稿 / 带时间戳字幕（若仅填 URL 将自动尝试抓取）
              </span>
              <textarea
                rows={8}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="粘贴完整发言正文或字幕，AI 将自动执行噪音过滤、50字摘要、逐字证据校验与目标年份换算..."
                className="w-full p-3 text-xs leading-relaxed rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/25"
              />
            </label>

            {ingestError && (
              <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-md px-3 py-2">
                {ingestError}
              </p>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                强制启用 JSON Schema 校验 + 原文逐字匹配防幻觉护栏
              </span>
              <button
                type="submit"
                disabled={ingesting || !isAdmin}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 disabled:opacity-40 transition-opacity whitespace-nowrap shrink-0"
              >
                {ingesting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {ingesting ? 'AI 拆解校验中...' : '立即 AI 拆解并入库'}
              </button>
            </div>
          </form>

          {/* Live Extraction Result Panel */}
          <aside className="lg:col-span-5 p-5 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              结构化拆解结果回执
            </h3>

            {!ingestResult && !ingesting && (
              <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                <p>提交语料后，此处将实时展示入库的原子观点与防幻觉校验结果。</p>
                <p className="text-[11px] text-slate-400">
                  所有提取出的 evidence_quote 均须在原文中精确存在，否则将被后端确定性护栏拦截。
                </p>
              </div>
            )}

            {ingesting && (
              <div className="py-10 text-center space-y-2">
                <Loader2 className="w-5 h-5 animate-spin text-slate-500 mx-auto" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  正在执行结构化抽取、时间换算、原文证据比对与向量化入库...
                </p>
              </div>
            )}

            {ingestResult && (
              <div className="space-y-4">
                <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                  <div className="flex items-center justify-between font-medium text-slate-900 dark:text-slate-100">
                    <span>
                      {ingestResult.isNoise
                        ? '已识别为噪音/无实质观点'
                        : `成功入库 ${ingestResult.viewpoints.length} 条原子观点`}
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      拦截幻觉 {ingestResult.droppedHallucinations} 条
                    </span>
                  </div>
                  {ingestResult.noiseReason && (
                    <p className="text-slate-500 dark:text-slate-400">{ingestResult.noiseReason}</p>
                  )}
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {ingestResult.viewpoints.map((vp) => (
                    <div key={vp.id} className="py-3 first:pt-0 space-y-1.5">
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {vp.domainTag}
                        </span>
                        <span>·</span>
                        <span>{VIEWPOINT_TYPE_LABELS[vp.viewpointType]}</span>
                        {vp.targetYear && (
                          <>
                            <span>·</span>
                            <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400">
                              目标 {vp.targetYear}
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                        {vp.summary}
                      </p>
                      <button
                        onClick={() => onSelectEvidence(vp)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        打开原声抽屉核验
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
            </div>
          </details>
        </div>
      )}

      {/* TAB 2: Viewpoint Curation & Correction */}
      {activeTab === 'curate' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={curateSearch}
              onChange={(e) => setCurateSearch(e.target.value)}
              placeholder="按大佬、赛道或观点关键词检索需要纠偏的条目..."
              className="w-full sm:w-80 h-9 px-3 text-xs rounded-md bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
            />
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              <select aria-label="复盘待办" value={reviewFilter} onChange={event => setReviewFilter(event.target.value)}
                className="mr-3 rounded border border-slate-200 px-2 py-1 dark:border-slate-700 dark:bg-slate-900">
                <option value="all">全部观点</option>
                <option value="due">待复盘</option>
                <option value="evidence">待补证据</option>
              </select>
              共 {filteredCurate.length} 条记录
            </span>
          </div>

          {curateError && (
            <div className="p-3 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-md">
              {curateError}
            </div>
          )}

          <div className="bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[780px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 font-medium w-40">大佬</th>
                    <th className="py-3 px-4 font-medium">核心观点摘要</th>
                    <th className="py-3 px-4 font-medium w-36">赛道 / 性质</th>
                    <th className="py-3 px-4 font-medium w-28 text-right">年份 / 日期</th>
                    <th className="py-3 px-4 font-medium w-28 text-right">纠偏操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                  {vpsLoading ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-400">
                        加载观点资产中...
                      </td>
                    </tr>
                  ) : (
                    filteredCurate.map((vp) => (
                      <tr
                        key={vp.id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {vp.leader.name}
                        </td>
                        <td className="py-3 px-4 text-slate-700 dark:text-slate-300 max-w-md">
                          <button
                            onClick={() => onSelectEvidence(vp)}
                            className="text-left hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                          >
                            {vp.summary}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {vp.domainTag} · {VIEWPOINT_TYPE_LABELS[vp.viewpointType]}
                          {vp.verificationStatus !== 'pending' && (
                            <>
                              {' '}
                              ·{' '}
                              <span
                                className={`font-medium ${VERIFICATION_TEXT_COLORS[vp.verificationStatus]}`}
                              >
                                {VERIFICATION_LABELS[vp.verificationStatus]}
                              </span>
                            </>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {vp.targetYear ? `${vp.targetYear}` : '—'} ·{' '}
                          {formatDateShort(vp.publishedAt).slice(2)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => openEditModal(vp)}
                              disabled={!isAdmin}
                              className="p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
                              title="编辑纠偏"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => void handleDeleteViewpoint(vp.id)}
                              disabled={!isAdmin}
                              className="p-1.5 rounded text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-35"
                              title="删除误读条目"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Leader Sources & Prompts Spec */}
      {activeTab === 'sources' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add Leader + Existing List */}
          <div className="lg:col-span-7 space-y-5">
            <form
              onSubmit={handleCreateLeader}
              className="p-5 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-3.5"
            >
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                新增监控大佬与信源绑定
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="英文/标准姓名（如 Lisa Su）*"
                  className="h-9 px-3 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  required
                />
                <input
                  type="text"
                  value={newNameCn}
                  onChange={(e) => setNewNameCn(e.target.value)}
                  placeholder="中文译名（如 苏姿丰）"
                  className="h-9 px-3 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="text"
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  placeholder="所在公司（如 AMD）*"
                  className="h-9 px-3 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  required
                />
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="头衔（如 Chair & CEO）*"
                  className="h-9 px-3 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  required
                />
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="h-9 px-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  {LEADER_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newXHandle}
                  onChange={(e) => setNewXHandle(e.target.value)}
                  placeholder="X Handle（如 @LisaSu）"
                  className="h-9 px-3 text-xs font-mono rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newYtKeywords}
                  onChange={(e) => setNewYtKeywords(e.target.value)}
                  placeholder="YouTube 检索词或 arXiv 作者关键词（逗号分隔）"
                  className="w-full h-9 px-3 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
                <input
                  type="url"
                  value={newAvatarUrl}
                  onChange={(e) => setNewAvatarUrl(e.target.value)}
                  placeholder="头像图片 URL（选填，留空显示人物缩写）"
                  className="w-full h-9 px-3 text-xs font-mono rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>

              {sourceError && (
                <p className="text-xs text-red-700 dark:text-red-300">{sourceError}</p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={addingLeader || !isAdmin}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 disabled:opacity-40 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {addingLeader ? '保存中...' : '添加大佬配置'}
                </button>
              </div>
            </form>

            <div className="bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-200 dark:divide-slate-800">
              {leaders.map((l) => (
                <div key={l.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <LeaderAvatar
                      name={l.name}
                      avatarUrl={l.avatarUrl}
                      initials={l.avatarInitials}
                      tone={l.avatarTone}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {l.name}
                        {l.nameCn ? ` · ${l.nameCn}` : ''}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {l.company} · {l.xHandle || '未绑定 X'} · YouTube:{' '}
                        {l.youtubeKeywords.join(', ') || '无'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => void handleDeleteLeader(l.id)}
                    disabled={!isAdmin}
                    className="p-1.5 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 disabled:opacity-35 shrink-0"
                    title="移除该大佬"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* prompts.ts Anti-Hallucination Specification Viewer */}
          <aside className="lg:col-span-5 p-5 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
                <Code2 className="w-4 h-4 text-slate-500" />
                提取管道防幻觉 Prompt 规范
              </h3>
              <button
                onClick={async () => {
                  if (!promptSpec) return;
                  await navigator.clipboard.writeText(promptSpec);
                  setCopiedPrompt(true);
                  setTimeout(() => setCopiedPrompt(false), 1600);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedPrompt ? '已复制' : '复制规范'}
              </button>
            </div>

            <pre className="p-3.5 rounded-md bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-[11px] leading-relaxed font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap max-h-[520px] overflow-y-auto">
              {promptSpec || '正在加载提取管道规范...'}
            </pre>
          </aside>
        </div>
      )}

      {/* Edit Viewpoint Correction Modal */}
      {editingVp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 dark:bg-black/70"
          onClick={() => setEditingVp(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                观点与出处纠偏：{editingVp.leader.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingVp(null)}
                className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="flex flex-wrap gap-2 items-center text-xs">
              观点日期
              <input type="date" required value={editPublishedAt} onChange={(event) => {
                setEditPublishedAt(event.target.value); setEditSourceDateVerified(false);
              }} />
            </label>
            <DateDetailsFields details={editDateDetails} onChange={next => { setEditDateDetails(next); setEditSourceDateVerified(false); }} />
            <label className="block text-xs"><input type="checkbox" checked={editSourceDateVerified}
              onChange={(event) => setEditSourceDateVerified(event.target.checked)} /> 已核对出处、原话和日期</label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                核心观点摘要（50字以内）
              </span>
              <textarea
                rows={2}
                value={editSummary}
                onChange={(e) => setEditSummary(e.target.value)}
                className="w-full p-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                required
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                原始文案（原声逐字保留）
              </span>
              <textarea
                rows={3}
                value={editEvidenceQuote}
                onChange={(e) => { setEditSourceDateVerified(false); setEditEvidenceQuote(e.target.value); }}
                className="w-full p-2.5 text-xs leading-relaxed rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                required
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                中文参考译文（可选）
              </span>
              <textarea
                rows={2}
                value={editEvidenceTranslation}
                onChange={(e) => setEditEvidenceTranslation(e.target.value)}
                className="w-full p-2.5 text-xs leading-relaxed rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="sm:col-span-2 block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  准确出处标注
                </span>
                <input
                  type="text"
                  value={editSourceCitation}
                  onChange={(e) => setEditSourceCitation(e.target.value)}
                  placeholder="例如：BG2 Pod · Satya Nadella (45:45)"
                  className="w-full h-9 px-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  视频时间戳（秒）
                </span>
                <input
                  type="number"
                  min={0}
                  value={editTimestampSec}
                  onChange={(e) => setEditTimestampSec(e.target.value)}
                  placeholder="例如 2745"
                  className="w-full h-9 px-2.5 text-xs font-mono rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                原始出处链接 URL
              </span>
              <input
                type="url"
                value={editSourceUrl}
                onChange={(e) => { setEditDateDetails({}); setEditSourceDateVerified(false); setEditSourceUrl(e.target.value); }}
                placeholder="https://..."
                className="w-full h-9 px-2.5 text-xs font-mono rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </label>

            {editingVp.source && editSourceUrl.trim() && editSourceUrl.trim() !== editingVp.source.sourceUrl && (
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={editSharedSource} onChange={event => setEditSharedSource(event.target.checked)} />
                同时修改共用该出处的其他引文，并将其标记为待核对
              </label>
            )}

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                视频关键帧截图存档（支持本地上传或粘贴链接）
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={
                    editScreenshotUrl.startsWith('data:image/')
                      ? '已上传本地截图（点击保存即持久化）'
                      : editScreenshotUrl
                  }
                  onChange={(e) => setEditScreenshotUrl(e.target.value)}
                  placeholder="https://i.ytimg.com/vi/.../hqdefault.jpg"
                  className="flex-1 min-w-0 h-9 px-2.5 text-xs font-mono rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
                <label className="inline-flex items-center gap-1 px-2.5 h-9 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  上传截图
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      try {
                        const dataUrl = await compressScreenshotFile(file);
                        setEditScreenshotUrl(dataUrl);
                      } catch (err) {
                        setCurateError(err instanceof Error ? err.message : '截图读取失败');
                      }
                    }}
                  />
                </label>
                {editScreenshotUrl && (
                  <button
                    type="button"
                    onClick={() => setEditScreenshotUrl('')}
                    className="p-2 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    title="移除截图"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {editScreenshotUrl && (
                <div className="aspect-video w-48 overflow-hidden rounded border border-slate-200 dark:border-slate-800 bg-slate-950">
                  <img
                    src={editScreenshotUrl}
                    alt="视频截图预览"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                推演前提
              </span>
              <input
                type="text"
                value={editPremise}
                onChange={(e) => setEditPremise(e.target.value)}
                className="w-full h-9 px-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">赛道</span>
                <select
                  value={editDomain}
                  onChange={(e) => setEditDomain(e.target.value as DomainTag)}
                  className="w-full h-9 px-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  {DOMAIN_TAGS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">性质</span>
                <select
                  value={editType}
                  onChange={(e) => setEditType(e.target.value as ViewpointType)}
                  className="w-full h-9 px-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  {VIEWPOINT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {VIEWPOINT_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">年限维度</span>
                <select
                  value={editHorizon}
                  onChange={(e) => setEditHorizon(e.target.value as TimeHorizon)}
                  className="w-full h-9 px-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  {TIME_HORIZONS.map((h) => (
                    <option key={h} value={h}>
                      {HORIZON_LABELS[h]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">目标年份</span>
                <input
                  type="number"
                  value={editTargetYear}
                  onChange={(e) => setEditTargetYear(e.target.value)}
                  disabled={editType !== 'prediction' && editHorizon === 'none'}
                  placeholder="2029"
                  className="w-full h-9 px-2.5 text-xs font-mono rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 disabled:opacity-40"
                />
              </label>
            </div>

            {/* Prediction Track Record Calibration Section */}
            {editType === 'prediction' && <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                预测结果复盘
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    复盘结果
                  </span>
                  <select
                    value={editVerificationStatus}
                    onChange={(e) =>
                      setEditVerificationStatus(e.target.value as VerificationStatus)
                    }
                    className="w-full h-9 px-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  >
                    {VERIFICATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {VERIFICATION_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    公开佐证链接
                  </span>
                  <input
                    type="url"
                    value={editVerificationEvidenceUrl}
                    onChange={(e) => setEditVerificationEvidenceUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-9 px-2.5 text-xs font-mono rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  核验说明
                </span>
                <textarea
                  rows={2}
                  value={editVerificationNote}
                  onChange={(e) => setEditVerificationNote(e.target.value)}
                  placeholder="例如：截至 2026 Q3，公开财报与供应链数据显示..."
                  className="w-full p-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </label>
              <p className="text-xs text-slate-500 dark:text-slate-400">新增或修改复盘结果时需填写核验说明和公开佐证链接。</p>
            </div>}

            {curateError && <p role="alert" className="text-xs text-red-700 dark:text-red-400">{curateError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingVp(null)}
                className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-3.5 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
              >
                {savingEdit ? '保存中...' : '保存纠偏'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
