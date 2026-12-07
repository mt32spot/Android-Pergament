import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { invoke } from "@tauri-apps/api/core";
import { MobileNav } from "@/components/mobile-nav";
import { api, type CatalogEntry } from "@/lib/api";
import { loadLang, saveLang, loadUiLang, saveUiLang, loadTheme, saveTheme, loadLayout, saveLayout, loadNoteOpen, saveNoteOpen, loadMergeBackups, saveMergeBackups, loadUpdateCheck, saveUpdateCheck, LOOK_KEYS } from "@/lib/settings";
import { t, setUiLang as setI18nUiLang, uiLanguages, type UiLangSetting } from "@/lib/i18n";
import { readSettings, writeSettings } from "@/lib/settings-store";
import { useImageUrl } from "@/lib/media";
import { PlayerHost } from "@/components/player-host";
import { ImageViewer } from "@/components/image-viewer";
import { Toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { HomeView } from "@/views/home";
import { ReaderView } from "@/views/reader";
import { LibraryView } from "@/views/library";
import { SearchView } from "@/views/search";
import { MeetingsView } from "@/views/meetings";
import { PersonalStudyView } from "@/views/personal-study";
import { SettingsView } from "@/views/settings";
import { BibleView } from "@/views/bible";
import type { Theme, Layout, NoteOpen } from "@/lib/settings";
import type { Target } from "@/lib/api";

export type View =
  | "home"
  | "bible"
  | "library"
  | "search"
  | "meetings"
  | "personal-study"
  | "settings";

interface PlayerState {
  id: string;
  items: { kind: "audio" | "video" | "image"; title: string; sources: { url: string; label: string; size?: number; subtitles?: string }[]; poster?: string | null; start?: number; end?: number }[];
  index: number;
}

interface ViewerState {
  src: string;
  caption: string;
}

interface AppContextValue {
  view: View;
  setView: (v: View) => void;
  lang: string;
  setLang: (c: string) => void;
  uiLang: UiLangSetting;
  setUiLang: (l: UiLangSetting) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  layout: Layout;
  setLayout: (l: Layout) => void;
  noteOpen: NoteOpen;
  setNoteOpen: (n: NoteOpen) => void;
  mergeBackups: boolean;
  setMergeBackups: (b: boolean) => void;
  updates: { enabled: boolean; setEnabled: (b: boolean) => void };
  toast: (msg: string) => void;
  toastMsg: string | null;
  player: PlayerState | null;
  setPlayer: (p: PlayerState | null) => void;
  closePlayer: () => void;
  viewer: ViewerState | null;
  showImage: (src: string, caption: string) => void;
  closeImage: () => void;
  downloads: Record<string, number>;
  setDownload: (key: string, pct: number) => void;
  removeDownload: (key: string) => void;
  createBackup: () => Promise<void>;
  restoreBackup: () => Promise<void>;
  mergeBackupsFn: () => Promise<void>;
  openReader: (pubId: string, lang: string, location: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [view, setView] = useState<View>("home");
  const [lang, setLangState] = useState<string>(loadLang());
  const [uiLang, setUiLangState] = useState<UiLangSetting>(loadUiLang());
  const [theme, setThemeState] = useState<Theme>(loadTheme());
  const [layout, setLayoutState] = useState<Layout>(loadLayout());
  const [noteOpen, setNoteOpenState] = useState<NoteOpen>(loadNoteOpen());
  const [mergeBackups, setMergeBackupsState] = useState<boolean>(loadMergeBackups());
  const [updateCheck, setUpdateCheck] = useState<boolean>(loadUpdateCheck());
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [player, setPlayer] = useState<PlayerState | null>(null);
  const [viewer, setViewer] = useState<ViewerState | null>(null);
  const [downloads, setDownloads] = useState<Record<string, number>>({});
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 3000);
  }, []);

  const setLang = useCallback((c: string) => {
    setLangState(c);
    saveLang(c);
  }, []);

  const setUiLang = useCallback((l: UiLangSetting) => {
    setUiLangState(l);
    saveUiLang(l);
    setI18nUiLang(l);
  }, []);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    saveTheme(t);
  }, []);

  const setLayout = useCallback((l: Layout) => {
    setLayoutState(l);
    saveLayout(l);
  }, []);

  const setNoteOpen = useCallback((n: NoteOpen) => {
    setNoteOpenState(n);
    saveNoteOpen(n);
  }, []);

  const setMergeBackups = useCallback((b: boolean) => {
    setMergeBackupsState(b);
    saveMergeBackups(b);
  }, []);

  const updates = useMemo(
    () => ({
      enabled: updateCheck,
      setEnabled: (b: boolean) => {
        setUpdateCheck(b);
        saveUpdateCheck(b);
      },
    }),
    [updateCheck],
  );

  const closePlayer = useCallback(() => setPlayer(null), []);
  const showImage = useCallback((src: string, caption: string) => setViewer({ src, caption }), []);
  const closeImage = useCallback(() => setViewer(null), []);

  const setDownload = useCallback((key: string, pct: number) => {
    setDownloads((d) => ({ ...d, [key]: pct }));
  }, []);
  const removeDownload = useCallback((key: string) => {
    setDownloads((d) => {
      const { [key]: _, ...rest } = d;
      return rest;
    });
  }, []);

  const createBackup = useCallback(async () => {
    try {
      const path = await invoke<string>("create_backup");
      toast(t("Backup created: {path}", { path }));
    } catch (e) {
      toast(t("Could not create backup: {error}", { error: String(e) }));
    }
  }, [toast]);

  const restoreBackup = useCallback(async () => {
    const picked = await openDialog({ filters: [{ name: "Backup", extensions: ["jwlibrary"] }] });
    if (!picked || Array.isArray(picked)) return;
    try {
      await api.restoreBackup(picked);
      toast(t("Backup restored"));
    } catch (e) {
      toast(t("Could not restore backup: {error}", { error: String(e) }));
    }
  }, [toast]);

  const mergeBackupsFn = useCallback(async () => {
    const picked = await openDialog({ filters: [{ name: "Backup", extensions: ["jwlibrary"] }] });
    if (!picked || Array.isArray(picked)) return;
    try {
      await api.mergeBackup(picked);
      toast(t("Backup merged"));
    } catch (e) {
      toast(t("Could not merge backup: {error}", { error: String(e) }));
    }
  }, [toast]);

  const openReader = useCallback((pubId: string, lang: string, location: string) => {
    api.openReader(pubId, lang, location).catch(() => undefined);
  }, []);

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark =
        theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      root.classList.toggle("dark", dark);
    };
    apply();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  // Cross-window settings sync
  useEffect(() => {
    const unlisten = listen("settings-changed", (e) => {
      const keys = e.payload as string[];
      if (keys.includes("theme")) setThemeState(loadTheme());
      if (keys.includes("uiLang")) {
        setUiLangState(loadUiLang());
        setI18nUiLang(loadUiLang());
      }
      if (keys.includes("layout")) setLayoutState(loadLayout());
    });
    return () => {
      unlisten.then((f) => f());
    };
  }, []);

  // Sync LOOK_KEYS across windows
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key && LOOK_KEYS.includes(e.key)) {
        if (e.key === "theme") setThemeState(loadTheme());
        if (e.key === "uiLang") {
          setUiLangState(loadUiLang());
          setI18nUiLang(loadUiLang());
        }
        if (e.key === "layout") setLayoutState(loadLayout());
      }
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      view,
      setView,
      lang,
      setLang,
      uiLang,
      setUiLang,
      theme,
      setTheme,
      layout,
      setLayout,
      noteOpen,
      setNoteOpen,
      mergeBackups,
      setMergeBackups,
      updates,
      toast,
      toastMsg,
      player,
      setPlayer,
      closePlayer,
      viewer,
      showImage,
      closeImage,
      downloads,
      setDownload,
      removeDownload,
      createBackup,
      restoreBackup,
      mergeBackupsFn,
      openReader,
    }),
    [view, lang, uiLang, theme, layout, noteOpen, mergeBackups, updates, toast, toastMsg, player, viewer, downloads],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

function DesktopNav({ view, setView }: { view: View; setView: (v: View) => void }) {
  const items: { key: View; label: string }[] = [
    { key: "home", label: t("Home") },
    { key: "bible", label: t("Bible") },
    { key: "library", label: t("Library") },
    { key: "search", label: t("Search") },
    { key: "meetings", label: t("Meetings") },
    { key: "personal-study", label: t("Personal Study") },
    { key: "settings", label: t("Settings") },
  ];
  return (
    <nav className="hidden md:flex flex-col gap-1 p-2 border-r border-line bg-surface w-48 shrink-0">
      {items.map((it) => (
        <button
          key={it.key}
          onClick={() => setView(it.key)}
          className={cn(
            "text-left px-3 py-2 rounded-md text-sm",
            view === it.key ? "bg-bar font-medium" : "hover:bg-bar/50",
          )}
        >
          {it.label}
        </button>
      ))}
    </nav>
  );
}

export function App() {
  const { view, setView, player, viewer, toastMsg } = useApp();
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-surface text-fg">
      <DesktopNav view={view} setView={setView} />
      <main className="flex-1 min-w-0 overflow-auto">
        {view === "home" && <HomeView />}
        {view === "bible" && <BibleView />}
        {view === "library" && <LibraryView />}
        {view === "search" && <SearchView />}
        {view === "meetings" && <MeetingsView />}
        {view === "personal-study" && <PersonalStudyView />}
        {view === "settings" && <SettingsView />}
      </main>
      <PlayerHost />
      <ImageViewer />
      <Toast msg={toastMsg} />
      <MobileNav />
    </div>
  );
}
