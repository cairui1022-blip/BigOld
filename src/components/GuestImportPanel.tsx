import React, {useState} from 'react';
import {apiPost} from '../lib/api.ts';
import type {ResearchNotebookRecord} from '../types/research.ts';

const booksKey = 'listen_leaders_guest_notebooks_v1';
const watchKey = 'listen_leaders_guest_watchlist_v1';

function snapshot() {
  const booksText = localStorage.getItem(booksKey);
  const watchText = localStorage.getItem(watchKey);
  const books = JSON.parse(booksText || '[]') as ResearchNotebookRecord[];
  const watchlist = JSON.parse(watchText || '{"leaderIds":[],"domains":[]}') as {leaderIds:string[];domains:string[]};
  return {books, watchlist, booksText, watchText};
}

export function GuestImportPanel({account}: {account:string}) {
  const [data] = useState(() => {try {return snapshot();} catch {return null;}});
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  if (!data || !(data.books.length + data.watchlist.leaderIds.length + data.watchlist.domains.length)) return null;
  async function submit() {
    if (!data) return;
    setBusy(true);
    try {
      let deviceId = localStorage.getItem('bigold_guest_device');
      if (!deviceId) {
        deviceId = crypto.randomUUID();
        localStorage.setItem('bigold_guest_device',deviceId);
      }
      await apiPost('/api/workspace/import',{deviceId,watchlist:data.watchlist, notebooks:data.books.map(book=>({
        ...book, items:book.items.map(({viewpoint, ...item}) => item),
      }))});
      if (localStorage.getItem(booksKey) === data.booksText) localStorage.removeItem(booksKey);
      if (localStorage.getItem(watchKey) === data.watchText) localStorage.removeItem(watchKey);
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : '导入失败，请重试。'); setBusy(false);
    }
  }
  return <div className="rounded-lg border p-4 text-xs space-y-2">
    <p>此设备有 {data.books.length} 本游客笔记、{data.watchlist.leaderIds.length} 位关注人物及 {data.watchlist.domains.length} 个关注赛道。</p>
    <button className="font-semibold text-blue-700" disabled={busy} onClick={() => void submit()}>
      {busy ? '正在导入…' : '确认导入当前账号 · ' + account}
    </button>
    {error && <p role="alert">{error}</p>}
  </div>;
}
