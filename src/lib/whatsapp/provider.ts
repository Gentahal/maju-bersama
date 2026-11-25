/**
 * Lapisan penyedia WhatsApp. Pilih lewat env WHATSAPP_PROVIDER:
 * - "fonnte"  : kirim lewat Fonnte (butuh FONNTE_TOKEN). Mudah dan murah, tetapi bukan jalur resmi Meta.
 * - "console" : tidak mengirim apa pun; pesan hanya dicetak di terminal server (pengembangan lokal).
 * Penyedia resmi (Meta Cloud API) bisa ditambahkan sebagai cabang baru tanpa mengubah pemanggil.
 */
export type WhatsAppProviderName = "fonnte" | "console";

export interface WhatsAppSendResult {
  ok: boolean;
  provider: WhatsAppProviderName;
  /** Alasan singkat bila gagal (tanpa data sensitif). */
  error?: string;
}

export function getWhatsAppProviderName(): WhatsAppProviderName {
  const configured = process.env.WHATSAPP_PROVIDER?.trim().toLowerCase();
  if (configured === "fonnte" && process.env.FONNTE_TOKEN?.trim()) return "fonnte";
  return "console";
}

/** Penyedia "console" tidak mengirim pesan sungguhan; hanya aman dipakai di luar produksi. */
export function isWhatsAppDeliveryReal(): boolean {
  return getWhatsAppProviderName() !== "console";
}

export async function sendWhatsAppMessage(params: {
  /** Nomor internasional tanpa "+", mis. 628123456789. */
  to: string;
  text: string;
}): Promise<WhatsAppSendResult> {
  const provider = getWhatsAppProviderName();

  if (provider === "fonnte") {
    try {
      const res = await fetch("https://api.fonnte.com/send", {
        method: "POST",
        headers: {
          Authorization: process.env.FONNTE_TOKEN!.trim(),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          target: params.to,
          message: params.text,
          countryCode: "62",
        }),
        signal: AbortSignal.timeout(15000),
      });
      const data = (await res.json().catch(() => null)) as {
        status?: boolean;
        reason?: string;
      } | null;
      if (!res.ok || data?.status === false) {
        return {
          ok: false,
          provider,
          error: data?.reason || `HTTP ${res.status}`,
        };
      }
      return { ok: true, provider };
    } catch (error) {
      return { ok: false, provider, error: (error as Error).message };
    }
  }

  if (process.env.NODE_ENV === "production") {
    return {
      ok: false,
      provider,
      error: "Penyedia WhatsApp belum dikonfigurasi (WHATSAPP_PROVIDER / FONNTE_TOKEN).",
    };
  }
  console.info(`[whatsapp:console] ke ${params.to}\n${params.text}`);
  return { ok: true, provider };
}
