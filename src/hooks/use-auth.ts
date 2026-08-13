import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session } from "@supabase/supabase-js";

let globalSession: Session | null = null;
let globalLoading = true;
let initialized = false;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

function subscribe(callback: () => void) {
  listeners.add(callback);

  if (!initialized) {
    initialized = true;
    
    supabase.auth.getSession().then(({ data }) => {
      globalSession = data.session;
      globalLoading = false;
      notify();
    });

    supabase.auth.onAuthStateChange((_e, session) => {
      globalSession = session;
      globalLoading = false;
      notify();
    });
  }

  return () => {
    listeners.delete(callback);
  };
}

function getSnapshot() {
  return JSON.stringify({ session: globalSession, loading: globalLoading });
}

let cachedSnapshotStr = "";
let cachedSnapshotObj = { session: null as Session | null, loading: true };

function getParsedSnapshot() {
  const str = getSnapshot();
  if (str !== cachedSnapshotStr) {
    cachedSnapshotStr = str;
    cachedSnapshotObj = { session: globalSession, loading: globalLoading };
  }
  return cachedSnapshotObj;
}

export function useAuth() {
  const state = useSyncExternalStore(subscribe, getParsedSnapshot, getParsedSnapshot);
  return {
    user: state.session?.user ?? null,
    session: state.session,
    loading: state.loading,
    ready: !state.loading,
  };
}
