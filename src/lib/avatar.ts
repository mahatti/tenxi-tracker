"use client";

import { supabase } from "./supabase";

const BUCKET = "avatars";
const SIZE = 256; // px, persegi

/**
 * Potong tengah jadi persegi dan kecilkan ke 256×256 JPEG.
 * Menggambar ulang di canvas juga membuang data tersembunyi foto (EXIF, termasuk lokasi GPS).
 */
export async function squareJpeg(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("not-image");
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error("not-image");
  });
  const side = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff"; // PNG transparan → latar putih
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  bmp.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("not-image"))), "image/jpeg", 0.85),
  );
}

/** Hapus file foto lama di folder pengguna, kecuali `keep`. */
async function removeOld(userId: string, keep?: string) {
  const { data } = await supabase!.storage.from(BUCKET).list(userId);
  const old = (data ?? []).map((f) => `${userId}/${f.name}`).filter((p) => p !== keep);
  if (old.length) await supabase!.storage.from(BUCKET).remove(old);
}

/** Unggah foto profil baru dan simpan link-nya di akun. Mengembalikan link foto. */
export async function uploadAvatar(userId: string, file: File): Promise<string> {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const blob = await squareJpeg(file);
  const path = `${userId}/${Date.now()}.jpg`; // nama baru setiap kali → tidak tertahan cache lama
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000", upsert: false });
  if (error) throw error;
  const url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  const { error: metaError } = await supabase.auth.updateUser({ data: { avatar_url: url } });
  if (metaError) {
    await supabase.storage.from(BUCKET).remove([path]);
    throw metaError;
  }
  await removeOld(userId, path).catch(() => {}); // gagal membersihkan bukan masalah bagi pengguna
  return url;
}

/** Hapus foto profil (file dan link di akun). */
export async function removeAvatar(userId: string) {
  if (!supabase) throw new Error("Supabase belum dikonfigurasi.");
  const { error } = await supabase.auth.updateUser({ data: { avatar_url: null } });
  if (error) throw error;
  await removeOld(userId).catch(() => {});
}

/** Pesan error unggah foto dalam bahasa Indonesia. */
export function avatarError(err: unknown): string {
  const msg = (err as { message?: string })?.message ?? "";
  if (msg === "not-image") return "File ini bukan foto yang bisa dibaca. Pilih foto JPG atau PNG.";
  if (/bucket not found/i.test(msg))
    return "Penyimpanan foto belum disiapkan. Jalankan supabase/avatars.sql di Supabase SQL Editor.";
  if (/row-level security|unauthorized|403/i.test(msg))
    return "Tidak diizinkan menyimpan foto. Pastikan supabase/avatars.sql sudah dijalankan.";
  if (/exceeded|too large|payload/i.test(msg)) return "Foto terlalu besar.";
  if (/failed to fetch|network/i.test(msg)) return "Tidak dapat terhubung ke server. Periksa koneksi internet.";
  return msg || "Foto gagal disimpan.";
}
