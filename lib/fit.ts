/**
 * Fit a chord sheet into a fixed box: the largest text (from the start size down) that does not
 * spill, in the fewest columns that hold it at that size. `box` must have a fixed height and overflow hidden;
 * `sheet` is its only child (its font size is changed). `whole`: lines that must stay on one row (number
 * notation, with chords under its beats; ".lyric-line" = a lyric with its chords), as long as the text need not go under 9px for it.
 */
export function fitColumns(box: HTMLElement, sheet: HTMLElement, { start, min = 9, maxCols = 2, whole }: { start: number; min?: number; maxCols?: number; whole?: string }) {
  let font = start;
  // "" = not a multi-column box (with column-count 1 an overflow would spill into extra columns sideways)
  const set = (cols: number) => {
    box.style.columnCount = cols > 1 ? String(cols) : "";
    sheet.style.fontSize = `${font}px`;
  };
  const wraps = () => !!whole && font > 9 && [...sheet.querySelectorAll<HTMLElement>(whole)].some((l) => l.offsetHeight > font * (l.classList.contains("lyric-line") ? 3.8 : 2.2));
  const spills = () => box.scrollWidth > box.clientWidth + 1 || box.scrollHeight > box.clientHeight + 1 || wraps();
  for (;;) {
    for (let cols = 1; cols <= maxCols; cols++) {
      set(cols);
      if (!spills()) return { cols, font, fits: true };
    }
    if (font <= min) return { cols: maxCols, font, fits: false };
    font -= 0.5;
  }
}
