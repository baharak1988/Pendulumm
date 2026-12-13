import type { PendulumOptions } from "@/src/lib/pendulum/engine";
import type { FontKey } from "@/src/data/fonts";

/**
 * پیکربندی متن، لینک‌ها و رنگ‌های هیرو.
 * با تغییر این فایل، تمام صفحه و کاشی سه‌بعدی به‌طور خودکار هماهنگ می‌شوند.
 */
export type Site = PendulumOptions & {
  title: string;
  description: string;
  brand: string;
  brandSub: string;
  brandHref?: string;
  cta: { label: string; href: string };
  tagline: string;
  link: { label: string; href: string };
  font: FontKey;
};

export const SITE: Site = {
  title: "webeta — با ما حله",
  description: "طراحی برند، وب‌سایت، اپلیکیشن و رشد کسب‌وکارهای پیشرو.",

  brand: "webeta",
  brandSub: "",
  brandHref: "https://webeta.ir",
  cta: { label: "شروع گفتگو", href: "#contact" },

  questions: [
    { text: "برندینگ می‌خوای؟", link: "#branding" },
    { text: "سایت لازمه؟", link: "#websites" },
    { text: "اپلیکیشن می‌خوای؟", link: "#apps" },
    { text: "فروش بیشتر؟", link: "#growth" },
    { text: "سئو لازمه؟", link: "#seo" },
  ],
  answer: "با ما حله.",
  answerLink: "#contact",

  tagline: "طراحی · توسعه · رشد کسب‌وکار",
  link: { label: "webeta.ir", href: "https://webeta.ir" },

  colors: { bg: "#ff6a2b", ink: "#3a1306", paper: "#fff8f1", tile: "#2a0c03", bg2: "#241008" },
  wipe: false,
  font: "vazirmatn",
  uppercase: false,
  letters: "",
  logo: `${import.meta.env.BASE_URL}webeta-logo.png`,
  speed: 1,
  tileScale: 1,
};
