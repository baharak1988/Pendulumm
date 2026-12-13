/**
 * شش فونت فارسی برای تیتر هیرو. همگی از Google Fonts در index.html بارگذاری می‌شوند.
 * مقدار track برابر 0em است تا حروف متصل فارسی بدون فاصله‌افتادگی رندر شوند.
 */
export const FONTS = {
  vazirmatn: { name: "وزیر (Vazirmatn)", css: "'Vazirmatn', system-ui, sans-serif", track: "0em" },
  lalezar: { name: "لاله‌زار (پوستری)", css: "'Lalezar', 'Vazirmatn', system-ui, sans-serif", track: "0em" },
  rubik: { name: "روبیک (هندسی)", css: "'Rubik', 'Vazirmatn', system-ui, sans-serif", track: "0em" },
  readex: { name: "ریدکس پرو (استارتاپی)", css: "'Readex Pro', 'Vazirmatn', system-ui, sans-serif", track: "0em" },
  ibm: { name: "آی‌بی‌ام پلکس (فنی)", css: "'IBM Plex Sans Arabic', 'Vazirmatn', system-ui, sans-serif", track: "0em" },
  markazi: { name: "مرکزی (کلاسیک)", css: "'Markazi Text', 'Vazirmatn', serif", track: "0em" },
} as const;

export type FontKey = keyof typeof FONTS;
