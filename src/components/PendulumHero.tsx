import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPendulum, type Pendulum, type PendulumOptions } from "@/src/lib/pendulum/engine";
import "@/src/lib/pendulum/pendulum.css";

type Props = PendulumOptions & {
  font?: string;
  tracking?: string;
  className?: string;
  children?: ReactNode;
};

const text = (q: PendulumOptions["questions"][number]) => (typeof q === "string" ? q : q.text);

/**
 * کامپوننت هیرو پاندول: کاشی سه‌بعدی قابل پرتاب که با حرکت خط آونگ،
 * پرسش‌ها و پاسخ را به صورت زنده جابه‌جا می‌کند.
 */
export function PendulumHero({ font, tracking, className, children, ...options }: Props) {
  const ref = useRef<HTMLElement>(null);
  const engine = useRef<Pendulum | null>(null);
  const [first] = useState(options);
  const latest = useRef(options);

  useEffect(() => {
    if (!ref.current) return;
    const p = createPendulum(ref.current, latest.current);
    engine.current = p;
    return () => {
      p.destroy();
      engine.current = null;
    };
  }, []);

  const key = JSON.stringify({ ...options, font, tracking });
  useEffect(() => {
    latest.current = options;
    engine.current?.update(options);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <section
      ref={ref}
      className={`pd${first.uppercase ? " pd-upper" : ""}${first.wipe ? " pd-wipe-on" : ""}${className ? ` ${className}` : ""}`}
      style={
        {
          ...(font ? { "--pd-font": font } : {}),
          ...(tracking ? { "--pd-track": tracking } : {}),
        } as CSSProperties
      }
    >
      <div className="pd-wipe" aria-hidden="true" />
      <div className="pd-glow" aria-hidden="true" />
      <h1 className="pd-sr" data-sr>
        {`${first.questions.map(text).join(" ")} ${first.answer}`}
      </h1>
      <div className="pd-lines" aria-hidden="true">
        <p className="pd-line pd-q">
          <span data-q>{text(first.questions[0] ?? "کمک می‌خوای؟")}</span>
        </p>
        <p className="pd-line pd-a">
          <span data-a>{first.answer}</span>
        </p>
      </div>
      <a className="pd-hit" href={first.answerLink || "#"} aria-label={first.answer} />
      <div className="pd-shadow" aria-hidden="true" />
      <svg className="pd-cord" aria-hidden="true">
        <line />
        <circle r="3.4" />
      </svg>
      <canvas className="pd-gl" aria-hidden="true" />
      <span className="pd-grab" aria-hidden="true" />
      {children ? <div className="pd-foot">{children}</div> : null}
    </section>
  );
}
