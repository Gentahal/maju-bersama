"use client";

import servicesData from "@/data/services.json";

const UPTD_PPA = servicesData.services.find((s) => s.id === "uptd-ppa-jabar");

/**
 * Kartu keselamatan statis untuk sinyal kekerasan (KDRT, kekerasan seksual, ancaman).
 * Data kontak diambil dari direktori layanan terverifikasi, bukan dari AI.
 */
export function ViolenceSafetyCard() {
  return (
    <section
      role="note"
      aria-labelledby="kartu-kekerasan-heading"
      className="status-note status-note--crisis stack-3 rounded-2xl p-5"
    >
      <h2 id="kartu-kekerasan-heading" className="t-h3">
        Keselamatanmu yang paling penting
      </h2>
      <p className="t-body prose-measure">
        Kalau ada orang yang menyakiti atau mengancammu, itu bukan salahmu. Ada
        layanan perlindungan resmi yang bisa mendampingi secara gratis dan
        rahasia.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <a href="tel:112" className="btn btn-help w-full sm:w-auto">
          Dalam bahaya sekarang? Telepon 112
        </a>
        {UPTD_PPA?.kontak && (
          <a
            href={`tel:${UPTD_PPA.kontak}`}
            className="btn btn-secondary w-full sm:w-auto"
          >
            Telepon UPTD PPA Jabar
          </a>
        )}
        {UPTD_PPA?.whatsapp && (
          <a
            href={`https://wa.me/${UPTD_PPA.whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary w-full sm:w-auto"
          >
            WhatsApp UPTD PPA Jabar
          </a>
        )}
      </div>
      {UPTD_PPA && (
        <p className="t-meta">
          {UPTD_PPA.jam}. Sumber: {UPTD_PPA.sumber}, dicek{" "}
          {UPTD_PPA.tanggal_verifikasi}.
        </p>
      )}
    </section>
  );
}
