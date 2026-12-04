/** Pesan error Supabase Auth dalam bahasa Indonesia. */
export function authError(message: string): string {
  if (/invalid login credentials/i.test(message)) return "Email atau kata sandi salah.";
  if (/email not confirmed/i.test(message)) return "Email belum dikonfirmasi. Buka link konfirmasi yang dikirim ke email Anda.";
  if (/already (been )?registered|already exists/i.test(message)) return "Email ini sudah dipakai akun lain.";
  if (/should be different|same as the old/i.test(message)) return "Kata sandi baru harus berbeda dari yang lama.";
  if (/at least 6 characters|password should be|weak password/i.test(message)) return "Kata sandi minimal 6 karakter.";
  if (/reauthentic|nonce/i.test(message)) return "Demi keamanan, keluar lalu masuk lagi sebelum mengganti kata sandi.";
  if (/invalid.*email|unable to validate email/i.test(message)) return "Alamat email tidak valid.";
  if (/rate limit|too many/i.test(message)) return "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.";
  if (/failed to fetch|network/i.test(message)) return "Tidak dapat terhubung ke server. Periksa koneksi internet.";
  return message;
}

/** Nama sapaan dari metadata akun, atau bagian depan email. */
export function displayName(email?: string, metaName?: unknown): string {
  if (typeof metaName === "string" && metaName.trim()) return metaName.trim();
  const local = (email ?? "")
    .split("@")[0]
    .replace(/[._\-\d]+/g, " ")
    .trim();
  if (!local) return "";
  return local.charAt(0).toUpperCase() + local.slice(1);
}

export const NAME_MAX = 40;
