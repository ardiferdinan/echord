/** Does this line take more than one row at this text size? (a lyric with chords is two rows of text high on its own) */
const wrapped = (l: HTMLElement, font: number) => l.offsetHeight > font * (l.classList.contains("lyric-line") ? 3.8 : 2.2);

/** Every kind of line in a chord sheet: pass as `whole` to keep them all on one row, in one text size. */
export const LINES = ".melody-line, .lyric-line, .plain-line, .chord-line";

/** A song too long for its box, read by scrolling sideways: the most columns per screen (then the largest text) with every line on one row. */
export function fitSideways(box: HTMLElement, sheet: HTMLElement, { start, min, maxCols }: { start: number; min: number; maxCols: number }) {
  const lines = [...sheet.querySelectorAll<HTMLElement>(LINES)];
  for (let cols = maxCols; cols > 0; cols--) {
    box.style.columnCount = String(cols);
    for (let font = start; font >= min; font -= 0.5) {
      sheet.style.fontSize = `${font}px`;
      if (!lines.some((l) => wrapped(l, font))) return true;
    }
  }
  return false;
}

/**
 * Fit a chord sheet into a fixed box: the largest text (from the start size down) that does not
 * spill, in the fewest columns that hold it at that size. `box` must have a fixed height and overflow hidden;
 * `sheet` is its only child (its font size is changed). `whole`: lines that must stay on one row (number
 * notation, with chords under its beats; ".lyric-line" = a lyric with its chords), as long as the text need not go under 9px for it (LINES: always).
 */
export function fitColumns(box: HTMLElement, sheet: HTMLElement, { start, min = 9, maxCols = 2, whole }: { start: number; min?: number; maxCols?: number; whole?: string }) {
  let font = start;
  // "" = not a multi-column box (with column-count 1 an overflow would spill into extra columns sideways)
  const set = (cols: number) => {
    box.style.columnCount = cols > 1 ? String(cols) : "";
    sheet.style.fontSize = `${font}px`;
  };
  const wraps = () => !!whole && (font > 9 || whole === LINES) && [...sheet.querySelectorAll<HTMLElement>(whole)].some((l) => wrapped(l, font));
  // room left over: start a medley's next song in a new column, then keep parts from splitting over two columns
  const settle = () => {
    for (const [els, attr] of [["h3:not(:first-child)", "data-col"], ["section", "data-whole"]])
      for (const el of sheet.querySelectorAll(els)) {
        el.setAttribute(attr, "");
        if (spills()) el.removeAttribute(attr);
      }
  };
  sheet.querySelectorAll("[data-col], [data-whole]").forEach((el) => (el.removeAttribute("data-col"), el.removeAttribute("data-whole"))); // from an earlier fit
  const spills = () => box.scrollWidth > box.clientWidth + 1 || box.scrollHeight > box.clientHeight + 1 || wraps();
  for (;;) {
    for (let cols = 1; cols <= maxCols; cols++) {
      set(cols);
      if (spills()) continue;
      if (cols > 1) settle();
      return { cols, font, fits: true };
    }
    if (font <= min) return { cols: maxCols, font, fits: false };
    font -= 0.5;
  }
}
