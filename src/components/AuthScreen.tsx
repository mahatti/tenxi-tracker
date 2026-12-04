"use client";

import { useState, type FormEvent } from "react";
import { HeartPulse, LoaderCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { authError, NAME_MAX } from "@/lib/authErrors";
import { btnPrimary } from "./ui";

const fieldCls = "block rounded-2xl bg-cream px-4 py-3 focus-within:ring-2 focus-within:ring-brand-600";
const inputCls = "w-full bg-transparent text-base text-ink placeholder:text-faint focus:outline-none focus-visible:outline-none";

export default function AuthScreen() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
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
        options: {
          emailRedirectTo: window.location.origin,
          data: name.trim() ? { name: name.trim().replace(/\s+/g, " ") } : undefined,
        },
      });
      if (error) setError(authError(error.message));
      else if (!data.session) {
        setInfo("Pendaftaran berhasil. Cek email Anda dan klik link konfirmasi, lalu masuk.");
        setMode("login");
      }
    }
    setBusy(false);
  }

  function switchTo(m: "login" | "register") {
    setMode(m);
    setError("");
    setInfo("");
  }

  const tab = (m: "login" | "register", label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => switchTo(m)}
      className={`rounded-xl py-2.5 text-base transition ${
        mode === m ? "bg-white font-semibold text-ink shadow-sm" : "font-medium text-muted hover:text-ink"
      }`}
    >
      {label}
    </button>
  );

  return (
    <main className="flex flex-grow items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-brand-600 text-white">
            <HeartPulse className="h-9 w-9" />
          </span>
          <h1 className="mt-3 text-3xl font-semibold text-ink">TensiTrack</h1>
          <p className="mt-1 text-base text-muted">Catat tensi pagi dan malam, pantau perkembangannya.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 rounded-3xl bg-white p-5">
          <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl bg-cream p-1">
            {tab("login", "Masuk")}
            {tab("register", "Daftar")}
          </div>

          {mode === "register" && (
            <label className={fieldCls}>
              <span className="block text-sm text-muted">Nama panggilan (opsional)</span>
              <input
                type="text"
                autoComplete="nickname"
                maxLength={NAME_MAX}
                placeholder="Bapak"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputCls}
              />
            </label>
          )}
          <label className={fieldCls}>
            <span className="block text-sm text-muted">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
            />
          </label>
          <label className={fieldCls}>
            <span className="block text-sm text-muted">Kata sandi</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder={mode === "login" ? "••••••••" : "Minimal 6 karakter"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputCls}
            />
          </label>

          {error && <p className="rounded-2xl bg-[#fcebeb] px-4 py-3 text-[15px] text-[#791f1f]">{error}</p>}
          {info && <p className="rounded-2xl bg-[#eaf3de] px-4 py-3 text-[15px] text-[#27500a]">{info}</p>}

          <button type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
            {busy && <LoaderCircle className="h-5 w-5 animate-spin" />}
            {mode === "login" ? "Masuk" : "Buat akun"}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-muted">Data tersimpan aman dan hanya bisa dilihat oleh Anda.</p>
      </div>
    </main>
  );
}
