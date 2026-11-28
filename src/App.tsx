import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Database,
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
import { apiGet } from './lib/api.ts';
import type { LeaderRecord, ViewpointRecord } from './types/research.ts';
import { PulseFeedView } from './components/PulseFeedView.tsx';
import { HorizonMatrixView } from './components/HorizonMatrixView.tsx';
import { LeaderProfileView } from './components/LeaderProfileView.tsx';
import { LeaderChatView } from './components/LeaderChatView.tsx';
import { RagSearchView } from './components/RagSearchView.tsx';
import { AdminClipperView, type AdminTab } from './components/AdminClipperView.tsx';
import { EvidenceDrawer } from './components/EvidenceDrawer.tsx';
import { PkModal } from './components/PkModal.tsx';

type NavTab = 'pulse' | 'matrix' | 'leaders' | 'chat' | 'rag' | 'admin';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'pulse', label: '近期异动流', icon: Activity },
  { id: 'matrix', label: '年限对比矩阵', icon: Grid2x2 },
  { id: 'leaders', label: '大佬思想库', icon: Users },
  { id: 'chat', label: '与大佬对话', icon: MessageSquare },
  { id: 'rag', label: '跨大佬问答', icon: Search },
  { id: 'admin', label: '后台与 Skill', icon: Database },
];

function WorkspaceShell() {
  const { user, signInWithGoogle, signOutUser, authError } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('pulse');
  const [selectedLeaderId, setSelectedLeaderId] = useState<string | null>(null);
  const [chatLeaderId, setChatLeaderId] = useState<string | null>(null);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('skills');
  const [adminSkillLeaderId, setAdminSkillLeaderId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Dual Theme (Light / Dark) synced to <html class="dark">
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('theme') === 'dark';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  // Global Research Data
  const [leaders, setLeaders] = useState<LeaderRecord[]>([]);
  const [allViewpoints, setAllViewpoints] = useState<ViewpointRecord[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);

  // Global Evidence Drawer & Dual PK Modal
  const [evidenceVp, setEvidenceVp] = useState<ViewpointRecord | null>(null);
  const [pkOpen, setPkOpen] = useState(false);
  const [pkLeaderA, setPkLeaderA] = useState<string | undefined>(undefined);
  const [pkLeaderB, setPkLeaderB] = useState<string | undefined>(undefined);
  const [pkDomain, setPkDomain] = useState<string>('all');

  const loadCoreData = useCallback(async () => {
    try {
      const [leadersRes, vpsRes] = await Promise.all([
        apiGet<{ leaders: LeaderRecord[] }>('/api/leaders'),
        apiGet<{ viewpoints: ViewpointRecord[] }>('/api/viewpoints'),
      ]);
      setLeaders(leadersRes.leaders);
      setAllViewpoints(vpsRes.viewpoints);
    } catch (err) {
      console.error('Failed to bootstrap research data:', err);
    }
  }, []);

  useEffect(() => {
    void loadCoreData();
  }, [loadCoreData, refreshTick]);

  const allViewpointsMap = useMemo(() => {
    const map = new Map<string, ViewpointRecord>();
    for (const v of allViewpoints) {
      map.set(v.id, v);
    }
    return map;
  }, [allViewpoints]);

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

  const handleEditLeaderSkill = (leaderId: string) => {
    setAdminSkillLeaderId(leaderId);
    setAdminInitialTab('skills');
    setActiveTab('admin');
    setMobileMenuOpen(false);
  };

  const handleGoToClipper = () => {
    setAdminInitialTab('clipper');
    setActiveTab('admin');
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

  const currentTabLabel =
    NAV_ITEMS.find((i) => i.id === activeTab)?.label ?? '近期异动流';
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
            听大佬的话
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
            aria-label="关闭侧边栏"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Workspace Navigation */}
        <nav className="space-y-1" aria-label="主工作台导航">
          {NAV_ITEMS.map((item) => {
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
                <span>{item.label}</span>
              </button>
            );
          })}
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
            <span>发起双人 PK 对比</span>
          </button>
        </div>
      </div>

      {/* Bottom Controls: Theme Toggle + Firebase Auth */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <button
          onClick={() => setDarkMode((d) => !d)}
          className="w-full flex items-center justify-between px-2.5 py-2 text-xs font-medium rounded-md text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/50 dark:hover:bg-slate-800/60 transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {darkMode ? '切换浅色模式' : '切换暗黑模式'}
          </span>
        </button>

        {user ? (
          <div className="px-2.5 py-2 rounded-md bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                {user.displayName || '研究员账号'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {user.email}
              </p>
            </div>
            <button
              onClick={() => void signOutUser()}
              className="p-1.5 rounded text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 shrink-0"
              title="退出登录"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => void signInWithGoogle()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <LogIn className="w-3.5 h-3.5" />
            Google 登录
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
              aria-label="打开菜单"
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
            <span>{leaders.length} 位大佬</span>
            <span aria-hidden="true">·</span>
            <span>{allViewpoints.length} 条原子观点</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => handleStartPk()}
              className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              双人 PK 对比
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {activeTab === 'pulse' && (
            <PulseFeedView
              key={`pulse-${refreshTick}`}
              leaders={leaders}
              onSelectEvidence={setEvidenceVp}
              onOpenLeader={handleOpenLeader}
              onStartPk={(leaderId, domainTag) => handleStartPk(leaderId, domainTag)}
              onGoToClipper={handleGoToClipper}
            />
          )}

          {activeTab === 'matrix' && (
            <HorizonMatrixView
              key={`matrix-${refreshTick}`}
              leaders={leaders}
              allViewpointsMap={allViewpointsMap}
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
              onEditSkill={handleEditLeaderSkill}
              onOpenLeader={handleOpenLeader}
            />
          )}

          {activeTab === 'rag' && (
            <RagSearchView
              onSelectEvidence={setEvidenceVp}
              onOpenLeader={handleOpenLeader}
            />
          )}

          {activeTab === 'admin' && (
            <AdminClipperView
              leaders={leaders}
              initialTab={adminInitialTab}
              initialSkillLeaderId={adminSkillLeaderId}
              onDataChanged={() => setRefreshTick((t) => t + 1)}
              onSelectEvidence={setEvidenceVp}
              onOpenChatWithLeader={handleOpenChatWithLeader}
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
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <WorkspaceShell />
    </AuthProvider>
  );
}
