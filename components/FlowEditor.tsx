"use client";
import { Fragment, useId, useMemo, useState } from "react";
import { DndContext, closestCenter, type DragEndEvent, PointerSensor, KeyboardSensor, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { diatonic, fillVerseChords, flowCollapsed, flowId, fromChordRow, lineSlots, newPartLabel, PART_KINDS, parseSections, serialize, toChordRow, transposeChord, transposeKey, transposeSections, typeOfLabel, uniqueChords, type Line, type Section } from "@/lib/chordpro";
import type { SetlistItem } from "@/lib/storage";
import { SectionLabel, useSheetColors } from "./ChordSheet";
import { ChevronIcon, CopyIcon, DotsIcon, PencilIcon, PlusIcon } from "./icons";
import { Popover, menuItem } from "./Popover";

type Group = { id: string; count: number; start: number; collapsed: boolean };

/** Runs of the same part in the flow: Interlude, Interlude -> one row "Interlude 2X". collapsed = shown as the tag + [...]. */
function groupsOf(order: string[]): Group[] {
  const out: Group[] = [];
  order.forEach((e, i) => {
    const id = flowId(e), last = out.at(-1);
    if (last && last.id === id && last.collapsed === flowCollapsed(e)) last.count++;
    else out.push({ id, count: 1, start: i, collapsed: flowCollapsed(e) });
  });
  return out;
}

const tool = "grid size-8 place-items-center rounded-full text-muted transition hover:bg-white/10 hover:text-ink";

/**
 * Edit a setlist song in place: the flow as a list of part tags (a part already played shows [...],
 * a repeat right after itself shows 2X), lines edited right where they are (chords over lyrics).
 */
export function FlowEditor({ item, onChange, collapsible = true, moveTargets }: {
  item: Pick<SetlistItem, "content" | "order" | "transpose" | "originalKey">;
  onChange: (p: Partial<Pick<SetlistItem, "content" | "order">>) => void;
  collapsible?: boolean; // song form: the flow IS the song, nothing to collapse
  /** medley: other songs a part can move to; go gets the part (song key), how often it plays and this song's flow without it */
  moveTargets?: { label: string; go: (s: Section, count: number, rest: string[]) => void }[];
}) {
  const sections = useMemo(() => parseSections(item.content), [item.content]);
  const key = item.originalKey ? transposeKey(item.originalKey, item.transpose) : undefined;
  const shown = useMemo(() => transposeSections(sections, item.transpose, key), [sections, item.transpose, key]);
  const byId = new Map(shown.map((s, i) => [s.id, i]));
  const groups = groupsOf(item.order).filter((g) => byId.has(g.id));
  const keys = groups.map((g) => `${g.start}:${g.id}`);
  const [colors] = useSheetColors();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  // the part just added (its place in the flow): it opens with an empty line ready to type in
  const [fresh, setFresh] = useState<{ start: number; n: number } | null>(null);
  const orderOf = (gs: Group[]) => gs.flatMap((g) => Array(g.count).fill(g.id + (g.collapsed ? "*" : "")));
  const setOrder = (gs: Group[]) => onChange({ order: orderOf(gs) });
  const move = (i: number, by: number) => setOrder(arrayMove(groups, i, i + by));
  /** An independent copy right below (its own chords & lyrics), to move elsewhere or change: e.g. a second Pre-Chorus. */
  const duplicate = (i: number) => {
    const src = sections[byId.get(groups[i].id)!];
    const id = "s" + sections.length;
    const copy = { id, count: 1, start: -1, collapsed: false };
    onChange({ content: serialize([...sections, { ...src, id }]), order: orderOf([...groups.slice(0, i + 1), copy, ...groups.slice(i + 1)]) });
  };
  // hymns: a verse without chords can take the chords of the verse before it (same tune), syllable by syllable
  const filledVerses = useMemo(() => fillVerseChords(shown, 3).sections, [shown]); // by hand: a little more slack than the bulk fill
  const modelOf = (si: number) => [...shown.slice(0, si)].reverse().find((m) => m.type === "verse" && m.lines.some((l) => l.chords.length))?.label;
  // chord picker: the song's chords plus the chords of the key
  const options = useMemo(() => [...new Set([...uniqueChords(shown), ...(key ? diatonic(key) : [])])], [shown, key]);
  const setGroup = (i: number, p: Partial<Group>) => setOrder(groups.map((g, k) => (k === i ? { ...g, ...p } : g)).filter((g) => g.count > 0));
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    setOrder(arrayMove(groups, keys.indexOf(String(active.id)), keys.indexOf(String(over.id))));
  };

  /** Save a changed part; chords typed in the shown key go back to the song's key. */
  const saveSection = (si: number, next: Section) => {
    const back = item.transpose ? { ...next, lines: next.lines.map((l) => ({ ...l, chords: l.chords.map((c) => ({ ...c, name: transposeChord(c.name, -item.transpose, item.originalKey ?? undefined) })) })) } : next;
    onChange({ content: serialize(sections.map((s, i) => (i === si ? back : s))) });
  };
  /** A new empty part before groups[at] (at = groups.length: at the end). */
  const addPart = (label: string, at: number) => {
    const id = "s" + sections.length;
    const before = orderOf(groups.slice(0, at));
    onChange({ content: serialize([...sections, { id, label, type: typeOfLabel(label), lines: [] }]), order: [...before, id, ...orderOf(groups.slice(at))] });
    setFresh({ start: before.length, n: (fresh?.n ?? 0) + 1 });
  };
  const partMenu = (at: number, close: () => void) => (
    <ul role="menu">
      {PART_KINDS.map((k) => {
        const label = newPartLabel(k, sections);
        const top = k === "Intro" && at === groups.length && at > 0; // from the button under the song, an intro still opens it
        return (
          <li key={k}>
            <button type="button" role="menuitem" className={menuItem} onClick={() => { close(); addPart(label, top ? 0 : at); }}>
              {label}{top && <span className="ml-auto text-xs text-muted">paling atas</span>}
            </button>
          </li>
        );
      })}
      <li role="separator" className="my-1 border-t border-white/10" />
      <li>
        <button type="button" role="menuitem" className={menuItem} onClick={() => { close(); const label = prompt("Nama bagian (mis. Tag, Solo gitar):")?.trim(); if (label) addPart(label, at); }}>Nama lain…</button>
      </li>
    </ul>
  );

  return (
    <div style={{ ["--sheet-chord" as string]: colors.chord, color: colors.lyric }}>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={keys} strategy={verticalListSortingStrategy}>
          <ol className="space-y-1">
            {groups.map((g, i) => {
              const si = byId.get(g.id)!;
              const isFresh = fresh?.start === g.start;
              return (
                <Part
                  key={keys[i] + (isFresh ? ":new" + fresh.n : "")}
                  fresh={isFresh}
                  addMenu={(close) => partMenu(i + 1, close)}
                  sortId={keys[i]}
                  s={shown[si]}
                  group={g}
                  collapsible={collapsible}
                  onToggle={() => setGroup(i, { collapsed: !g.collapsed })}
                  onCount={(n) => setGroup(i, { count: n })}
                  onSave={(next) => saveSection(si, next)}
                  onMove={(by) => move(i, by)}
                  canUp={i > 0}
                  canDown={i < groups.length - 1}
                  onDuplicate={() => duplicate(i)}
                  moveTo={moveTargets?.map((t) => ({ label: t.label, go: () => t.go(sections[si], g.count, orderOf(groups.filter((_, k) => k !== i))) }))}
                  options={options}
                  fill={filledVerses[si] !== shown[si] ? { from: modelOf(si) ?? "Verse 1", apply: () => saveSection(si, filledVerses[si]) } : undefined}
                />
              );
            })}
          </ol>
        </SortableContext>
      </DndContext>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Popover label="Tambah bagian baru" buttonClass="flex h-9 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-bold text-ink hover:bg-white/20" button={<><PlusIcon className="size-4" />Tambah bagian</>} panelClass="w-60">
          {(close) => partMenu(groups.length, close)}
        </Popover>
        <select
          value=""
          onChange={(e) => {
            const id = e.target.value;
            if (id) onChange({ order: [...item.order, collapsible && item.order.some((x) => flowId(x) === id) ? id + "*" : id] });
          }}
          className="select-pill h-9 rounded-full bg-surface-2 pl-4 pr-10 text-sm font-semibold text-muted"
          aria-label="Tambah bagian ke alur"
        >
          <option value="">{collapsible ? "+ Ulangi bagian…" : "+ Salin bagian…"}</option>
          {shown.map((s) => (
            <option key={s.id} value={s.id}>{s.label}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

function Part({ sortId, s, group, fresh, addMenu, collapsible, onToggle, onCount, onSave, onMove, canUp, canDown, onDuplicate, moveTo, options, fill }: {
  sortId: string; s: Section; group: Group; fresh: boolean; addMenu: (close: () => void) => React.ReactNode; collapsible: boolean; onToggle: () => void; onCount: (n: number) => void; onSave: (s: Section) => void;
  onMove: (by: number) => void; canUp: boolean; canDown: boolean; onDuplicate: () => void; options: string[];
  moveTo?: { label: string; go: () => void }[];
  fill?: { from: string; apply: () => void }; // a chordless verse that can take an earlier verse's chords
}) {
  const expanded = !group.collapsed;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: sortId });
  const [editing, setEditing] = useState<number | null>(null);
  // a new line being typed, to go in at this index; blank lines are not stored, so it is only saved once it has content
  const [adding, setAdding] = useState<{ at: number; melody: boolean } | null>(fresh && !s.lines.length ? { at: 0, melody: false } : null);
  const blank = (l: Line) => !l.text.trim() && !l.chords.length;
  const insert = (at: number, l: Line) => setLines([...s.lines.slice(0, at), l, ...s.lines.slice(at)]);
  const draft = (at: number, melody: boolean) => (
    <LineEditor
      key={"new" + at}
      line={{ text: "", chords: [], ...(melody ? { melody } : {}) }}
      onSave={(nl) => { if (!blank(nl)) insert(at, nl); setAdding(null); }}
      onAddBelow={(nl) => { if (!blank(nl)) { insert(at, nl); setAdding({ at: at + 1, melody }); } }}
      onDelete={() => setAdding(null)}
      onCancel={() => setAdding(null)}
    />
  );
  const [naming, setNaming] = useState(false);
  const setLines = (lines: Line[]) => onSave({ ...s, lines });

  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={`group rounded-md px-2 py-2 ${isDragging ? "z-10 bg-card-hover shadow-lg" : "hover:bg-white/[.03]"}`}>
      <div className="flex min-h-9 items-center gap-2">
        {naming ? (
          <input
            autoFocus
            defaultValue={s.label}
            aria-label="Nama bagian"
            className="input h-8 w-48 rounded-md text-sm sm:h-8"
            onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== s.label) onSave({ ...s, label: v, type: typeOfLabel(v) }); setNaming(false); }}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setNaming(false); }}
          />
        ) : (
          <button type="button" {...attributes} {...listeners} onDoubleClick={() => setNaming(true)} className="cursor-grab touch-none active:cursor-grabbing" aria-label={`${s.label}: geser untuk mengubah urutan, klik dua kali untuk ganti nama`} title="Geser untuk memindah · klik dua kali untuk ganti nama">
            <SectionLabel s={s} />
          </button>
        )}
        {group.count > 1 && <span className="grid h-7 min-w-7 place-items-center rounded-full bg-[#2b3a8c] px-1.5 text-xs font-black text-white" aria-label={`diulang ${group.count} kali`}>{group.count}X</span>}
        {fill && (
          <button type="button" onClick={fill.apply} className="h-7 rounded-full bg-accent-soft px-3 text-xs font-bold text-accent hover:brightness-125" title="Bait dengan melodi yang sama: chord ditaruh di suku kata yang sama">
            Salin chord dari {fill.from}
          </button>
        )}
        {collapsible && <button
          type="button"
          onClick={onToggle}
          aria-pressed={group.collapsed}
          className={`rounded px-1.5 font-mono text-sm font-bold transition ${group.collapsed ? "text-ink hover:bg-white/10" : "text-muted/60 hover:bg-white/10 hover:text-ink"}`}
          title={group.collapsed ? "Diciutkan: di stage & PDF hanya penanda + [...]. Klik untuk tampilkan isinya." : "Ciutkan jadi [...] (mis. bagian yang sudah dinyanyikan sebelumnya)"}
          aria-label={group.collapsed ? `Tampilkan isi ${s.label}` : `Ciutkan ${s.label} jadi [...]`}
        >
          [...]
        </button>}
        <span className="ml-auto flex items-center opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100 has-[[data-open]]:opacity-100 [@media(hover:none)]:opacity-100">
          <button type="button" className={tool} onClick={() => onMove(-1)} disabled={!canUp} aria-label={`Pindahkan ${s.label} ke atas`} title="Pindah ke atas"><ChevronIcon className="size-4 rotate-90" /></button>
          <button type="button" className={tool} onClick={() => onMove(1)} disabled={!canDown} aria-label={`Pindahkan ${s.label} ke bawah`} title="Pindah ke bawah"><ChevronIcon className="size-4 -rotate-90" /></button>
          <button type="button" className={`${tool} max-sm:hidden`} onClick={onDuplicate} aria-label={`Duplikat ${s.label}`} title="Duplikat jadi bagian baru di bawahnya (bisa dipindah & diedit terpisah)"><CopyIcon className="size-4" /></button>
          <Popover label={`Tambah bagian di bawah ${s.label}`} buttonClass={tool} button={<PlusIcon className="size-4" />} panelClass="w-60">{addMenu}</Popover>
          <Popover label={`Opsi ${s.label}`} buttonClass={tool} button={<DotsIcon className="size-4" />} panelClass="w-60">
            {(close) => (
              <ul role="menu">
                <li><button type="button" role="menuitem" className={menuItem} onClick={() => { onCount(group.count + 1); close(); }}>Ulangi sekali lagi ({group.count + 1}X)</button></li>
                {group.count > 1 && <li><button type="button" role="menuitem" className={menuItem} onClick={() => { onCount(group.count - 1); close(); }}>Kurangi ulangan</button></li>}
                <li><button type="button" role="menuitem" className={menuItem} onClick={() => { setNaming(true); close(); }}>Ganti nama</button></li>
                <li><button type="button" role="menuitem" className={menuItem} onClick={() => { onDuplicate(); close(); }}>Duplikat di bawahnya</button></li>
                {moveTo?.map((t) => (
                  <li key={t.label}><button type="button" role="menuitem" className={menuItem} onClick={() => { t.go(); close(); }}>Pindahkan ke {t.label}</button></li>
                ))}
                <li role="separator" className="my-1 border-t border-white/10" />
                <li><button type="button" role="menuitem" className={`${menuItem} !text-hot`} onClick={() => { onCount(0); close(); }}>Hapus dari alur</button></li>
              </ul>
            )}
          </Popover>
        </span>
      </div>

      {expanded && (
        <div className="mt-1 space-y-1 text-[16px] leading-tight">
          {adding?.at === 0 && draft(0, adding.melody)}
          {s.lines.map((l, k) => (
            <Fragment key={k}>
            {editing === k ? (
              <LineEditor
                key={k}
                line={l}
                onSave={(nl) => { setLines(s.lines.map((x, j) => (j === k ? nl : x))); setEditing(null); }}
                onAddBelow={(nl) => { setLines(s.lines.map((x, j) => (j === k ? nl : x))); setEditing(null); setAdding({ at: k + 1, melody: !!l.melody }); }}
                onDelete={() => { setLines(s.lines.filter((_, j) => j !== k)); setEditing(null); }}
                onCancel={() => setEditing(null)}
              />
            ) : (
              <SyllableLine
                key={k}
                line={l}
                options={options}
                onChord={(at, name) => setLines(s.lines.map((x, j) => (j === k ? withChord(x, at, name) : x)))}
                onEdit={() => (setAdding(null), setEditing(k))}
                onRepeat={(n) => setLines(s.lines.map((x, j) => (j === k ? { ...x, repeat: n > 1 ? n : undefined } : x)))}
                onMelodyBelow={() => (setEditing(null), setAdding({ at: k + 1, melody: true }))}
              />
            )}
            {adding?.at === k + 1 && draft(k + 1, adding.melody)}
            </Fragment>
          ))}
          {adding === null && editing === null && (
            <span className="flex gap-3 px-1 text-sm text-muted opacity-0 transition focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
              <button type="button" onClick={() => setAdding({ at: s.lines.length, melody: false })} className="hover:text-ink">+ Tambah baris</button>
              <button type="button" onClick={() => setAdding({ at: s.lines.length, melody: true })} className="hover:text-ink" title="Melodi gitar/intro dalam not angka (1 2 3 …), tidak ikut transpose">+ Not angka</button>
            </span>
          )}
        </div>
      )}
    </li>
  );
}

/**
 * Two aligned monospace rows, like a chord sheet on paper: chords on top, lyric below. Enter saves, Esc cancels.
 * A melody line has one row of number notation instead. The line's repeat (2x…) is kept.
 */
function LineEditor({ line, onSave, onAddBelow, onDelete, onCancel }: { line: Line; onSave: (l: Line) => void; onAddBelow: (l: Line) => void; onDelete: () => void; onCancel: () => void }) {
  const start = toChordRow(line);
  const [chords, setChords] = useState(start.chords);
  const [text, setText] = useState(start.text);
  const keep = (l: Line): Line => ({ ...l, ...(line.repeat ? { repeat: line.repeat } : {}), ...(line.melody ? { melody: true, chords: [] } : {}) });
  const result = () => keep(line.melody ? { text: text.trim(), chords: [] } : fromChordRow(chords, text));
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") { e.preventDefault(); (e.shiftKey ? onAddBelow : onSave)(result()); }
    if (e.key === "Escape") onCancel();
  };
  const field = "block w-full bg-transparent px-1 py-0.5 outline-none";
  return (
    <div className="my-1 rounded-md bg-black/40 p-1 font-mono text-[15px] ring-2 ring-white/70">
      {line.melody ? (
        <input autoFocus value={text} onChange={(e) => setText(e.target.value)} onKeyDown={keys} placeholder="3 5 6 | 1' 7 6 5 | 3 . 2 1" aria-label="Not angka" spellCheck={false} className={`${field} font-semibold tracking-wide text-[var(--sheet-melody,#f5c451)] placeholder:text-white/20`} />
      ) : (
        <>
          <input autoFocus value={chords} onChange={(e) => setChords(e.target.value)} onKeyDown={keys} placeholder="G       C        D" aria-label="Chord (di atas lirik)" spellCheck={false} className={`${field} font-bold text-[var(--sheet-chord,var(--accent))] placeholder:text-white/20`} />
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={keys} placeholder="Lirik" aria-label="Lirik" className={`${field} placeholder:text-white/20`} />
        </>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-1.5 px-1 pb-0.5 font-sans">
        <button type="button" onClick={() => onSave(result())} className="btn btn-primary h-8 px-3 text-xs sm:h-8">Simpan</button>
        <button type="button" onClick={() => onAddBelow(result())} className="btn h-8 px-3 text-xs sm:h-8">+ Baris di bawah</button>
        <button type="button" onClick={onDelete} className="btn h-8 border-hot/50 px-3 text-xs text-hot hover:border-hot sm:h-8">Hapus baris</button>
        <button type="button" onClick={onCancel} className="h-8 px-2 text-xs font-semibold text-muted hover:text-ink">Batal</button>
        <span className="ml-auto hidden text-[11px] text-muted sm:inline">
          {line.melody ? "Not angka: 1–7, titik/' untuk oktaf, | birama · Enter simpan" : "Taruh chord tepat di atas suku katanya · Enter simpan · Shift+Enter baris baru"}
        </span>
      </div>
    </div>
  );
}

/** Put a chord on a character position (or remove the one there when name is empty). */
function withChord(l: Line, at: number, name: string): Line {
  const chords = l.chords.filter((c) => c.at !== at);
  if (name.trim()) chords.push({ at, name: name.trim() });
  return { ...l, chords: chords.sort((a, b) => a.at - b.at) };
}

/**
 * A lyric line split into syllables: tap a syllable to put a chord on it (type it, or pick one of the
 * song's / key's chords), tap a chord to change or remove it. The pencil edits the line's text.
 */
const lineTool = "ml-1 grid h-7 min-w-7 place-items-center self-end rounded-full px-1.5 text-xs font-bold text-muted opacity-0 transition hover:bg-white/10 hover:text-ink focus:opacity-100 group-hover/line:opacity-100 [@media(hover:none)]:opacity-100";

/** Repeat (2x → 3x → 4x → none) and "add a melody line below", next to a line's pencil. */
function LineTools({ line, onEdit, onRepeat, onMelodyBelow }: { line: Line; onEdit: () => void; onRepeat: (n: number) => void; onMelodyBelow: () => void }) {
  const n = line.repeat ?? 1;
  return (
    <>
      <button type="button" onClick={onEdit} className={`${lineTool} ml-2`} aria-label="Edit teks baris ini" title={line.melody ? "Edit not angka" : "Edit lirik baris ini"}>
        <PencilIcon className="size-4" />
      </button>
      <button type="button" onClick={() => onRepeat(n >= 4 ? 1 : n + 1)} className={`${lineTool} ${n > 1 ? "!opacity-100 bg-white/15 text-ink" : ""}`} aria-label={n > 1 ? `Baris ini diulang ${n} kali, klik untuk ubah` : "Ulangi baris ini"} title="Ulangi baris ini: 2x → 3x → 4x → tidak">
        {n > 1 ? `${n}x` : "×2"}
      </button>
      {!line.melody && (
        <button type="button" onClick={onMelodyBelow} className={lineTool} aria-label="Tambah not angka di bawah baris ini" title="Tambah melodi not angka di bawah baris ini">
          ♪+
        </button>
      )}
    </>
  );
}

function SyllableLine({ line, options, onChord, onEdit, onRepeat, onMelodyBelow }: {
  line: Line; options: string[]; onChord: (at: number, name: string) => void; onEdit: () => void; onRepeat: (n: number) => void; onMelodyBelow: () => void;
}) {
  if (line.melody)
    return (
      <div className="group/line flex items-end rounded px-1 hover:bg-white/[.04]">
        <button type="button" onClick={onEdit} className="flex items-end gap-2 rounded font-mono font-semibold tracking-wide text-[var(--sheet-melody,#f5c451)] hover:bg-white/10" title="Klik untuk edit not angka">
          <span aria-hidden className="opacity-70">♪</span>
          {line.text || <span className="text-muted">(not angka kosong)</span>}
        </button>
        <LineTools line={line} onEdit={onEdit} onRepeat={onRepeat} onMelodyBelow={onMelodyBelow} />
      </div>
    );
  return <ChordLine line={line} options={options} onChord={onChord} tools={<LineTools line={line} onEdit={onEdit} onRepeat={onRepeat} onMelodyBelow={onMelodyBelow} />} />;
}

function ChordLine({ line, options, onChord, tools }: { line: Line; options: string[]; onChord: (at: number, name: string) => void; tools: React.ReactNode }) {
  const [pick, setPick] = useState<{ at: number; value: string } | null>(null);
  const list = useId();
  const { items, after } = lineSlots(line);
  const chordAt = (at: number) => line.chords.find((c) => c.at === at)?.name;
  const end = Math.max(line.text.length + 1, ...line.chords.map((c) => c.at + 1));
  const commit = (name: string) => {
    if (pick && name !== (chordAt(pick.at) ?? "")) onChord(pick.at, name);
    setPick(null);
  };

  const chordCell = (at: number) =>
    pick?.at === at ? (
      <input
        autoFocus
        list={list}
        value={pick.value}
        onChange={(e) => setPick({ at, value: e.target.value })}
        onKeyDown={(e) => {
          if (e.key === "Enter") { e.preventDefault(); commit(pick.value); }
          if (e.key === "Escape") setPick(null);
        }}
        onBlur={() => commit(pick.value)}
        className="chord-input h-[1.4em] w-16 rounded border border-white/70 bg-black/60 px-1 text-[0.9em] font-bold text-[var(--sheet-chord,var(--accent))] outline-none"
        aria-label="Chord"
      />
    ) : (
      <span className="h-[1.4em] pr-[0.35em] font-bold text-[var(--sheet-chord,var(--accent))]">{chordAt(at)}</span>
    );
  const syl = (at: number, label: React.ReactNode) => (
    <button key={at} type="button" onClick={() => setPick({ at, value: chordAt(at) ?? "" })} className={`rounded-sm transition hover:bg-white/15 ${pick?.at === at ? "bg-white/15" : ""}`} title="Klik untuk menaruh chord di suku kata ini">
      {label}
    </button>
  );
  // a word only breaks where a chord sits (or is being typed), so lyrics read normally between chords
  const cuts = new Set([...line.chords.map((c) => c.at), ...(pick ? [pick.at] : [])]);
  const segs = (w: { at: number; s: string }[]) =>
    w.reduce<{ at: number; s: string }[][]>((out, x, i) => (i === 0 || cuts.has(x.at) ? [...out, [x]] : (out[out.length - 1].push(x), out)), []);

  return (
    <div className="group/line rounded px-1 hover:bg-white/[.04]">
      <div className="flex flex-wrap items-end">
        {items.map((it) =>
          "word" in it ? (
            <span key={it.word[0].at} className="mr-[0.3em] inline-flex items-end">
              {segs(it.word).map((g) => (
                <span key={g[0].at} className="inline-flex flex-col">
                  {chordCell(g[0].at)}
                  <span>{g.map((x) => syl(x.at, x.s))}</span>
                </span>
              ))}
            </span>
          ) : (
            // a chord over a space between words
            <span key={"sp" + it.space} className="mr-[0.3em] inline-flex flex-col">
              {chordCell(it.space)}
              <span>{syl(it.space, "\u00a0")}</span>
            </span>
          ),
        )}
        {[...after, ...(after.includes(end) ? [] : [end])].map((at) => (
          <span key={"x" + at} className="inline-flex flex-col">
            {chordCell(at)}
            <span>{syl(at, at === end && !chordAt(at) ? <span className="px-0.5 text-muted opacity-0 group-hover/line:opacity-100">+</span> : <span className="text-muted">·</span>)}</span>
          </span>
        ))}
        {!line.text && !line.chords.length && <span className="self-end text-sm text-muted">(baris kosong)</span>}
        {tools}
      </div>
      {pick && (
        // quick picks; mousedown keeps the chord input focused so the tap lands here, not on blur
        <div className="mt-1 flex flex-wrap items-center gap-1 pb-1 text-sm" onMouseDown={(e) => e.preventDefault()}>
          {options.map((o) => (
            <button key={o} type="button" onClick={() => commit(o)} className="h-7 rounded-full bg-white/10 px-2.5 font-bold text-[var(--sheet-chord,var(--accent))] hover:bg-white/20">{o}</button>
          ))}
          {chordAt(pick.at) && <button type="button" onClick={() => commit("")} className="h-7 rounded-full px-2.5 font-semibold text-hot hover:bg-hot/15">Hapus chord</button>}
        </div>
      )}
      <datalist id={list}>{options.map((o) => <option key={o} value={o} />)}</datalist>
    </div>
  );
}
