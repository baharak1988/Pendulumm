import { useState, type CSSProperties } from "react";
import { SITE, type Site as SiteData } from "@/src/data/site";
import { FONTS } from "@/src/data/fonts";
import { PendulumHero } from "@/src/components/PendulumHero";
import { DemoTools } from "@/src/components/DemoTools";

/** صفحه اصلی: هدر برند روی هیرو سه‌بعدی پاندول با متن و فونت فارسی */
export function Site() {
  const [site, setSite] = useState<SiteData>(SITE);
  const {
    brand,
    brandSub,
    brandHref,
    cta,
    tagline,
    link,
    font,
    questions,
    answer,
    answerLink,
    colors,
    wipe,
    speed,
    tileScale,
    letters,
    logo,
    uppercase,
  } = site;

  const hero = {
    questions,
    answer,
    answerLink,
    colors,
    wipe,
    speed,
    tileScale,
    letters,
    logo,
    uppercase,
  };

  const c = hero.colors;
  const vars = {
    "--bg": c.bg,
    "--ink": c.ink,
    "--paper": c.paper,
    "--tile": c.tile,
    "--pd-font": FONTS[font].css,
  } as CSSProperties;

  const topHref = brandHref || link.href || "#";
  const isExternal = (href: string) => /^https?:\/\//i.test(href);

  return (
    <div className={`page${hero.wipe ? " wipe-on" : ""}`} style={vars}>
      <header className="top">
        <a
          className="mark"
          href={topHref}
          target={isExternal(topHref) ? "_blank" : undefined}
          rel={isExternal(topHref) ? "noopener noreferrer" : undefined}
        >
          <span className="dot" aria-hidden="true" />
          <span>{brand}</span>
          {brandSub ? <b>{brandSub}</b> : null}
        </a>
        <a className="talk" href={cta.href}>
          {cta.label}
        </a>
      </header>
      <main>
        <PendulumHero {...hero} font={FONTS[font].css} tracking={FONTS[font].track}>
          <span className="tagline">{tagline}</span>
          <a
            className="site-link"
            href={link.href}
            target={isExternal(link.href) ? "_blank" : undefined}
            rel={isExternal(link.href) ? "noopener noreferrer" : undefined}
          >
            {link.label}
          </a>
        </PendulumHero>
      </main>
      <DemoTools site={site} setSite={setSite} />
    </div>
  );
}
