import { api, type Media, type MediaDownload, type MediaFile, type MediaRef } from "@/lib/api";
import { mediaFileUrl } from "@/lib/media";
import type { PlayerItem } from "@/lib/player";
import { t } from "@/lib/i18n";

export const sources = (files: MediaFile[]) =>
  files.map((f) => ({ label: f.label, url: f.url, size: f.size, subtitles: f.subtitles }));

/** A catalog recording, streamed from jw.org. */
export const streamItem = (m: Media): PlayerItem => ({
  title: m.title,
  kind: m.kind,
  poster: m.image,
  sources: sources(m.files),
});

/** A downloaded file, played from disk through a blob URL (the asset protocol is unreliable for video on Android). */
export async function localItem(d: MediaDownload): Promise<PlayerItem> {
  const url = await mediaFileUrl(d.path);
  const subtitles = d.subtitlePath ? await mediaFileUrl(d.subtitlePath) : null;
  return {
    title: d.title,
    kind: d.kind,
    poster: d.image,
    sources: [
      {
        label: "",
        url,
        size: d.size,
        subtitles,
      },
    ],
  };
}

/** The downloaded copy of a recording, played from disk; null when it was not downloaded. */
export async function downloadedItem(key: string, langCode: string, downloads?: MediaDownload[]): Promise<PlayerItem | null> {
  const list = downloads ?? (await api.mediaDownloads().catch(() => []));
  const copy = list.find((d) => d.key === key && d.langCode === langCode);
  return copy ? localItem(copy) : null;
}

/** A catalog recording: the downloaded copy when there is one, otherwise streamed from jw.org. */
export async function catalogItem(m: Media, langCode: string, downloads?: MediaDownload[]): Promise<PlayerItem> {
  return (await downloadedItem(m.key, langCode, downloads)) ?? streamItem(m);
}

/** A recording that a publication links to; the downloaded copy first, then its files from jw.org. */
export async function linkedItem(media: MediaRef): Promise<PlayerItem> {
  const files = await api.mediaLinks(media);
  if (files.length === 0) throw new Error(t("This recording is not available."));
  return { title: files[0].title, kind: media.kind, poster: files[0].poster, sources: sources(files) };
}
