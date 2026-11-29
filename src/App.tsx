import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BookMarked,
  FlaskConical,
  Globe,
  Grid2x2,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Scale,
  Search,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { LanguageProvider, useLanguage } from './context/LanguageContext.tsx';
import { ResearchWorkspaceProvider } from './context/ResearchWorkspaceContext.tsx';
import { apiGet } from './lib/api.ts';
import type { LeaderRecord, ViewpointRecord } from './types/research.ts';
import { PulseFeedView } from './components/PulseFeedView.tsx';
import { HorizonMatrixView } from './components/HorizonMatrixView.tsx';
import { PaperProductBridgeView } from './components/PaperProductBridgeView.tsx';
import { LeaderProfileView } from './components/LeaderProfileView.tsx';
import { LeaderChatView } from './components/LeaderChatView.tsx';
import { ThesisNotebookView } from './components/ThesisNotebookView.tsx';
import { RagSearchView } from './components/RagSearchView.tsx';
import { AdminPortalShell } from './components/AdminPortalShell.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { EvidenceDrawer } from './components/EvidenceDrawer.tsx';
import { PkModal } from './components/PkModal.tsx';
import { SaveToNotebookModal } from './components/SaveToNotebookModal.tsx';

type NavTab = 'pulse' | 'matrix' | 'bridge' | 'leaders' | 'chat' | 'notebooks' | 'rag';

const NAV_GROUPS: Array<{
  groupZh: string;
  groupEn: string;
  items: Array<{
    id: NavTab;
    labelZh: string;
    labelEn: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}> = [
  {
    groupZh: '核心投研',
    groupEn: 'Research',
    items: [
      { id: 'pulse', labelZh: '近期异动流', labelEn: 'Pulse Feed', icon: Activity },
      { id: 'matrix', labelZh: '预测时间线', labelEn: 'Forecast Timeline', icon: Grid2x2 },
      { id: 'bridge', labelZh: '科研→产业追踪', labelEn: 'Lab to Market', icon: FlaskConical },
      { id: 'leaders', labelZh: '大佬思想库', labelEn: 'Leaders', icon: Users },
    ],
  },
  {
    groupZh: '推演与沉淀',
    groupEn: 'Synthesis',
    items: [
      { id: 'chat', labelZh: '对话与圆桌', labelEn: 'Leader Chat', icon: MessageSquare },
      { id: 'notebooks', labelZh: '个人研报本', labelEn: 'Notebooks', icon: BookMarked },
      { id: 'rag', labelZh: '跨大佬问答', labelEn: 'Ask Leaders', icon: Search },
    ],
  },
];

const NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

function RootRouter() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const [pendingChatLeaderId, setPendingChatLeaderId] = useState<string | null>(null);

  // Dual Theme (Light / Dark) synced to <html class="dark">
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('theme') === 'dark';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname + window.location.search !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(window.location.pathname);
  }, []);

  if (pathname.startsWith('/admin')) {
    return (
      <AdminPortalShell
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onNavigateUserApp={(chatLeaderId) => {
          if (chatLeaderId) {
            setPendingChatLeaderId(chatLeaderId);
          }
          navigate('/');
        }}
      />
    );
  }

  return (
    <WorkspaceShell
      darkMode={darkMode}
      onToggleDarkMode={() => setDarkMode((d) => !d)}
      initialPendingChatLeaderId={pendingChatLeaderId}
      onClearPendingChatLeader={() => setPendingChatLeaderId(null)}
    />
  );
}

interface WorkspaceShellProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  initialPendingChatLeaderId: string | null;
  onClearPendingChatLeader: () => void;
}

function WorkspaceShell({
  darkMode,
  onToggleDarkMode,
  initialPendingChatLeaderId,
  onClearPendingChatLeader,
}: WorkspaceShellProps) {
  const { user, openAuthModal, signOutUser, authError } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<NavTab>(() => new URLSearchParams(window.location.search).get('tab') === 'matrix' ? 'matrix' : 'pulse');
  const [selectedLeaderId, setSelectedLeaderId] = useState<string | null>(null);
  const [chatLeaderId, setChatLeaderId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (initialPendingChatLeaderId) {
      setChatLeaderId(initialPendingChatLeaderId);
      setActiveTab('chat');
      onClearPendingChatLeader();
    }
  }, [initialPendingChatLeaderId, onClearPendingChatLeader]);

  // Global Research Data
  const [leaders, setLeaders] = useState<LeaderRecord[]>([]);
  const [notebookViewpoints, setNotebookViewpoints] = useState<ViewpointRecord[]>([]);
  const [refreshTick] = useState(0);

  // Global Evidence Drawer & Dual PK Modal
  const [evidenceVp, setEvidenceVp] = useState<ViewpointRecord | null>(null);
  const [pkOpen, setPkOpen] = useState(false);
  const [pkLeaderA, setPkLeaderA] = useState<string | undefined>(undefined);
  const [pkLeaderB, setPkLeaderB] = useState<string | undefined>(undefined);
  const [pkDomain, setPkDomain] = useState<string>('all');

  const loadCoreData = useCallback(async () => {
    try {
      const { leaders: rows } = await apiGet<{ leaders: LeaderRecord[] }>('/api/leaders');
      setLeaders(rows);
    } catch (err) {
      console.error('Failed to bootstrap research data:', err);
    }
  }, []);

  useEffect(() => {
    void loadCoreData();
    window.addEventListener('focus', loadCoreData);
    return () => window.removeEventListener('focus', loadCoreData);
  }, [loadCoreData, refreshTick]);

  useEffect(() => {
    if (activeTab !== 'notebooks') return;
    let active = true;
    const refresh = () => apiGet<{ viewpoints: ViewpointRecord[] }>('/api/viewpoints')
      .then(({ viewpoints }) => { if (active) setNotebookViewpoints(viewpoints); })
      .catch(console.error);
    void refresh();
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      window.removeEventListener('focus', refresh);
    };
  }, [activeTab]);

  const openEvidenceById = async (id: string) => {
    const { viewpoint } = await apiGet<{ viewpoint: ViewpointRecord }>(`/api/viewpoints/${encodeURIComponent(id)}`);
    setEvidenceVp(viewpoint);
  };

  const handleOpenLeader = (leaderId: string) => {
    setSelectedLeaderId(leaderId);
    setActiveTab('leaders');
    setMobileMenuOpen(false);
  };

  const handleOpenChatWithLeader = (leaderId: string) => {
    setChatLeaderId(leaderId);
    setActiveTab('chat');
    setMobileMenuOpen(false);
  };

  const handleStartPk = (leaderAId?: string, domainTag = 'all') => {
    setPkLeaderA(leaderAId);
    setPkLeaderB(undefined);
    setPkDomain(domainTag);
    setPkOpen(true);
  };

  const handleStartPkPair = (leaderAId: string, leaderBId: string, domainTag = 'all') => {
    setPkLeaderA(leaderAId);
    setPkLeaderB(leaderBId);
    setPkDomain(domainTag);
    setPkOpen(true);
  };

  const activeNavItem = NAV_ITEMS.find((i) => i.id === activeTab) ?? NAV_ITEMS[0];
  const currentTabLabel = lang === 'en' ? activeNavItem.labelEn : activeNavItem.labelZh;
  const activeLeaderName =
    activeTab === 'leaders' && selectedLeaderId
      ? leaders.find((l) => l.id === selectedLeaderId)?.name
      : activeTab === 'chat' && chatLeaderId
        ? leaders.find((l) => l.id === chatLeaderId)?.name
        : null;

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between bg-[#F7F8FA] dark:bg-[#0D1016] border-r border-slate-200 dark:border-slate-800/90">
      <div className="p-4 space-y-6">
        {/* Single-line Brand Wordmark */}
        <div className="flex items-center justify-between px-2 pt-1">
          <button
            onClick={() => {
              setActiveTab('pulse');
              setSelectedLeaderId(null);
              setMobileMenuOpen(false);
            }}
            className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            {t('听大佬的话', 'Voice of Leaders')}
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
            aria-label={t('关闭侧边栏', 'Close sidebar')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Workspace Navigation (User-Facing Only — Admin Isolated at /admin) */}
        <nav className="space-y-4" aria-label={t('主工作台导航', 'Main workspace navigation')}>
          {NAV_GROUPS.map((group) => (
            <div key={group.groupZh} className="space-y-1">
              <p className="px-2.5 text-[10px] font-medium tracking-wider uppercase text-slate-400 dark:text-slate-500">
                {lang === 'en' ? group.groupEn : group.groupZh}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      if (item.id !== 'leaders') setSelectedLeaderId(null);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-slate-800/90 text-slate-900 dark:text-slate-50 shadow-2xs border border-slate-200/80 dark:border-slate-700/80'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 border border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{lang === 'en' ? item.labelEn : item.labelZh}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Secondary Tool: Dual PK Trigger */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <button
            onClick={() => {
              handleStartPk();
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-md text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 transition-colors whitespace-nowrap"
          >
            <Scale className="w-4 h-4 shrink-0" />
            <span>{t('发起双人 PK 对比', 'Compare Two Leaders')}</span>
          </button>
        </div>
      </div>

      {/* Bottom Controls: Language Switch + Theme Toggle + Phone/Google Auth */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={toggleLang}
            className="flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-medium rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/50 dark:hover:bg-slate-800/60 transition-colors whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>{lang === 'zh' ? 'English' : '中文'}</span>
          </button>
          <button
            onClick={onToggleDarkMode}
            className="flex items-center justify-center gap-1.5 px-2 py-2 text-xs font-medium rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/50 dark:hover:bg-slate-800/60 transition-colors whitespace-nowrap"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5 shrink-0" /> : <Moon className="w-3.5 h-3.5 shrink-0" />}
            <span>{darkMode ? t('浅色', 'Light') : t('暗黑', 'Dark')}</span>
          </button>
        </div>

        {user ? (
          <div className="px-2.5 py-2 rounded-md bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                {user.displayName || t('研究员账号', 'Researcher')}
              </p>
              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                {user.phone || user.email}
              </p>
            </div>
            <button
              onClick={() => void signOutUser()}
              className="p-1.5 rounded text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 shrink-0"
              title={t('退出登录', 'Sign out')}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={openAuthModal}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{t('登录 / 手机号注册', 'Sign In / Register')}</span>
          </button>
        )}

        {authError && (
          <p className="text-[11px] text-red-600 dark:text-red-400 px-1">{authError}</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] dark:bg-[#0B0D11] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-slate-950/40"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-64 h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual 3-Zone Top Bar */}
        <header className="h-14 px-4 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0E1117]/90 backdrop-blur-xs sticky top-0 z-20 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={t('打开菜单', 'Open menu')}
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
              <span className="font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                {currentTabLabel}
              </span>
              {activeLeaderName && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="truncate text-slate-700 dark:text-slate-300">
                    {activeLeaderName}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 whitespace-nowrap">
            <span>
              {leaders.length} {t('位大佬', 'Leaders')}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {leaders.reduce((total, leader) => total + (leader.viewpointCount ?? 0), 0)} {t('条原子观点', 'Viewpoints')}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={toggleLang}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              aria-label={t('切换中英文', 'Switch language')}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'zh' ? 'EN' : '中文'}</span>
            </button>
            <button
              onClick={() => handleStartPk()}
              className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              {t('双人 PK 对比', 'Dual PK')}
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {activeTab === 'pulse' && (
            <PulseFeedView
              key={`pulse-${refreshTick}`}
              leaders={leaders}
              onOpenEvidenceById={openEvidenceById}
              onSelectEvidence={setEvidenceVp}
              onOpenLeader={handleOpenLeader}
              onStartPk={(leaderId, domainTag) => handleStartPk(leaderId, domainTag)}
            />
          )}

          {activeTab === 'matrix' && (
            <HorizonMatrixView
              key={`matrix-${refreshTick}`}
              leaders={leaders}
              onSelectEvidence={setEvidenceVp}
              onOpenLeader={handleOpenLeader}
              onStartPkPair={handleStartPkPair}
            />
          )}

          {activeTab === 'bridge' && (
            <PaperProductBridgeView
              key={`bridge-${refreshTick}`}
              onSelectEvidence={setEvidenceVp}
              onOpenLeader={handleOpenLeader}
              onStartPkPair={handleStartPkPair}
            />
          )}

          {activeTab === 'leaders' && (
            <LeaderProfileView
              leaders={leaders}
              selectedLeaderId={selectedLeaderId}
              onSelectLeader={setSelectedLeaderId}
              onSelectEvidence={setEvidenceVp}
              onStartPk={(leaderId, domainTag) => handleStartPk(leaderId, domainTag)}
              onChatWithLeader={handleOpenChatWithLeader}
            />
          )}

          {activeTab === 'chat' && (
            <LeaderChatView
              leaders={leaders}
              initialLeaderId={chatLeaderId}
              onSelectEvidence={setEvidenceVp}
              onOpenLeader={handleOpenLeader}
            />
          )}

          {activeTab === 'notebooks' && (
            <ThesisNotebookView
              viewpoints={notebookViewpoints}
              leaders={leaders}
              onSelectEvidence={setEvidenceVp}
              onOpenLeader={handleOpenLeader}
            />
          )}

          {activeTab === 'rag' && (
            <RagSearchView
              onSelectEvidence={setEvidenceVp}
              onOpenLeader={handleOpenLeader}
            />
          )}
        </main>
      </div>

      {/* Global Slide-Over Evidence Drawer */}
      <EvidenceDrawer
        viewpoint={evidenceVp}
        onClose={() => setEvidenceVp(null)}
        onOpenLeader={handleOpenLeader}
        onStartPk={(leaderId, domainTag) => handleStartPk(leaderId, domainTag)}
        onChatWithLeader={handleOpenChatWithLeader}
        onViewpointUpdated={(updated) => {
          setEvidenceVp(updated);
          setNotebookViewpoints((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
        }}
      />

      {/* Global Dual Leader PK Modal */}
      <PkModal
        open={pkOpen}
        leaders={leaders}
        initialLeaderAId={pkLeaderA}
        initialLeaderBId={pkLeaderB}
        initialDomain={pkDomain}
        onClose={() => setPkOpen(false)}
        onSelectEvidence={(vp) => setEvidenceVp(vp)}
      />

      {/* Global Phone / Google Auth Modal */}
      <AuthModal />

      {/* Global Quick-Save to Thesis Notebook Modal */}
      <SaveToNotebookModal />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <ResearchWorkspaceProvider>
          <RootRouter />
        </ResearchWorkspaceProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
