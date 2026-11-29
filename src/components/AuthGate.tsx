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
    return <div className="flex-grow flex items-center justify-center text-sm text-slate-400">Memuat TensiTrack…</div>;
  }
  if (!session) return <AuthScreen />;
  return <Tracker key={session.user.id} user={session.user} />;
}

function SetupNotice() {
  return (
    <div className="flex-grow flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-medical-600 to-teal-500 text-white flex items-center justify-center">
            <HeartPulse className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">Supabase belum terhubung</h1>
        </div>
        <p className="text-sm text-slate-600">
          Buat file <code className="px-1 rounded bg-slate-100">.env.local</code> di folder proyek (salin dari{" "}
          <code className="px-1 rounded bg-slate-100">.env.example</code>), isi URL dan publishable key dari Supabase,
          lalu jalankan ulang <code className="px-1 rounded bg-slate-100">npm run dev</code>.
        </p>
      </div>
    </div>
  );
}
