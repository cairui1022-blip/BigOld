import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';

export function useAdminDraft<T>(name: string, initialValue: T) {
  const { adminSessionUser, user } = useAuth();
  const key = `bigold:admin-draft:${adminSessionUser?.uid ?? user?.uid ?? 'console'}:${name}`;
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = sessionStorage.getItem(key);
      return stored === null ? initialValue : JSON.parse(stored) as T;
    } catch {
      return initialValue;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      // A large file can exceed browser storage. The open tab still keeps the review in memory.
    }
  }, [key, value]);
  return [value, setValue] as const;
}
