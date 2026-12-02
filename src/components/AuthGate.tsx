"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { HeartPulse } from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import AuthScreen from "./AuthScreen";
import Tracker from "./Tracker";

export default function AuthGate() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!isSupabaseConfigured) return <SetupNotice />;
  if (session === undefined) {
    return <div className="flex flex-grow items-center justify-center text-base text-muted">Memuat TensiTrack…</div>;
  }
  if (!session) return <AuthScreen />;
  return <Tracker key={session.user.id} user={session.user} />;
}

function SetupNotice() {
  return (
    <div className="flex flex-grow items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-3 rounded-3xl bg-white p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-600 text-white">
            <HeartPulse className="h-6 w-6" />
          </span>
          <h1 className="text-xl font-semibold text-ink">Supabase belum terhubung</h1>
        </div>
        <p className="text-[15px] leading-relaxed text-muted">
          Isi <code className="rounded bg-cream px-1">NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
          <code className="rounded bg-cream px-1">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> di{" "}
          <code className="rounded bg-cream px-1">.env.local</code> (atau Environment Variables di Vercel), lalu jalankan
          ulang atau deploy ulang.
        </p>
      </div>
    </div>
  );
}
