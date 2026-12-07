import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, ChevronUp, Copy, NotebookPen, SquareArrowOutUpRight, Trash2, X } from "lucide-react";
import { pushBackInterceptor } from "@/lib/back";
import { useApp } from "@/app";
import { api, type MarkdownRequest, type Note } from "@/lib/api";
import { fieldsOf, parseTags, sameFields, type NoteDraft, type NoteFields } from "@/lib/notes";
import { renderMarkdown } from "@/lib/markdown";
import { linkEdit, useLinkBible } from "@/lib/note-links";
import type { Book } from "@/lib/bible";
import { HIGHLIGHT_COLORS } from "@/lib/marks";
import { sendNoteLink } from "@/lib/note-window";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { t } from "@/lib/i18n";

/**
 * Color swatches plus note and delete actions, shown at a selection or highlight.
 * A bar along the bottom, so it never fights the system's own selection handles.
 */
export function MarkToolbar({
  current,
  onColor,
  onNote,
  onDelete,
  onClose,
}: {
  current?: number;
  onColor: (color: number) => void;
  onNote: () => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    const back = pushBackInterceptor(() => {
      onClose();
      return true;
    });
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
      back();
    };
  }, [onClose]);
  return (
    <div
      ref={ref}
      role="toolbar"
      aria-label={t("Highlight")}
      onPointerDown={(e) => e.preventDefault()}
      style={{ bottom: "calc(var(--nav-h) + env(safe-area-inset-bottom))" }}
      className="fixed inset-x-0 z-50 transform-gpu border-t border-line bg-surface px-2 pb-2 pt-2 shadow-[0_-6px_24px_rgba(0,0,0,0.25)]"
    >
      <div className="mx-auto flex max-w-lg items-center justify-between gap-0.5">
        {HIGHLIGHT_COLORS.map((c) => (
          <button
            key={c.index}
            title={t(c.name)}
            aria-label={t("Highlight {color}", { color: t(c.name) })}
            onClick={() => onColor(c.index)}
            className="flex h-11 w-11 items-center justify-center rounded-full active:bg-bar"
          >
            <span
              className={cn(
                `hl-dot-${c.index} h-5 w-5 rounded-full ring-1 ring-black/20`,
                current === c.index && "ring-2 ring-fg",
              )}
            />
          </button>
        ))}
        <span className="h-7 w-px bg-line" />
        <button
          title={t("Note")}
          aria-label={t("Add note")}
          onClick={onNote}
          className="flex h-11 items-center gap-1 rounded-md px-2 text-sm active:bg-bar"
        >
          <NotebookPen size={18} />
        </button>
        {onDelete && (
          <button
            title={t("Remove highlight")}
            aria-label={t("Remove highlight")}
            onClick={onDelete}
            className="flex h-11 w-11 items-center justify-center rounded-full active:bg-bar"
          >
            <Trash2 size={18} />
          </button>
        )}
        <button
          title={t("Close")}
          aria-label={t("Close")}
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center rounded-full active:bg-bar"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}

/**
 * Opens a link clicked in a note: the app's own links, such as a Bible verse, with `onAppLink`, else in the main
 * window; others in the browser.
 */
function openNoteLink(a: HTMLAnchorElement, onAppLink: ((href: string) => void) | undefined, onError: (message: string) => void) {
  const href = a.getAttribute("href") ?? "";
  if (href.startsWith("pergament:")) (onAppLink ?? sendNoteLink)(href);
  else api.openExternal(a.href).catch((e) => onError(String(e)));
}

/** Puts a note on the clipboard as Markdown. */
export async function copyNoteMarkdown(request: MarkdownRequest) {
  await navigator.clipboard.writeText(await api.noteMarkdown(request));
}

/** Copies a saved note as Markdown by its guid, and tells how that went. */
export function useCopyNote() {
  const { toast } = useApp();
  return async (guid: string) => {
    try {
      await copyNoteMarkdown({ guid });
      toast(t("Note copied"));
    } catch (e) {
      toast(t("Copy failed: {error}", { error: String(e) }));
    }
  };
}

/**
 * A note as shown in the study pane and in Personal Study. With `onToggle`, a
 * note cut off at four lines can be opened to its whole text, links and all.
 */
export function NoteCard({
  note,
  onClick,
  subtitle,
  expanded = false,
  onToggle,
  onCopy,
  onAppLink,
}: {
  note: Note;
  onClick?: () => void;
  subtitle?: string;
  expanded?: boolean;
  onToggle?: () => void;
  /** Copies the note as Markdown; without it the card offers no copy. */
  onCopy?: () => void;
  /** Opens the app's own links, such as a Bible verse; without it the main window opens them. */
  onAppLink?: (href: string) => void;
}) {
  const body = useRef<HTMLDivElement>(null);
  const [clipped, setClipped] = useState(false);
  // Measured while clamped: the toggle only shows where there is more to see. A pane that gets narrower or wider
  // wraps the text anew, so it is measured again then.
  useLayoutEffect(() => {
    const el = body.current;
    if (!el || expanded) return;
    const measure = () => setClipped(el.scrollHeight > el.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [note.content, expanded]);
  const toggle = onToggle && (clipped || expanded);
  /** Links in the whole note open in the app or the browser; a click elsewhere on it edits the note. */
  const onBodyClick = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    if (!a) {
      // Selecting text to copy it is not a request to edit.
      if (window.getSelection()?.isCollapsed !== false) onClick?.();
      return;
    }
    e.preventDefault();
    // The study pane would otherwise follow the link itself.
    e.stopPropagation();
    openNoteLink(a, onAppLink, () => undefined);
  };
  const bar = <span className={cn("w-1 shrink-0 self-stretch", note.color ? `hl-dot-${note.color}` : "bg-line")} />;
  const tags = note.tags.length > 0 && (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {note.tags.map((t) => (
        <span key={t} className="rounded border border-line px-1.5 py-0.5 text-xs">
          {t}
        </span>
      ))}
    </div>
  );
  const head = (
    <>
      {subtitle && <div className="truncate text-xs text-muted">{subtitle}</div>}
      {note.title && <div className="font-semibold">{note.title}</div>}
    </>
  );
  const buttons = (toggle ? 1 : 0) + (onCopy ? 1 : 0);
  const frame = cn(
    "flex w-full gap-3 rounded-md border border-line p-3 text-left hover:bg-bar",
    buttons === 1 && "pr-9",
    buttons === 2 && "pr-16",
  );
  const card = expanded ? (
    // A button cannot hold links, so the whole note is a plain block; the title stays the button.
    <div className={frame}>
      {bar}
      <div className="min-w-0 flex-1">
        <button onClick={onClick} aria-label={note.title || subtitle ? undefined : t("Edit note")} className="block w-full text-left">
          {head}
        </button>
        {note.content && (
          <div
            className="note-md text-sm text-fg/85"
            onClick={onBodyClick}
            dangerouslySetInnerHTML={{ __html: renderMarkdown(note.content, { links: true }) }}
          />
        )}
        {tags}
      </div>
    </div>
  ) : (
    <button onClick={onClick} className={frame}>
      {bar}
      <div className="min-w-0 flex-1">
        {head}
        {note.content && (
          <div
            ref={body}
            className="note-md line-clamp-4 text-sm text-fg/85"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(note.content, { links: false }) }}
          />
        )}
        {tags}
      </div>
    </button>
  );
  if (!onToggle && !onCopy) return card;
  const label = expanded ? t("Show less") : t("Show whole note");
  // Outside the card's button, which cannot hold another; a click here is not a request to edit.
  return (
    <div className="relative">
      {card}
      <div className="absolute right-2 top-2 flex gap-1">
        {onCopy && (
          <button
            title={t("Copy note")}
            aria-label={t("Copy note")}
            onClick={(e) => {
              e.stopPropagation();
              onCopy();
            }}
            className="p-1 text-muted hover:text-accent"
          >
            <Copy size={16} />
          </button>
        )}
        {toggle && (
          <button
            title={label}
            aria-label={label}
            aria-expanded={expanded}
            onClick={onToggle}
            className="p-1 text-muted hover:text-accent"
          >
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        )}
      </div>
    </div>
  );
}

export type NoteSaveInput = { title: string; content: string; tags: string[] };

/** Saves a draft: an existing note by its guid, a new one on the page and highlight it was started on. */
export const saveDraft = (draft: NoteDraft, input: NoteSaveInput) =>
  api.saveNote(draft.note.guid ? null : (draft.target ?? null), {
    ...input,
    guid: draft.note.guid,
    blockType: draft.blockType ?? 0,
    blockIdentifier: draft.blockIdentifier ?? null,
    markGuid: draft.markGuid ?? null,
  });

/** What to copy for a draft, with its text as typed: a saved note by its guid, a new one by its page and block. */
export const requestFor = (draft: NoteDraft, input: NoteSaveInput): MarkdownRequest => ({
  guid: draft.note.guid ?? null,
  target: draft.note.guid ? null : (draft.target ?? null),
  blockType: draft.blockType ?? 0,
  blockIdentifier: draft.blockIdentifier ?? null,
  text: input,
});

/** The fields of a note and its buttons, shared by the study pane's editor and the note window. */
export function NoteForm({
  note,
  initial,
  focus = true,
  disabled = false,
  onSave,
  onDelete,
  onCopy,
  onCancel,
  onDirty,
  onChange,
  onError,
  onAppLink,
  onOpenLink,
  books = null,
}: {
  note: Partial<Note>;
  /** Fields to start with instead of the note's, such as unsaved text moved from another editor. */
  initial?: NoteFields;
  /** Focus the title once this is true; a hidden field cannot take focus. */
  focus?: boolean;
  disabled?: boolean;
  onSave: (input: NoteSaveInput) => void;
  onDelete?: () => void;
  /** Copies the fields as typed as Markdown; without it the form offers no copy. */
  onCopy?: (input: NoteSaveInput) => Promise<void>;
  onCancel: () => void;
  /** Called with whether the fields differ from the note as opened. */
  onDirty?: (dirty: boolean) => void;
  onChange?: (fields: NoteFields) => void;
  onError?: (message: string) => void;
  /** Opens the app's own links in the preview, such as a Bible verse; without it the main window opens them. */
  onAppLink?: (href: string) => void;
  /** Opens the verses Ctrl+P links; without it Ctrl+P does nothing. */
  onOpenLink?: (href: string) => void;
  /** The books of the Bible that Ctrl+L links references to; without them it links no reference. */
  books?: Book[] | null;
}) {
  const start = initial ?? fieldsOf(note);
  const [title, setTitle] = useState(start.title);
  const [content, setContent] = useState(start.content);
  const [tags, setTags] = useState(start.tags);
  const [preview, setPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  /** Where the caret goes once a link set without the browser's editing is shown. */
  const caret = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (caret.current == null) return;
    contentRef.current?.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  }, [content]);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  const empty = !title.trim() && !content.trim();
  const input = (): NoteSaveInput => ({ title: title.trim(), content, tags: parseTags(tags) });
  const copy = () =>
    onCopy?.(input())
      .then(() => setCopied(true))
      .catch((e) => onError?.(String(e)));
  const dirty = !sameFields({ title, content, tags }, fieldsOf(note));
  useEffect(() => onDirty?.(dirty), [dirty, onDirty]);
  useEffect(() => onChange?.({ title, content, tags }), [title, content, tags, onChange]);
  useEffect(() => {
    if (focus) titleRef.current?.focus();
  }, [focus]);
  /** Makes the selected text a link; a Bible reference links to its verses, and `open` opens the first of them. */
  const linkSelection = (open: boolean) => {
    const area = contentRef.current;
    if (!area || area.selectionStart === area.selectionEnd) return;
    const edit = linkEdit(area.value, area.selectionStart, area.selectionEnd, books);
    area.setSelectionRange(edit.start, edit.end);
    // Typed through the browser, the link can be undone; where that is missing, the text is set directly.
    if (document.execCommand?.("insertText", false, edit.text)) {
      area.setSelectionRange(edit.caret, edit.caret);
    } else {
      caret.current = edit.caret;
      setContent(area.value.slice(0, edit.start) + edit.text + area.value.slice(edit.end));
    }
    if (open && edit.href) onOpenLink?.(edit.href);
  };
  /** Links in the preview open in the app or the browser, not in the editor's window. */
  const openLink = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    if (!a) return;
    e.preventDefault();
    // A host around the form, such as the study pane, must not handle the same click.
    e.stopPropagation();
    openNoteLink(a, onAppLink, (message) => onError?.(message));
  };
  return (
    <fieldset disabled={disabled} className="flex min-h-0 flex-1 flex-col gap-3">
      <Input
        id="note-title"
        ref={titleRef}
        placeholder={t("Title")}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="h-auto py-2 text-base"
      />
      <div role="group" aria-label={t("Note")} className="-mb-1.5 flex items-center justify-end gap-1 text-xs">
        {!preview && books && (
          <button
            type="button"
            onClick={() => linkSelection(false)}
            className="mr-auto rounded px-1.5 py-1 text-muted active:bg-bar"
          >
            {t("Link a Bible reference")}
          </button>
        )}
        {!preview && onOpenLink && books && (
          <button
            type="button"
            onClick={() => linkSelection(true)}
            className="rounded px-1.5 py-1 text-muted active:bg-bar"
          >
            {t("Link and open")}
          </button>
        )}
        {[false, true].map((on) => (
          <button
            key={String(on)}
            type="button"
            aria-pressed={preview === on}
            onClick={() => setPreview(on)}
            className="rounded px-2 py-0.5 text-muted hover:text-fg aria-pressed:bg-bar aria-pressed:font-medium aria-pressed:text-fg"
          >
            {on ? t("Preview") : t("Write")}
          </button>
        ))}
      </div>
      {preview ? (
        <div
          data-testid="note-preview"
          onClick={openLink}
          className="note-md min-h-0 flex-1 overflow-auto rounded-md border border-line px-3 py-2"
          dangerouslySetInnerHTML={{
            __html: renderMarkdown(content, { links: true }) || `<p class="text-muted">${t("Nothing to preview")}</p>`,
          }}
        />
      ) : (
        <Textarea
          id="note-content"
          ref={contentRef}
          placeholder={t("Note")}
          rows={6}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="min-h-0 flex-1 resize-none text-base"
        />
      )}
      <Input
        id="note-tags"
        placeholder={t("Tags, separated by commas")}
        value={tags}
        onChange={(e) => setTags(e.target.value)}
        className="h-auto py-2"
      />
      <div className="flex items-center gap-2">
        {onDelete && (
          <Button variant="ghost" onClick={onDelete} className="px-3 text-muted hover:text-fg">
            <Trash2 size={16} /> {t("Delete")}
          </Button>
        )}
        {onCopy && (
          <Button variant="ghost" disabled={empty} onClick={() => void copy()}>
            <Copy size={16} /> {copied ? t("Copied") : t("Copy")}
          </Button>
        )}
        <span className="flex-1" />
        <Button variant="ghost" onClick={onCancel}>
          {t("Cancel")}
        </Button>
        <Button disabled={empty} onClick={() => onSave(input())}>
          {t("Save")}
        </Button>
      </div>
    </fieldset>
  );
}

/**
 * Saving and deleting the note being written: it stays open until the backend
 * agreed, so a failure does not lose the text, and a second click does nothing.
 */
function useNoteWriter(id: number | undefined) {
  const { closeNote, notesChanged, toast } = useApp();
  const busy = useRef(false);
  const [saving, setSaving] = useState<number | null>(null);
  const run = (action: () => Promise<unknown>) => {
    if (busy.current) return;
    busy.current = true;
    setSaving(id ?? null);
    action()
      .then(() => {
        notesChanged();
        return closeNote(id, { force: true });
      })
      .catch((e) => toast(String(e)))
      .finally(() => {
        busy.current = false;
        setSaving(null);
      });
  };
  return { saving, run };
}

/**
 * The note being written in the reader's study pane, in place of its card. It
 * saves to the page the note was started on and can move to the note window.
 * The app's own links in its preview open with `onAppLink`, else in the app.
 */
export function InlineNoteEditor({ onAppLink }: { onAppLink?: (href: string) => void }) {
  const { note, noteFull, closeNote, setNoteDirty, setNoteFields, popOutNote, toast, view, publications, lang, bibles, openLink } =
    useApp();
  const bible = useLinkBible(view.name === "reader" ? view.target.publication : null, publications, lang, bibles);
  const { saving, run } = useNoteWriter(note?.id);
  // On its own screen the note is drawn by the app's page, not by the pane.
  if (!note || note.moving || noteFull) return null;
  const { id, draft } = note;
  const label = draft.note.guid ? t("Edit note") : t("New note");
  return (
    <section
      role="form"
      aria-label={label}
      data-note-editor
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          void closeNote(id);
        }
      }}
      className="flex min-h-[320px] flex-col gap-3 rounded-md border border-accent bg-surface p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">{label}</h4>
        <button
          type="button"
          title={t("Open in a separate screen")}
          aria-label={t("Open in a separate screen")}
          onClick={() => void popOutNote()}
          className="p-1 text-muted hover:text-accent"
        >
          <SquareArrowOutUpRight size={16} />
        </button>
      </div>
      <NoteForm
        key={`${id}.${note.restart ?? 0}`}
        disabled={saving === id}
        note={draft.note}
        initial={note.fields}
        onDirty={setNoteDirty}
        onChange={setNoteFields}
        onError={toast}
        onAppLink={onAppLink ?? ((href) => void openLink(href))}
        books={bible?.books}
        onCancel={() => void closeNote(id)}
        onSave={(input) => run(() => saveDraft(draft, input))}
        onCopy={(input) => copyNoteMarkdown(requestFor(draft, input))}
        onDelete={draft.note.guid ? () => run(() => api.deleteNote(draft.note.guid!)) : undefined}
      />
    </section>
  );
}

/**
 * A note on a screen of its own, for a phone: the app's page steps aside and the
 * form fills the screen, with Back closing it after asking about unsaved text.
 */
export function NoteScreen({ onAppLink }: { onAppLink?: (href: string) => void }) {
  const { note, noteFull, closeNote, setNoteDirty, toast, view, publications, lang, bibles, openLink } = useApp();
  const bible = useLinkBible(view.name === "reader" ? view.target.publication : null, publications, lang, bibles);
  const id = note?.id;
  const { saving, run } = useNoteWriter(id);
  // Android's Back leaves the note, after the question about unsaved text.
  useEffect(() => {
    if (!noteFull) return;
    return pushBackInterceptor(() => {
      void closeNote(id);
      return true;
    });
  }, [noteFull, id, closeNote]);
  if (!noteFull || !note) return null;
  const { draft } = note;
  const label = draft.note.guid ? t("Edit note") : t("New note");
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      data-note-editor
      className="fixed inset-0 z-40 flex flex-col gap-3 bg-surface p-4 text-fg"
      style={{
        paddingTop: "calc(0.75rem + env(safe-area-inset-top))",
        paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))",
      }}
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => void closeNote(id)}
          aria-label={t("Back")}
          className="flex h-11 w-11 items-center justify-center rounded-full text-muted active:bg-bar"
        >
          <ArrowLeft size={22} />
        </button>
        <h1 className="flex-1 text-base font-semibold">{label}</h1>
      </div>
      <NoteForm
        key={id}
        disabled={saving === id}
        focus={false}
        note={draft.note}
        initial={note.fields}
        onDirty={setNoteDirty}
        onError={toast}
        onAppLink={onAppLink ?? ((href) => void openLink(href))}
        books={bible?.books}
        onCancel={() => void closeNote(id)}
        onSave={(input) => run(() => saveDraft(draft, input))}
        onCopy={(input) => copyNoteMarkdown(requestFor(draft, input))}
        onDelete={draft.note.guid ? () => run(() => api.deleteNote(draft.note.guid!)) : undefined}
      />
    </div>
  );
}
