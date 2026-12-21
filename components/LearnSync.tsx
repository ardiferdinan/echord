"use client";
import { useEffect, useRef } from "react";
import { mergeProgress, useLearnProgress, type LearnProgress } from "@/lib/storage";

const KEY = "echord:learn";
const OWNER = "echord:learn-owner"; // account whose progress this browser holds

/** Save this browser's progress to the account now (before signing out). */
export async function pushLearn() {
  try {
    const data = localStorage.getItem(KEY);
    if (data && localStorage.getItem(OWNER)) await fetch("/api/learn", { method: "PUT", body: data, keepalive: true });
  } catch {}
}
/** Forget the account's progress in this browser (signing out). */
export function clearLocalLearn() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(OWNER);
  } catch {}
}

/**
 * Echord Learn progress belongs to the account. On load the account's copy is merged with this browser's
 * (finished lessons only ever add up); another account's leftover copy is replaced. Then changes are saved.
 */
export function LearnSync() {
  const [progress, setProgress] = useLearnProgress();
  const ready = useRef(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const r = await fetch("/api/learn").catch(() => null);
      if (!alive || !r?.ok) return;
      const { userId, data } = (await r.json()) as { userId: number; data: LearnProgress | null };
      const owner = localStorage.getItem(OWNER);
      const remote = data ?? { done: [] };
      setProgress((local) => (owner && owner !== String(userId) ? remote : mergeProgress(local, remote)));
      localStorage.setItem(OWNER, String(userId));
      ready.current = true;
    })();
    return () => {
      alive = false;
    };
  }, [setProgress]);

  useEffect(() => {
    if (!ready.current) return;
    const t = setTimeout(() => {
      fetch("/api/learn", { method: "PUT", body: JSON.stringify(progress), keepalive: true }).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [progress]);

  return null;
}
