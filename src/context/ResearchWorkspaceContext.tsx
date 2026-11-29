import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '../lib/api.ts';
import { useAuth } from './AuthContext.tsx';
import type {
  DomainTag,
  NotebookItemType,
  ResearchNotebookRecord,
  ViewpointRecord,
} from '../types/research.ts';

export interface SaveToNotebookDraft {
  itemType: NotebookItemType;
  viewpointId?: string | null;
  viewpoint?: ViewpointRecord | null;
  title: string;
  excerpt: string;
  defaultNote?: string;
  metadata?: Record<string, unknown>;
}

interface ResearchWorkspaceContextValue {
  // Watchlist
  followedLeaderIds: string[];
  followedDomains: DomainTag[];
  watchlistLoaded: boolean;
  isLeaderFollowed: (leaderId: string) => boolean;
  isDomainFollowed: (domain: DomainTag) => boolean;
  toggleLeaderFollow: (leaderId: string) => Promise<void>;
  toggleDomainFollow: (domain: DomainTag) => Promise<void>;

  // Thesis Notebooks
  notebooks: ResearchNotebookRecord[];
  notebooksLoading: boolean;
  createNotebook: (input: {
    title: string;
    thesisSummary?: string;
    domainTag?: DomainTag;
  }) => Promise<ResearchNotebookRecord>;
  updateNotebook: (
    notebookId: string,
    patch: { title?: string; thesisSummary?: string | null; domainTag?: DomainTag; tracking?: ResearchNotebookRecord['tracking']; markReadId?: string }
  ) => Promise<void>;
  deleteNotebook: (notebookId: string) => Promise<void>;
  addItemToNotebook: (
    notebookId: string,
    input: SaveToNotebookDraft & { personalNote?: string }
  ) => Promise<void>;
  updateItemNote: (notebookId: string, itemId: string, personalNote: string) => Promise<void>;
  deleteNotebookItem: (notebookId: string, itemId: string) => Promise<void>;

  // Global Quick-Save Modal
  saveDraft: SaveToNotebookDraft | null;
  openSaveToNotebook: (draft: SaveToNotebookDraft) => void;
  closeSaveToNotebook: () => void;
}

const GUEST_WATCHLIST_KEY = 'listen_leaders_guest_watchlist_v1';
const GUEST_NOTEBOOKS_KEY = 'listen_leaders_guest_notebooks_v1';

const ResearchWorkspaceContext = createContext<ResearchWorkspaceContextValue | null>(null);

function loadGuestWatchlist(): { leaderIds: string[]; domains: DomainTag[] } {
  try {
    const raw = localStorage.getItem(GUEST_WATCHLIST_KEY);
    if (!raw) return { leaderIds: [], domains: [] };
    const parsed = JSON.parse(raw) as { leaderIds?: string[]; domains?: DomainTag[] };
    return {
      leaderIds: Array.isArray(parsed.leaderIds) ? parsed.leaderIds : [],
      domains: Array.isArray(parsed.domains) ? parsed.domains : [],
    };
  } catch {
    return { leaderIds: [], domains: [] };
  }
}

function loadGuestNotebooks(): ResearchNotebookRecord[] {
  try {
    const raw = localStorage.getItem(GUEST_NOTEBOOKS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ResearchNotebookRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to starter notebook
  }
  const now = new Date().toISOString();
  return [
    {
      id: 'local-default-notebook',
      title: '2027 AI 算力、电力与具身智能投资备忘录',
      thesisSummary:
        '核心跟踪未来 12-36 个月内推理成本曲线、北美电网基荷瓶颈与世界模型在工厂场景的真实转化节奏。',
      domainTag: 'AI与世界模型',
      createdAt: now,
      updatedAt: now,
      items: [],
    },
  ];
}

export function ResearchWorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [followedLeaderIds, setFollowedLeaderIds] = useState<string[]>([]);
  const [followedDomains, setFollowedDomains] = useState<DomainTag[]>([]);
  const [watchlistLoaded, setWatchlistLoaded] = useState(false);

  const [notebooks, setNotebooks] = useState<ResearchNotebookRecord[]>([]);
  const [notebooksLoading, setNotebooksLoading] = useState(false);
  const [saveDraft, setSaveDraft] = useState<SaveToNotebookDraft | null>(null);

  // Sync Watchlist & Notebooks from Cloud SQL (when signed in) or localStorage (guest)
  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      if (!user) {
        const guestWl = loadGuestWatchlist();
        const guestNbs = loadGuestNotebooks();
        if (!cancelled) {
          setFollowedLeaderIds(guestWl.leaderIds);
          setFollowedDomains(guestWl.domains);
          setWatchlistLoaded(true);
          setNotebooks(guestNbs);
          setNotebooksLoading(false);
        }
        return;
      }

      setNotebooksLoading(true);
      try {
        const [wlRes, nbRes] = await Promise.all([
          apiGet<{ leaderIds: string[]; domains: DomainTag[] }>('/api/watchlist'),
          apiGet<{ notebooks: ResearchNotebookRecord[] }>('/api/notebooks'),
        ]);
        if (cancelled) return;
        setFollowedLeaderIds(wlRes.leaderIds ?? []);
        setFollowedDomains(wlRes.domains ?? []);
        setWatchlistLoaded(true);

        if (nbRes.notebooks.length === 0) {
          // Ensure signed-in user starts with 1 clean starter notebook
          const created = await apiPost<{ notebook: ResearchNotebookRecord }>('/api/notebooks', {
            title: '2027 AI 算力、电力与具身智能投资备忘录',
            thesisSummary:
              '核心跟踪未来 12-36 个月内推理成本曲线、北美电网基荷瓶颈与世界模型在工厂场景的真实转化节奏。',
            domainTag: 'AI与世界模型',
          });
          if (!cancelled) {
            setNotebooks([created.notebook]);
          }
        } else {
          setNotebooks(nbRes.notebooks);
        }
      } catch (err) {
        console.error('Failed to load workspace state:', err);
        if (!cancelled) setWatchlistLoaded(true);
      } finally {
        if (!cancelled) setNotebooksLoading(false);
      }
    };

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const persistWatchlist = useCallback(
    async (nextLeaders: string[], nextDomains: DomainTag[]) => {
      setFollowedLeaderIds(nextLeaders);
      setFollowedDomains(nextDomains);
      if (user) {
        try {
          await apiPut('/api/watchlist', { leaderIds: nextLeaders, domains: nextDomains });
        } catch (err) {
          console.error('Failed to save watchlist:', err);
        }
      } else {
        try {
          localStorage.setItem(
            GUEST_WATCHLIST_KEY,
            JSON.stringify({ leaderIds: nextLeaders, domains: nextDomains })
          );
        } catch {
          // ignore storage quota
        }
      }
    },
    [user]
  );

  const toggleLeaderFollow = useCallback(
    async (leaderId: string) => {
      const nextLeaders = followedLeaderIds.includes(leaderId)
        ? followedLeaderIds.filter((id) => id !== leaderId)
        : [...followedLeaderIds, leaderId];
      await persistWatchlist(nextLeaders, followedDomains);
    },
    [followedLeaderIds, followedDomains, persistWatchlist]
  );

  const toggleDomainFollow = useCallback(
    async (domain: DomainTag) => {
      const nextDomains = followedDomains.includes(domain)
        ? followedDomains.filter((d) => d !== domain)
        : [...followedDomains, domain];
      await persistWatchlist(followedLeaderIds, nextDomains);
    },
    [followedLeaderIds, followedDomains, persistWatchlist]
  );

  const saveGuestNotebooks = (next: ResearchNotebookRecord[]) => {
    try {
      localStorage.setItem(GUEST_NOTEBOOKS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const createNotebook = useCallback(
    async (input: { title: string; thesisSummary?: string; domainTag?: DomainTag }) => {
      if (user) {
        const res = await apiPost<{ notebook: ResearchNotebookRecord }>('/api/notebooks', {
          title: input.title,
          thesisSummary: input.thesisSummary ?? null,
          domainTag: input.domainTag ?? 'AI与世界模型',
        });
        setNotebooks((prev) => [res.notebook, ...prev]);
        return res.notebook;
      }
      const now = new Date().toISOString();
      const created: ResearchNotebookRecord = {
        id: `local-nb-${Date.now()}`,
        title: input.title.trim(),
        thesisSummary: input.thesisSummary?.trim() || null,
        domainTag: input.domainTag ?? 'AI与世界模型',
        createdAt: now,
        updatedAt: now,
        items: [],
      };
      setNotebooks((prev) => {
        const next = [created, ...prev];
        saveGuestNotebooks(next);
        return next;
      });
      return created;
    },
    [user]
  );

  const updateNotebook = useCallback(
    async (
      notebookId: string,
      patch: { title?: string; thesisSummary?: string | null; domainTag?: DomainTag; tracking?: ResearchNotebookRecord['tracking']; markReadId?: string }
    ) => {
      if (user) {
        await apiPatch(`/api/notebooks/${encodeURIComponent(notebookId)}`, patch);
      }
      setNotebooks((prev) => {
        const next = prev.map((nb) =>
          nb.id === notebookId
            ? {
                ...nb,
                  tracking: patch.tracking === undefined ? nb.tracking : patch.tracking,
                  readIds: patch.markReadId ? Array.from(new Set([...(nb.readIds ?? []), patch.markReadId])) : nb.readIds,
                title: patch.title !== undefined ? patch.title.trim() : nb.title,
                thesisSummary:
                  patch.thesisSummary !== undefined ? patch.thesisSummary : nb.thesisSummary,
                domainTag: patch.domainTag !== undefined ? patch.domainTag : nb.domainTag,
                updatedAt: new Date().toISOString(),
              }
            : nb
        );
        if (!user) saveGuestNotebooks(next);
        return next;
      });
    },
    [user]
  );

  const deleteNotebook = useCallback(
    async (notebookId: string) => {
      if (user) {
        await apiDelete(`/api/notebooks/${encodeURIComponent(notebookId)}`);
      }
      setNotebooks((prev) => {
        const next = prev.filter((nb) => nb.id !== notebookId);
        if (!user) saveGuestNotebooks(next);
        return next;
      });
    },
    [user]
  );

  const addItemToNotebook = useCallback(
    async (notebookId: string, input: SaveToNotebookDraft & { personalNote?: string }) => {
      if (user) {
        const res = await apiPost<{ item: ResearchNotebookRecord['items'][number] }>(
          `/api/notebooks/${encodeURIComponent(notebookId)}/items`,
          {
            itemType: input.itemType,
            viewpointId: input.viewpointId ?? null,
            title: input.title,
            excerpt: input.excerpt,
            personalNote: input.personalNote?.trim() || null,
            metadata: input.metadata ?? {},
          }
        );
        setNotebooks((prev) =>
          prev.map((nb) =>
            nb.id === notebookId
              ? {
                  ...nb,
                  updatedAt: new Date().toISOString(),
                  items: [res.item, ...nb.items],
                }
              : nb
          )
        );
        return;
      }

      const createdItem: ResearchNotebookRecord['items'][number] = {
        id: `local-item-${Date.now()}`,
        notebookId,
        itemType: input.itemType,
        viewpointId: input.viewpointId ?? null,
        title: input.title.trim(),
        excerpt: input.excerpt.trim(),
        personalNote: input.personalNote?.trim() || null,
        metadata: input.metadata ?? {},
        createdAt: new Date().toISOString(),
        viewpoint: input.viewpoint ?? null,
      };
      setNotebooks((prev) => {
        const next = prev.map((nb) =>
          nb.id === notebookId
            ? {
                ...nb,
                updatedAt: new Date().toISOString(),
                items: [createdItem, ...nb.items],
              }
            : nb
        );
        saveGuestNotebooks(next);
        return next;
      });
    },
    [user]
  );

  const updateItemNote = useCallback(
    async (notebookId: string, itemId: string, personalNote: string) => {
      if (user) {
        await apiPatch(`/api/notebooks/items/${encodeURIComponent(itemId)}`, {
          personalNote: personalNote.trim() || null,
        });
      }
      setNotebooks((prev) => {
        const next = prev.map((nb) =>
          nb.id === notebookId
            ? {
                ...nb,
                items: nb.items.map((it) =>
                  it.id === itemId ? { ...it, personalNote: personalNote.trim() || null } : it
                ),
              }
            : nb
        );
        if (!user) saveGuestNotebooks(next);
        return next;
      });
    },
    [user]
  );

  const deleteNotebookItem = useCallback(
    async (notebookId: string, itemId: string) => {
      if (user) {
        await apiDelete(`/api/notebooks/items/${encodeURIComponent(itemId)}`);
      }
      setNotebooks((prev) => {
        const next = prev.map((nb) =>
          nb.id === notebookId
            ? {
                ...nb,
                items: nb.items.filter((it) => it.id !== itemId),
              }
            : nb
        );
        if (!user) saveGuestNotebooks(next);
        return next;
      });
    },
    [user]
  );

  return (
    <ResearchWorkspaceContext.Provider
      value={{
        followedLeaderIds,
        followedDomains,
        watchlistLoaded,
        isLeaderFollowed: (id) => followedLeaderIds.includes(id),
        isDomainFollowed: (d) => followedDomains.includes(d),
        toggleLeaderFollow,
        toggleDomainFollow,
        notebooks,
        notebooksLoading,
        createNotebook,
        updateNotebook,
        deleteNotebook,
        addItemToNotebook,
        updateItemNote,
        deleteNotebookItem,
        saveDraft,
        openSaveToNotebook: (draft) => setSaveDraft(draft),
        closeSaveToNotebook: () => setSaveDraft(null),
      }}
    >
      {children}
    </ResearchWorkspaceContext.Provider>
  );
}

export function useResearchWorkspace() {
  const ctx = useContext(ResearchWorkspaceContext);
  if (!ctx) {
    throw new Error('useResearchWorkspace must be used within ResearchWorkspaceProvider');
  }
  return ctx;
}
