import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  Captions,
  ChevronDown,
  ExternalLink,
  Pause,
  Play,
  Radio,
  Repeat,
  RotateCcw,
  RotateCw,
  Settings,
  SkipBack,
  StepBack,
  StepForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useApp } from "@/app";
import { api } from "@/lib/api";
import { useImageUrl } from "@/lib/media";
import { SPEEDS, formatDuration, pickSource, sizeMb, type PlayerItem, type PlayerSource } from "@/lib/player";
import {
  AUTO_CEILING,
  HEALTHY_AHEAD,
  HEALTHY_FOR_MS,
  autoStart,
  stepDown,
  stepUp,
  tooManyStalls,
} from "@/lib/quality";
import { loadAutoQuality, loadMediaQuality, saveAutoQuality, saveMediaQuality } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";

/** MIME type from the file extension, so `<source>` declares the right format without forcing CORS. */
const MEDIA_TYPES: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  ogv: "video/ogg",
  mov: "video/quicktime",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  wav: "audio/wav",
  flac: "audio/flac",
};

const sourceType = (url: string) => {
  const ext = url.split("?")[0].split("#")[0].split(".").pop()?.toLowerCase() ?? "";
  return MEDIA_TYPES[ext];
};

/** Height of the window in device pixels, which is what a recording can use at most. */
const windowHeight = () => Math.round(window.innerHeight * (window.devicePixelRatio || 1));

const iconButton = "flex h-8 w-8 items-center justify-center rounded-md hover:bg-bar";
const chip = "flex items-center gap-1 rounded-md px-2 py-1 hover:bg-bar aria-pressed:bg-bar aria-pressed:font-medium";
const select = "h-8 min-w-28 px-2";

function Control({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(iconButton, "disabled:opacity-40")}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/**
 * The recording being played. It lives in the content area next to the rail
 * and keeps playing when the user navigates: minimised it is a bar at the
 * bottom, expanded it fills the content area. The `<video>` element stays
 * mounted when switching, so playback is not interrupted.
 *
 * It plays a queue: one item, or a whole playlist that moves on to the next
 * item when one ends. A picture in the queue stays until Next is pressed.
 */
export function PlayerHost() {
  const { player } = useApp();
  return player ? <Player key={player.id} items={player.items} first={player.index} /> : null;
}

/** The quality to start an item with. */
const startSource = (item: PlayerItem) =>
  loadAutoQuality() ? autoStart(item.sources, windowHeight()) : pickSource(item.sources, loadMediaQuality());

function Player({ items, first }: { items: PlayerItem[]; first: number }) {
  const { lang, view, closePlayer, viewer } = useApp();
  const [index, setIndex] = useState(first);
  const [override, setOverride] = useState<PlayerItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const item = override ?? items[index];
  const picture = item.kind === "image";
  const [full, setFull] = useState(true);
  const [auto, setAuto] = useState(loadAutoQuality);
  const [source, setSource] = useState<PlayerSource | undefined>(() => startSource(item));
  const [speed, setSpeed] = useState(1);
  const [repeat, setRepeat] = useState(false);
  const [captions, setCaptions] = useState(false);
  const [menu, setMenu] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paused, setPaused] = useState(true);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const media = useRef<HTMLVideoElement>(null);
  const root = useRef<HTMLDivElement>(null);
  /** Where to continue after switching quality. */
  const resume = useRef(0);
  /** When playback ran dry, and the qualities that did not keep up (never tried again). */
  const stalls = useRef<number[]>([]);
  const blocked = useRef(new Set<string>());
  const healthySince = useRef<number | null>(null);
  const poster = useImageUrl(item.poster);
  const pictureUrl = useImageUrl(picture ? (source?.url ?? null) : null);

  const viewerRef = useRef(viewer);
  viewerRef.current = viewer;
  useEffect(() => {
    if (media.current) media.current.muted = muted;
  }, [muted, source?.url, index]);

  // Going somewhere else in the app shrinks the player to its bar.
  const shownView = useRef(view);
  useEffect(() => {
    if (shownView.current !== view) setFull(false);
    shownView.current = view;
  }, [view]);

  const applyCaptions = (on: boolean) => {
    const track = media.current?.textTracks[0];
    if (track) track.mode = on ? "showing" : "disabled";
  };
  useEffect(() => applyCaptions(captions), [captions]);

  const toggle = useCallback(() => {
    const el = media.current;
    if (!el) return;
    if (el.paused) void el.play().catch(() => undefined);
    else el.pause();
  }, []);
  const seekBy = useCallback((delta: number) => {
    const el = media.current;
    if (el) el.currentTime = Math.max(0, Math.min(el.duration || Infinity, el.currentTime + delta));
  }, []);

  // A recording that fills the content area is closed with its buttons; touch has no keyboard to take.

  const onLoaded = () => {
    const el = media.current;
    if (!el) return;
    setDuration(el.duration || 0);
    el.playbackRate = speed;
    if (resume.current > 0) el.currentTime = resume.current;
    else if (item.start) el.currentTime = item.start;
    resume.current = 0;
    applyCaptions(captions);
  };
  /** Show another item of the queue, from its start and in its own quality. */
  const goTo = (i: number) => {
    if (i < 0 || i >= items.length || i === index) return;
    resume.current = 0;
    stalls.current = [];
    blocked.current.clear();
    healthySince.current = null;
    setError(null);
    setNotice(null);
    setOverride(null);
    setTime(0);
    setDuration(0);
    setIndex(i);
    setSource(startSource(items[i]));
  };
  /** The item played to its end (or its end trim): repeat it, go on to the next one, or stop after the last. */
  const finished = (el: HTMLVideoElement) => {
    if (repeat) {
      el.currentTime = item.start ?? 0;
      void el.play().catch(() => undefined);
    } else if (index < items.length - 1) goTo(index + 1);
    else el.pause();
  };
  const switchTo = (s: PlayerSource) => {
    resume.current = media.current?.currentTime ?? 0;
    stalls.current = [];
    healthySince.current = null;
    setError(null);
    setSource(s);
  };
  /** The user picked a fixed quality. */
  const choose = (s: PlayerSource) => {
    const height = parseInt(s.label, 10);
    if (height) saveMediaQuality(height);
    setAuto(false);
    switchTo(s);
  };
  const chooseAuto = () => {
    saveAutoQuality();
    setAuto(true);
    blocked.current.clear();
    const s = autoStart(item.sources, windowHeight());
    if (s && s.url !== source?.url) switchTo(s);
  };
  /** Playback ran dry: after two stalls in a short time, drop to the next smaller quality. */
  const onWaiting = (el: HTMLVideoElement) => {
    if (!auto || !source || el.paused || el.seeking || el.currentTime < 1) return;
    stalls.current = [...stalls.current, Date.now()];
    if (!tooManyStalls(stalls.current, Date.now())) return;
    const lower = stepDown(item.sources, source);
    if (lower) {
      blocked.current.add(source.url);
      switchTo(lower);
    }
  };
  /** A buffer that stays full means the connection has room for the next quality. */
  const checkBuffer = (el: HTMLVideoElement) => {
    if (!auto || !source || el.paused || el.seeking) return void (healthySince.current = null);
    let ahead = 0;
    for (let i = 0; i < el.buffered.length; i++) {
      if (el.buffered.start(i) <= el.currentTime && el.currentTime <= el.buffered.end(i)) {
        ahead = el.buffered.end(i) - el.currentTime;
      }
    }
    if (ahead < HEALTHY_AHEAD) return void (healthySince.current = null);
    const now = Date.now();
    healthySince.current ??= now;
    if (now - healthySince.current < HEALTHY_FOR_MS) return;
    const up = stepUp(item.sources, source, Math.min(AUTO_CEILING, windowHeight()), blocked.current);
    if (up) switchTo(up);
    else healthySince.current = null;
  };
  const changeSpeed = (v: number) => {
    setSpeed(v);
    if (media.current) media.current.playbackRate = v;
  };
  const changeVolume = (v: number) => {
    setVolume(v);
    setMuted(v === 0);
    if (media.current) media.current.volume = v;
  };
  const toggleMute = () => setMuted((m) => !m);
  const onPlayError = (e?: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = e?.currentTarget || media.current;
    const err = video?.error;
    console.error("VIDEO PLAY ERROR:", err ? `code=${err.code} message=${err.message}` : "unknown");
    const isLocal = !!source?.url && source.url.startsWith("http://127.0.0.1");
    if (!override && isLocal && item.retry) {
      const at = media.current?.currentTime ?? 0;
      item
        .retry!()
        .then((next) => {
          if (at > 0) resume.current = at;
          setOverride(next);
          setSource(startSource(next));
          setError(null);
          setNotice(t("The downloaded copy could not be read. Streaming it instead."));
        })
        .catch(() => setError(t("This system cannot play the recording here. Open it in your browser instead.")));
      return;
    }
    setError(t("This system cannot play the recording here. Open it in your browser instead."));
  };
  const onPictureError = () => setError(t("This picture cannot be shown."));
  const remote = source?.url.startsWith("https://") ?? false;
  const label = `${remote ? t("Streaming") : t("Playing")} · ${item.title}`;

  const settings = (
    <PopoverContent
      container={root.current}
      side="top"
      align="end"
      aria-label={t("Settings")}
      className="flex min-w-[240px] flex-col gap-3"
    >
      {item.sources.length > 1 && (
        <label className="flex items-center justify-between gap-3">
          {t("Quality")}
          <Select
            value={auto ? "auto" : (source?.url ?? "")}
            onValueChange={(v) => (v === "auto" ? chooseAuto() : choose(item.sources.find((s) => s.url === v)!))}
          >
            <SelectTrigger aria-label={t("Quality")} className={select}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent container={root.current}>
              <SelectItem value="auto">{[t("Auto"), auto ? source?.label : ""].filter(Boolean).join(" · ")}</SelectItem>
              {item.sources.map((s) => (
                <SelectItem key={s.url} value={s.url}>
                  {[s.label, s.size ? sizeMb(s.size) : ""].filter(Boolean).join(" · ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      )}
      <label className="flex items-center justify-between gap-3">
        {t("Speed")}
        <Select value={String(speed)} onValueChange={(v) => changeSpeed(Number(v))}>
          <SelectTrigger aria-label={t("Speed")} className={select}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent container={root.current}>
            {SPEEDS.map((v) => (
              <SelectItem key={v} value={String(v)}>
                {v === 1 ? t("Normal") : `${v}×`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </label>
      <div className="flex flex-wrap gap-1">
        <button aria-pressed={repeat} className={chip} onClick={() => setRepeat((r) => !r)}>
          <Repeat size={16} />
          {t("Repeat")}
        </button>
        {source?.subtitles && (
          <button aria-pressed={captions} className={chip} onClick={() => setCaptions((c) => !c)}>
            <Captions size={16} />
            {t("Subtitles")}
          </button>
        )}
        {remote && source && (
          <button className={chip} onClick={() => void api.openExternal(source.url)}>
            <ExternalLink size={16} />
            {t("Open in browser")}
          </button>
        )}
      </div>
    </PopoverContent>
  );

  const controls = (
    <div className="relative shrink-0 border-t border-line bg-surface px-3 pb-2 pt-1">
      {!picture && (
        <Slider
          label={t("Position")}
          min={0}
          // A slider needs a range, so it waits for the length.
          max={duration || 1}
          disabled={!duration}
          step={0.1}
          value={[Math.min(time, duration || 0)]}
          onValueChange={([v]) => {
            setTime(v);
            if (media.current) media.current.currentTime = v;
          }}
          className="w-full cursor-pointer"
        />
      )}
      <div className="mt-1 flex items-center justify-between gap-3 text-[13px]">
        {full ? (
          <span className="flex min-w-0 items-center gap-2 text-muted">
            <Radio size={14} className="shrink-0" />
            <span className="truncate">{label}</span>
          </span>
        ) : (
          <button
            className="flex min-w-0 items-center gap-2 text-left text-muted hover:text-fg"
            title={t("Expand")}
            onClick={() => setFull(true)}
          >
            <Radio size={14} className="shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        )}
        {!picture && (
          <span className="shrink-0 tabular-nums text-muted">
            {formatDuration(time)}/{formatDuration(duration)}
          </span>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-1 truncate text-[13px] text-fg" title={error}>
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-1 truncate text-[13px] text-muted" title={notice}>
          {notice}
        </p>
      )}
      <div className="mt-1 flex items-center">
        {items.length > 1 && (
          <Control label={t("Previous")} onClick={() => goTo(index - 1)} disabled={index === 0}>
            <StepBack size={18} />
          </Control>
        )}
        {!picture && (
          <>
            <Control label={paused ? t("Play") : t("Pause")} onClick={toggle}>
              {paused ? <Play size={20} /> : <Pause size={20} />}
            </Control>
            <Control label={t("Back 5 seconds")} onClick={() => seekBy(-5)}>
              <RotateCcw size={18} />
            </Control>
            <Control label={t("Forward 15 seconds")} onClick={() => seekBy(15)}>
              <RotateCw size={18} />
            </Control>
            <Control label={t("Restart")} onClick={() => seekBy(-Infinity)}>
              <SkipBack size={18} />
            </Control>
            <Control label={muted ? t("Unmute") : t("Mute")} onClick={toggleMute}>
              {muted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </Control>
            <Slider
              label={t("Volume")}
              min={0}
              max={1}
              step={0.05}
              value={[muted ? 0 : volume]}
              onValueChange={([v]) => changeVolume(v)}
              className="ml-1 hidden w-24 cursor-pointer sm:flex"
            />
          </>
        )}
        {items.length > 1 && (
          <Control label={t("Next")} onClick={() => goTo(index + 1)} disabled={index === items.length - 1}>
            <StepForward size={18} />
          </Control>
        )}
        <span className="ml-auto flex items-center">
          {!picture && (
            <Popover open={menu} onOpenChange={setMenu}>
              <PopoverTrigger asChild>
                <button aria-label={t("Settings")} title={t("Settings")} className={cn(iconButton, menu && "bg-bar")}>
                  <Settings size={19} />
                </button>
              </PopoverTrigger>
              {settings}
            </Popover>
          )}
          {!full && (
            <Control label={t("Close")} onClick={closePlayer}>
              <X size={20} />
            </Control>
          )}
        </span>
      </div>
    </div>
  );

  return (
    <div
      ref={root}
      role={full ? "dialog" : "region"}
      aria-label={item.title}
      className={cn("text-fg", full ? "absolute inset-0 z-30 flex flex-col bg-surface" : "shrink-0")}
    >
      {full && (
        <header key="header" className="flex shrink-0 items-center gap-2 border-b border-line bg-surface px-2 py-2">
          <Control label={t("Minimize")} onClick={() => setFull(false)}>
            <ChevronDown size={22} />
          </Control>
          <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">{item.title}</h2>
          <Control label={t("Close")} onClick={closePlayer}>
            <X size={20} />
          </Control>
        </header>
      )}
      <div
        key="stage"
        className={cn(
          full
            ? "relative flex min-h-0 flex-1 items-center justify-center"
            : "pointer-events-none absolute h-px w-px overflow-hidden opacity-0",
        )}
      >
        {item.kind === "audio" && poster && (
          <img src={poster} alt="" className="absolute max-h-[60%] max-w-[min(80%,420px)] object-contain" />
        )}
        {picture ? (
          pictureUrl && (
            <img
              src={pictureUrl}
              alt={item.title}
              draggable={false}
              onError={onPictureError}
              className="max-h-full max-w-full object-contain"
            />
          )
        ) : (
          <video
            key={`${index}:${source?.url}`}
            ref={media}
            poster={item.kind === "video" ? poster : undefined}
            autoPlay
            loop={repeat}
            onClick={toggle}
            onLoadedMetadata={onLoaded}
            onEnded={(e) => finished(e.currentTarget)}
            onTimeUpdate={(e) => {
              setTime(e.currentTarget.currentTime);
              if (item.end && e.currentTarget.currentTime >= item.end && !e.currentTarget.paused) finished(e.currentTarget);
              checkBuffer(e.currentTarget);
            }}
            onWaiting={(e) => onWaiting(e.currentTarget)}
            onDurationChange={(e) => setDuration(e.currentTarget.duration || 0)}
            onPlay={() => {
              setPaused(false);
            }}
            onPause={() => {
              setPaused(true);
            }}
            onSeeked={() => {}}
            onError={onPlayError}
            className={cn("h-full w-full bg-black object-contain", item.kind === "audio" && "opacity-0")}
          >
            {source?.url && <source src={source.url} type={sourceType(source.url)} />}
            {source?.subtitles && (
              <track kind="subtitles" src={source.subtitles} srcLang={lang.toLowerCase()} label={t("Subtitles")} />
            )}
          </video>
        )}
      </div>
      <div key="controls">{controls}</div>
    </div>
  );
}
