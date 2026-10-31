import type { CSSProperties } from "react";

interface Props {
  text: string;
  /** class applied to each character (e.g. "ch-char", "hc", "rv-char") */
  charClass: string;
  /** wrap every character in an overflow-hidden mask so it can rise out of a slot */
  mask?: boolean;
}

/**
 * Splits text into words (never broken across lines) and characters, each
 * carrying --i (index) and --n (count) for CSS to stagger on. Screen readers
 * get the plain text; the split spans are hidden from them.
 */
export function SplitChars({ text, charClass, mask = true }: Props) {
  const words = text.split(" ");
  const n = text.replace(/ /g, "").length;
  let i = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((word, wi) => (
          <span key={wi}>
            <span className="split-word">
              {Array.from(word).map((c, ci) => {
                const style = { ["--i" as string]: i++, ["--n" as string]: n } as CSSProperties;
                const ch = (
                  <span className={charClass} style={style}>
                    {c}
                  </span>
                );
                return mask ? (
                  <span key={ci} className="ch-mask">
                    {ch}
                  </span>
                ) : (
                  <span key={ci} style={{ display: "inline-block" }}>
                    {ch}
                  </span>
                );
              })}
            </span>
            {wi < words.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </>
  );
}
