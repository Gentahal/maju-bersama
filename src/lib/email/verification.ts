import { issueEmailToken } from "@/lib/auth/email-token-store";
import { appBaseUrl, buildVerifyEmail, sendEmail } from "@/lib/email/send";

/** Mengirim email verifikasi untuk akun baru. Tidak pernah melempar galat: pendaftaran tidak boleh gagal karenanya. */
export async function sendVerificationEmailSafely(
  user: { id: string; email: string; name: string },
  origin: string,
): Promise<void> {
  try {
    const token = await issueEmailToken(user.id, "VERIFY");
    const link = `${appBaseUrl(origin)}/verifikasi-email?token=${encodeURIComponent(token)}`;
    await sendEmail({ to: user.email, ...buildVerifyEmail(user.name, link) });
  } catch (error) {
    console.warn("[email] Gagal menyiapkan email verifikasi:", (error as Error).message);
  }
}
