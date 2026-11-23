/**
 * Menyiapkan teks balasan Lira agar enak diucapkan mesin suara:
 * - menghapus markdown, emoji, dan tawa ketik ("wkwk") yang akan dieja huruf per huruf,
 * - menulis utuh singkatan chat & gaul yang sering muncul (gpp → gapapa, bgt → banget),
 * - mengubah elipsis/tanda pisah menjadi jeda alami.
 */
const SPOKEN_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\b(wk){2,}\w*\b/gi, ""],
  [/\b(ha){2,}\b/gi, "haha"],
  [/\bgpp\b/gi, "gapapa"],
  [/\bga(k)?pp\b/gi, "gapapa"],
  [/\bbgt\b/gi, "banget"],
  [/\byg\b/gi, "yang"],
  [/\bdgn\b/gi, "dengan"],
  [/\bkrn\b/gi, "karena"],
  [/\bjd\b/gi, "jadi"],
  [/\bsm\b/gi, "sama"],
  [/\btp\b/gi, "tapi"],
  [/\budh\b/gi, "udah"],
  [/\bblm\b/gi, "belum"],
  [/\bbtw\b/gi, "by the way"],
  [/\bOOT\b/g, "out of topic"],
  [/\bgws\b/gi, "get well soon"],
  [/\bfyi\b/gi, "for your information"],
  [/\bspt\b/gi, "seperti"],
  [/\bklo\b/gi, "kalau"],
  [/\bkalo\b/gi, "kalau"],
  [/\bgak\b/gi, "nggak"],
  [/\bga\b/gi, "nggak"],
];

export function prepareTextForSpeech(raw: string): string {
  let text = raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_~`#>\[\]]/g, "")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/[:;]-?[()DPp]/g, "");

  for (const [pattern, replacement] of SPOKEN_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }

  return text
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/\.{2,}|…/g, ", ")
    .replace(/([!?]){2,}/g, "$1")
    .replace(/\s+([,.!?])/g, "$1")
    .replace(/,\s*,/g, ",")
    .replace(/\s+/g, " ")
    .trim();
}
