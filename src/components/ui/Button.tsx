import type { CSSProperties, ReactNode } from "react";
import { ArrowUpRight } from "./Icons";

interface Props {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  external?: boolean;
  /** fill colour on hover; also the border colour */
  accent?: string;
  /** text colour once filled */
  ink?: string;
  disabled?: boolean;
  className?: string;
}

/** Square-cornered call to action: a colour wipe on hover, the arrow nudges out. Pure CSS. */
export function Button({
  children,
  href,
  onClick,
  external,
  accent = "#f3ead9",
  ink = "#05030a",
  disabled,
  className = "",
}: Props) {
  const base =
    "label group relative isolate inline-flex items-center gap-3 overflow-hidden border px-7 py-4 text-bone transition-transform duration-150 active:scale-[0.98]";
  const style = { borderColor: accent, ["--btn-ink" as string]: ink } as CSSProperties;

  const inner = (
    <>
      <span
        aria-hidden
        className="absolute inset-0 -z-10 -translate-x-[101%] transition-transform duration-[450ms] ease-[cubic-bezier(0.76,0,0.24,1)] group-hover:translate-x-0 group-focus-visible:translate-x-0"
        style={{ backgroundColor: accent }}
      />
      <span className="relative z-10 flex items-center gap-3 transition-colors duration-300 group-hover:[color:var(--btn-ink)] group-focus-visible:[color:var(--btn-ink)]">
        {children}
        <ArrowUpRight
          width={16}
          height={16}
          className="transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1"
        />
      </span>
    </>
  );

  if (disabled) {
    return (
      <span aria-disabled className={`${base} cursor-not-allowed opacity-55 ${className}`} style={style}>
        <span className="relative z-10">{children}</span>
      </span>
    );
  }
  if (href) {
    return (
      <a
        href={href}
        className={`${base} ${className}`}
        style={style}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {inner}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} className={`${base} ${className}`} style={style}>
      {inner}
    </button>
  );
}
