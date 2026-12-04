"use client";

import { useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { Camera, Check, LoaderCircle, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { authError, displayName, NAME_MAX } from "@/lib/authErrors";
import { avatarError, removeAvatar, uploadAvatar } from "@/lib/avatar";
import { Avatar, btnPrimary, Modal, SheetHeader } from "./ui";

const fieldCls = "block rounded-2xl bg-cream px-4 py-3 focus-within:ring-2 focus-within:ring-brand-600";
const inputCls =
  "w-full bg-transparent text-base text-ink placeholder:text-faint focus:outline-none focus-visible:outline-none";

type Status = { kind: "idle" } | { kind: "busy" } | { kind: "error" | "ok"; text: string };

/** Satu bagian formulir dengan tombol simpan dan pesan hasilnya sendiri. */
function Section({
  title,
  hint,
  status,
  submitLabel,
  onSubmit,
  children,
}: {
  title: string;
  hint?: string;
  status: Status;
  submitLabel: string;
  onSubmit: () => void;
  children: ReactNode;
}) {
  function handle(e: FormEvent) {
    e.preventDefault();
    onSubmit();
  }
  return (
    <form onSubmit={handle} className="space-y-3 rounded-3xl bg-white p-4">
      <div>
        <h3 className="text-base font-semibold text-ink">{title}</h3>
        {hint && <p className="text-sm text-muted">{hint}</p>}
      </div>
      {children}
      {status.kind === "error" && (
        <p className="rounded-2xl bg-[#fcebeb] px-4 py-3 text-[15px] text-[#791f1f]">{status.text}</p>
      )}
      {status.kind === "ok" && (
        <p className="flex items-start gap-2 rounded-2xl bg-[#eaf3de] px-4 py-3 text-[15px] text-[#27500a]">
          <Check className="mt-0.5 h-5 w-5 shrink-0" />
          {status.text}
        </p>
      )}
      <button type="submit" disabled={status.kind === "busy"} className={`${btnPrimary} w-full !py-3`}>
        {status.kind === "busy" && <LoaderCircle className="h-5 w-5 animate-spin" />}
        {submitLabel}
      </button>
    </form>
  );
}

export default function ProfileSheet({
  open,
  onClose,
  user,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  user: User;
  onSaved: (message: string) => void;
}) {
  return (
    <Modal open={open} onClose={onClose} label="Profil">
      {/* Dipasang ulang setiap kali dibuka, jadi formulir selalu terisi dari data akun terbaru */}
      {open && <ProfileForms user={user} onClose={onClose} onSaved={onSaved} />}
    </Modal>
  );
}

function ProfileForms({
  user,
  onClose,
  onSaved,
}: {
  user: User;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const savedName = typeof user.user_metadata?.name === "string" ? user.user_metadata.name : "";
  const [name, setName] = useState(savedName);
  const [email, setEmail] = useState(user.email ?? "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [nameStatus, setNameStatus] = useState<Status>({ kind: "idle" });
  const [emailStatus, setEmailStatus] = useState<Status>({ kind: "idle" });
  const [passStatus, setPassStatus] = useState<Status>({ kind: "idle" });

  const shown = displayName(user.email, name);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    typeof user.user_metadata?.avatar_url === "string" ? user.user_metadata.avatar_url : null,
  );
  const [photoStatus, setPhotoStatus] = useState<Status>({ kind: "idle" });
  const photoRef = useRef<HTMLInputElement>(null);

  async function handlePhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // agar foto yang sama bisa dipilih lagi
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setPhotoStatus({ kind: "error", text: "Foto terlalu besar (maksimal 25 MB)." });
      return;
    }
    setPhotoStatus({ kind: "busy" });
    try {
      setAvatarUrl(await uploadAvatar(user.id, file));
      setPhotoStatus({ kind: "ok", text: "Foto profil disimpan." });
    } catch (err) {
      setPhotoStatus({ kind: "error", text: avatarError(err) });
    }
  }

  async function deletePhoto() {
    setPhotoStatus({ kind: "busy" });
    try {
      await removeAvatar(user.id);
      setAvatarUrl(null);
      setPhotoStatus({ kind: "ok", text: "Foto profil dihapus." });
    } catch (err) {
      setPhotoStatus({ kind: "error", text: avatarError(err) });
    }
  }
  const pendingEmail = user.new_email; // perubahan email yang menunggu konfirmasi

  async function saveName() {
    if (!supabase) return;
    const clean = name.trim().replace(/\s+/g, " ");
    if (clean === savedName) {
      setNameStatus({ kind: "ok", text: "Nama sudah tersimpan." });
      return;
    }
    setNameStatus({ kind: "busy" });
    const { error } = await supabase.auth.updateUser({ data: { name: clean } });
    if (error) return setNameStatus({ kind: "error", text: authError(error.message) });
    setName(clean);
    setNameStatus({ kind: "idle" });
    onSaved(clean ? `Nama disimpan. Halo, ${clean}!` : "Nama dihapus.");
  }

  async function saveEmail() {
    if (!supabase) return;
    const next = email.trim().toLowerCase();
    if (next === (user.email ?? "").toLowerCase()) {
      setEmailStatus({ kind: "error", text: "Ini sudah email Anda sekarang." });
      return;
    }
    setEmailStatus({ kind: "busy" });
    const { error } = await supabase.auth.updateUser({ email: next }, { emailRedirectTo: window.location.origin });
    if (error) return setEmailStatus({ kind: "error", text: authError(error.message) });
    setEmailStatus({
      kind: "ok",
      text: `Link konfirmasi dikirim ke ${next}. Email baru berlaku setelah link itu dibuka (Supabase mungkin juga meminta konfirmasi dari email lama).`,
    });
  }

  async function savePassword() {
    if (!supabase) return;
    if (password.length < 6) return setPassStatus({ kind: "error", text: "Kata sandi minimal 6 karakter." });
    if (password !== confirm) return setPassStatus({ kind: "error", text: "Kedua kata sandi tidak sama." });
    setPassStatus({ kind: "busy" });
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return setPassStatus({ kind: "error", text: authError(error.message) });
    setPassword("");
    setConfirm("");
    setPassStatus({ kind: "ok", text: "Kata sandi diganti. Pakai kata sandi baru saat masuk berikutnya." });
  }

  return (
    <>
      <SheetHeader title="Profil" onClose={onClose} />

      <div className="mb-4 flex flex-col items-center gap-3 rounded-3xl bg-white p-5 text-center">
        <div className="relative">
          <Avatar url={avatarUrl} name={shown} className="h-24 w-24 text-4xl" />
          {photoStatus.kind === "busy" && (
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-ink/40">
              <LoaderCircle className="h-8 w-8 animate-spin text-white" />
            </span>
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate text-xl font-semibold text-ink">{shown || "Tanpa nama"}</p>
          <p className="truncate text-[15px] text-muted">{user.email}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            disabled={photoStatus.kind === "busy"}
            onClick={() => photoRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-2 text-[15px] font-medium text-brand-700 transition hover:bg-brand-100 disabled:opacity-60"
          >
            <Camera className="h-5 w-5" /> {avatarUrl ? "Ganti foto" : "Tambah foto"}
          </button>
          {avatarUrl && (
            <button
              type="button"
              disabled={photoStatus.kind === "busy"}
              onClick={deletePhoto}
              className="inline-flex items-center gap-2 rounded-full bg-cream px-4 py-2 text-[15px] font-medium text-[#a32d2d] transition hover:bg-cream-deep disabled:opacity-60"
            >
              <Trash2 className="h-5 w-5" /> Hapus foto
            </button>
          )}
        </div>
        <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
        {photoStatus.kind === "error" && (
          <p className="w-full rounded-2xl bg-[#fcebeb] px-4 py-3 text-left text-[15px] text-[#791f1f]">
            {photoStatus.text}
          </p>
        )}
        {photoStatus.kind === "ok" && <p className="text-[15px] text-brand-700">{photoStatus.text}</p>}
      </div>

      <div className="space-y-3">
        <Section
          title="Nama"
          hint="Dipakai untuk sapaan di halaman utama."
          status={nameStatus}
          submitLabel="Simpan nama"
          onSubmit={saveName}
        >
          <label className={fieldCls}>
            <span className="block text-sm text-muted">Nama panggilan</span>
            <input
              type="text"
              autoComplete="nickname"
              maxLength={NAME_MAX}
              placeholder="Bapak"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setNameStatus({ kind: "idle" });
              }}
              className={inputCls}
            />
          </label>
        </Section>

        <Section
          title="Email"
          hint="Untuk masuk ke akun ini."
          status={emailStatus}
          submitLabel="Ganti email"
          onSubmit={saveEmail}
        >
          <label className={fieldCls}>
            <span className="block text-sm text-muted">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setEmailStatus({ kind: "idle" });
              }}
              className={inputCls}
            />
          </label>
          {pendingEmail && emailStatus.kind !== "ok" && (
            <p className="px-1 text-sm text-[#854f0b]">Menunggu konfirmasi untuk {pendingEmail}.</p>
          )}
        </Section>

        <Section title="Kata sandi" status={passStatus} submitLabel="Ganti kata sandi" onSubmit={savePassword}>
          <label className={fieldCls}>
            <span className="block text-sm text-muted">Kata sandi baru</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="Minimal 6 karakter"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setPassStatus({ kind: "idle" });
              }}
              className={inputCls}
            />
          </label>
          <label className={fieldCls}>
            <span className="block text-sm text-muted">Ulangi kata sandi baru</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                setPassStatus({ kind: "idle" });
              }}
              className={inputCls}
            />
          </label>
        </Section>
      </div>
    </>
  );
}
