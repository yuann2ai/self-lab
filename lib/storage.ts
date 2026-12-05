"use client";
import { useSyncExternalStore } from "react";
import type { ScanInput } from "./scan";

const KEY = "sas:scan:v1";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}
function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** 스캔 입력은 이 브라우저에만 저장된다(서버 전송 없음). */
export function saveScan(input: ScanInput & { createdAt: string }) {
  try {
    localStorage.setItem(KEY, JSON.stringify(input));
  } catch {}
  emit();
}
export function clearScan() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
  emit();
}

/** undefined = 아직 hydrate 전, null = 저장된 스캔 없음 */
export function useStoredScanRaw(): string | null | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}

export function useHash(): string | undefined {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("hashchange", cb);
      return () => window.removeEventListener("hashchange", cb);
    },
    () => window.location.hash,
    () => undefined,
  );
}
