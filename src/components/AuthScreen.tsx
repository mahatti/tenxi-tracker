"use client";

import { useState, type FormEvent } from "react";
import { HeartPulse, LoaderCircle, LogIn, UserPlus } from "lucide-react";
import { supabase } from "@/lib/supabase";

function authError(message: string): string {
  if (/invalid login credentials/i.test(message)) return "Email atau password salah.";
  if (/email not confirmed/i.test(message)) return "Email belum dikonfirmasi. Buka link konfirmasi yang dikirim ke email Anda.";
  if (/already registered/i.test(message)) return "Email ini sudah terdaftar. Silakan masuk.";
  if (/at least 6 characters|password should be/i.test(message)) return "Password minimal 6 karakter.";
  if (/rate limit/i.test(message)) return "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.";
  return message;
}

const inputCls =
  "w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-medical-500 focus:bg-white transition";

export default function AuthScreen() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    setInfo("");
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(authError(error.message));
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) setError(authError(error.message));
      else if (!data.session) {
        setInfo("Pendaftaran berhasil. Cek email Anda dan klik link konfirmasi, lalu masuk.");
        setMode("login");
      }
    }
    setBusy(false);
  }

  return (
    <div className="flex-grow flex items-center justify-center p-4">
      <div className="max-w-sm w-full">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-medical-600 to-teal-500 text-white flex items-center justify-center shadow-md shadow-medical-500/20 mb-3">
            <HeartPulse className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">TensiTrack</h1>
          <p className="text-sm text-slate-500">Pemantau Tekanan Darah & Pulse</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">{mode === "login" ? "Masuk ke akun" : "Buat akun baru"}</h2>

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputCls}
            />
          </div>

          {error && <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{error}</p>}
          {info && (
            <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">{info}</p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 px-4 rounded-xl text-sm font-bold text-white bg-medical-600 hover:bg-medical-700 disabled:opacity-60 shadow-md shadow-medical-600/20 transition flex items-center justify-center gap-2"
          >
            {busy ? (
              <LoaderCircle className="w-4 h-4 animate-spin" />
            ) : mode === "login" ? (
              <LogIn className="w-4 h-4" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            {mode === "login" ? "Masuk" : "Daftar"}
          </button>

          <p className="text-xs text-center text-slate-500">
            {mode === "login" ? "Belum punya akun?" : "Sudah punya akun?"}{" "}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
                setInfo("");
              }}
              className="font-semibold text-medical-700 hover:underline"
            >
              {mode === "login" ? "Daftar" : "Masuk"}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
