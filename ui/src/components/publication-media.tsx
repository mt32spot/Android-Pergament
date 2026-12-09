import { useEffect, useMemo, useState } from "react";
import { Clapperboard, CloudDownload, Play, Trash2 } from "lucide-react";
import { useApp } from "@/app";
import { api, type MediaFile, type MediaRef } from "@/lib/api";
import { useMediaDownloads } from "@/components/media-card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { mediaKeyOf } from "@/lib/playlist";
import { linkedItem, localItem } from "@/lib/recording";
import { formatDuration, sizeMb } from "@/lib/player";
import { t } from "@/lib/i18n";

/** Quality of a rendition as a number (`"720p"` → 720, audio → 0). */
const height = (label: string) => parseInt(label, 10) || 0;

/** The rendition to download: the best one up to `limit` lines, else the smallest. */
const best = (files: MediaFile[], limit = 720) => {
  const sorted = [...files].sort((a, b) => height(a.label) - height(b.label));
  return [...sorted].reverse().find((f) => height(f.label) <= limit) ?? sorted[0];
};

/** How many recordings are fetched at the same time. */
const PARALLEL = 3;

/** The heights offered at the top of the dialog; "auto" means the best up to 720p. */
const QUALITIES = ["auto", "1080p", "720p", "480p", "360p"];
const limitOf = (quality: string) => (quality === "auto" ? 720 : parseInt(quality, 10) || 720);

/** The recordings a publication links to; `null` while loading, `[]` when there are none. */
export function usePublicationMedia(dir: string | null) {
  const [refs, setRefs] = useState<MediaRef[] | null>(null);
  useEffect(() => {
    let live = true;
    setRefs(null);
    if (!dir) return;
    api
      .publicationMedia(dir)
      .then((r) => live && setRefs(r), () => live && setRefs([]));
    return () => {
      live = false;
    };
  }, [dir]);
  return refs;
}

/** Every recording of the publication with its qualities, a play button and a download button. */
function MediaListDialog({ refs, onClose }: { refs: MediaRef[]; onClose: () => void }) {
  const { playItem, toast } = useApp();
  const lang = refs[0]?.lang_code ?? "";
  const store = useMediaDownloads(lang);
  const [files, setFiles] = useState<Record<string, MediaFile[]>>({});
  const [busy, setBusy] = useState(false);
  const [quality, setQuality] = useState("auto");
  const limit = limitOf(quality);
  const keys = useMemo(() => refs.map((r) => mediaKeyOf(r)), [refs]);

  useEffect(() => {
    let live = true;
    for (const ref of refs) {
      const key = mediaKeyOf(ref);
      api.mediaLinks(ref).then(
        (list) => live && setFiles((f) => ({ ...f, [key]: list })),
        () => live && setFiles((f) => ({ ...f, [key]: [] })),
      );
    }
    return () => {
      live = false;
    };
  }, [refs]);

  const play = async (ref: MediaRef) => {
    // Re-read the downloads so a file that vanished (interrupted cleanup, OS
    // eviction) is not offered as playable; media_downloads also prunes them.
    await store.refresh();
    const copy = store.downloaded.get(mediaKeyOf(ref));
    try {
      if (copy) {
        playItem({ ...(await localItem(copy)), retry: () => linkedItem(ref) });
      } else {
        playItem(await linkedItem(ref));
      }
      onClose();
    } catch (e) {
      toast(String(e instanceof Error ? e.message : e));
    }
  };

  const download = async (ref: MediaRef) => {
    const key = mediaKeyOf(ref);
    if (store.progress[key]) return;
    const rendition = best(files[key] ?? [], limit);
    if (!rendition) {
      toast(t("This recording is not available."));
      return;
    }
    await store.downloadRef(ref, rendition.label, rendition.title, rendition.size ?? null).catch(() => undefined);
  };

  /** Downloads every recording of the publication that is not saved yet, a few at a time. */
  const downloadAll = async () => {
    if (busy) return;
    setBusy(true);
    const queue = refs.filter((ref) => !store.downloaded.has(mediaKeyOf(ref)));
    let done = 0;
    let failed = 0;
    const worker = async () => {
      for (;;) {
        const ref = queue.shift();
        if (!ref) return;
        const key = mediaKeyOf(ref);
        if (store.progress[key]) continue;
        let list = files[key];
        if (!list) {
          list = await api.mediaLinks(ref).catch(() => []);
          setFiles((f) => ({ ...f, [key]: list! }));
        }
        const rendition = best(list, limit);
        if (!rendition) {
          failed++;
          continue;
        }
        try {
          await store.downloadRef(ref, rendition.label, rendition.title, rendition.size ?? null);
          done++;
        } catch {
          failed++;
        }
      }
    };
    try {
      await Promise.all(Array.from({ length: PARALLEL }, worker));
      if (done > 0) toast(t("Downloaded {n} recordings", { n: done }));
      if (failed > 0) toast(t("Download failed: {error}", { error: t("{n} recordings", { n: failed }) }));
    } finally {
      setBusy(false);
    }
  };

  const missing = keys.filter((k) => !store.downloaded.has(k)).length;
  // What the download would take at this quality, so the space is known before starting.
  const pending = useMemo(() => {
    let bytes = 0;
    let known = true;
    for (const ref of refs) {
      const key = mediaKeyOf(ref);
      if (store.downloaded.has(key)) continue;
      const list = files[key];
      if (!list) {
        known = false;
        continue;
      }
      bytes += best(list, limit)?.size ?? 0;
    }
    return { bytes, known };
  }, [refs, files, limit, store.downloaded]);
  const summary =
    missing === 0
      ? t("All downloaded")
      : `${t("{n} recordings", { n: missing })} · ${pending.known && pending.bytes > 0 ? sizeMb(pending.bytes) : t("Loading…")}`;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        closeButton
        aria-describedby={undefined}
        className="flex max-h-[min(85dvh,40rem)] w-[min(96vw,27.5rem)] flex-col gap-0 overflow-hidden rounded-xl p-0 shadow-lg"
      >
        <div className="border-b border-line px-4 py-3 pr-14">
          <DialogTitle className="text-base">{t("Multimedia")}</DialogTitle>
          <p className="mt-0.5 truncate text-[13px] text-muted">{summary}</p>
        </div>
        {/* In the dialog itself: a native select would open the system picker over the app. */}
        <div className="flex items-center gap-2 border-b border-line px-3 py-2">
          <span className="shrink-0 text-[13px] text-muted">{t("Quality")}</span>
          <div
            role="group"
            aria-label={t("Quality")}
            className="no-scrollbar flex min-w-0 flex-1 gap-0.5 overflow-x-auto rounded-md bg-bar p-0.5"
          >
            {QUALITIES.map((q) => (
              <button
                key={q}
                type="button"
                aria-pressed={quality === q}
                onClick={() => setQuality(q)}
                className={cn(
                  "min-h-9 shrink-0 rounded px-2.5 text-[13px] font-medium",
                  quality === q ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg",
                )}
              >
                {q === "auto" ? t("Automatic") : q}
              </button>
            ))}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
          {refs.map((ref, i) => {
            const key = keys[i];
            const copy = store.downloaded.get(key);
            const running = store.progress[key];
            const list = files[key];
            const rendition = list ? best(list, limit) : undefined;
            const title = rendition?.title ?? `${t("Recording")} ${ref.track}`;
            const meta = [
              rendition?.label,
              rendition?.duration != null ? formatDuration(rendition.duration) : "",
              rendition?.size ? sizeMb(rendition.size) : "",
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <div key={key} className="flex items-center gap-2 rounded-lg px-2 py-2.5 hover:bg-bar">
                <button
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  onClick={() => void play(ref)}
                  title={title}
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-md border border-line">
                    <Play size={15} />
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 block text-sm leading-snug">{title}</span>
                    <span className="text-xs text-muted">
                      {list === undefined ? t("Loading…") : meta || t("Not available")}
                    </span>
                  </span>
                </button>
                {running ? (
                  <div className="w-12" role="progressbar" aria-label={t("Downloading")}>
                    <Progress value={running.total ? (running.done / running.total) * 100 : null} />
                  </div>
                ) : copy ? (
                  <button
                    aria-label={t("Remove download")}
                    title={t("Remove download")}
                    className="flex size-10 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-fg"
                    onClick={() => void store.remove(copy)}
                  >
                    <Trash2 size={17} />
                  </button>
                ) : (
                  <button
                    aria-label={t("Download")}
                    title={t("Download")}
                    className="flex size-10 shrink-0 items-center justify-center rounded-md border border-line hover:bg-surface disabled:opacity-40"
                    onClick={() => void download(ref)}
                    disabled={!rendition}
                  >
                    <CloudDownload size={16} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <div
          className="border-t border-line p-3"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <button
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-brand px-3 text-sm font-medium text-brand-fg disabled:opacity-50 dark:bg-fg dark:text-surface"
            onClick={() => void downloadAll()}
            disabled={busy || missing === 0}
          >
            <CloudDownload size={16} />
            {busy
              ? t("Downloading…")
              : missing === 0
                ? t("All downloaded")
                : t("Download all ({n})", { n: missing })}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** The "Multimedia" entry of a publication's menu; nothing when the publication links to no recording. */
export function PublicationMediaMenu({
  dir,
  itemClass,
  close,
  onOpen,
}: {
  dir: string;
  itemClass: string;
  close: () => void;
  onOpen: () => void;
}) {
  const refs = usePublicationMedia(dir);
  if (!refs || refs.length === 0) return null;
  return (
    <button
      className={itemClass}
      onClick={() => {
        close();
        onOpen();
      }}
    >
      <Clapperboard size={17} />
      {t("Multimedia ({n})", { n: refs.length })}
    </button>
  );
}

/** The recordings of a publication, in a dialog. Mount it outside the menu that opens it. */
export function PublicationMediaDialog({ dir, onClose }: { dir: string; onClose: () => void }) {
  const refs = usePublicationMedia(dir);
  if (!refs || refs.length === 0) return null;
  return <MediaListDialog refs={refs} onClose={onClose} />;
}
