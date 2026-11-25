/**
 * Normalisasi nomor telepon Indonesia ke format internasional tanpa "+" (mis. 628123456789).
 * Menerima: 08123456789, 8123456789, +62 812-3456-789, 628123456789.
 * Mengembalikan null bila bukan nomor seluler Indonesia yang masuk akal.
 */
export function normalizeIndonesianPhone(input: string): string | null {
  let digits = input.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith("8")) digits = `62${digits}`;
  // Seluler Indonesia: 62 8xx + 8–11 digit
  if (!/^628\d{8,11}$/.test(digits)) return null;
  return digits;
}

/** Menyamarkan nomor untuk ditampilkan: +62 812-****-789 */
export function maskPhone(phone: string): string {
  if (phone.length < 8) return "+" + phone;
  const local = phone.slice(2);
  return `+62 ${local.slice(0, 3)}-****-${local.slice(-3)}`;
}
