import { StrictMode, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { AppProvider, useApp } from "./app";
import { GoTo } from "./components/go-to";
import { ImageViewer } from "./components/image-viewer";
import { PlayerHost } from "./components/player-host";
import { isNoteWindow } from "./lib/note-window";
import { lazy, Suspense } from "react";
import { NoteWindowView } from "./views/note-window";
import { NoteScreen } from "./components/notes";
// Reader stays eager: opening a link must not wait for a chunk.
import { ReaderView } from "./views/reader";
// Secondary views are lazy-loaded to keep the initial bundle small.
const ChaptersView = lazy(() => import("./views/chapters").then((m) => ({ default: m.ChaptersView })));
const HomeView = lazy(() => import("./views/home").then((m) => ({ default: m.HomeView })));
const BibleView = lazy(() => import("./views/bible").then((m) => ({ default: m.BibleView })));
const LibraryViewLazy = lazy(() => import("./views/library").then((m) => ({ default: m.LibraryView })));
const CategoryViewLazy = lazy(() => import("./views/library").then((m) => ({ default: m.CategoryView })));
const MediaCategoryView = lazy(() => import("./views/media").then((m) => ({ default: m.MediaCategoryView })));
const MeetingsView = lazy(() => import("./views/meetings").then((m) => ({ default: m.MeetingsView })));
const OnlineView = lazy(() => import("./views/online").then((m) => ({ default: m.OnlineView })));
const PersonalView = lazy(() => import("./views/personal").then((m) => ({ default: m.PersonalView })));
const PlaylistView = lazy(() => import("./views/playlist").then((m) => ({ default: m.PlaylistView })));
const PublicationView = lazy(() => import("./views/publication").then((m) => ({ default: m.PublicationView })));
const SettingsView = lazy(() => import("./views/settings").then((m) => ({ default: m.SettingsView })));
const SearchView = lazy(() => import("./views/search").then((m) => ({ default: m.SearchView })));

// Re-export under the names used below.
const LibraryView = LibraryViewLazy;
const CategoryView = CategoryViewLazy;
import { t } from "./lib/i18n";
import { cn } from "./lib/utils";
import { BookOpen, Gem, Home, LibraryBig, Users } from "lucide-react";
import { installFocusModality } from "./lib/focus";
import { watchDesignClasses } from "./lib/design-classes";
import { restoreScroll, scroller } from "./lib/scroll";
import "./styles.css";

function CurrentView() {
  const { view } = useApp();
  // Coming back to a section, a view continues where it was left. The reader does that itself once its text is there.
  useLayoutEffect(() => {
    const el = scroller();
    if (view.scroll && view.name !== "reader" && el) restoreScroll(el, view.scroll);
  }, [view]);
  const node = (() => {
    switch (view.name) {
    case "home":
      return <HomeView />;
    case "bible":
      return <BibleView />;
    case "publication":
      return <PublicationView key={view.dir} dir={view.dir} tab={view.tab} />;
    case "chapters":
      return <ChaptersView dir={view.dir} book={view.book} />;
    case "reader":
      return <ReaderView target={view.target} note={view.note} noteGuid={view.noteGuid} bookmark={view.bookmark} scroll={view.scroll} fromSearch={view.fromSearch} />;
    case "online":
      return <OnlineView />;
    case "search":
      return <SearchView />;
    case "settings":
      return <SettingsView />;
    case "library":
      return <LibraryView tab={view.tab} />;
    case "category":
      return <CategoryView key={view.id} id={view.id} title={view.title} />;
    case "media":
      return <MediaCategoryView key={view.key} catKey={view.key} title={view.title} />;
    case "meetings":
      return <MeetingsView week={view.week} />;
    case "personal":
      return <PersonalView />;
    case "playlist":
      return <PlaylistView key={view.id} />;
    }
  })();
  return <Suspense fallback={null}>{node}</Suspense>;
}

function MobileNav() {
  const { view, switchTo } = useApp();
  const go = (section: "home" | "bible" | "library" | "meetings" | "personal", v: Parameters<typeof switchTo>[1]) =>
    switchTo(section, v);
  const items = [
    { label: "Home", icon: Home, active: view.name === "home", to: () => go("home", { name: "home" }) },
    {
      label: "Bible",
      icon: BookOpen,
      active: view.name === "bible" || view.name === "publication" || view.name === "chapters" || view.name === "reader",
      to: () => go("bible", { name: "bible" }),
    },
    {
      label: "Library",
      icon: LibraryBig,
      active: view.name === "library" || view.name === "category" || view.name === "media" || view.name === "search" || view.name === "online",
      to: () => go("library", { name: "library" }),
    },
    { label: "Meetings", icon: Users, active: view.name === "meetings", to: () => go("meetings", { name: "meetings" }) },
    {
      label: "Personal",
      icon: Gem,
      active: view.name === "personal" || view.name === "playlist",
      to: () => go("personal", { name: "personal" }),
    },
  ];
  return (
    <nav
      aria-label={t("Main navigation")}
      className="flex shrink-0 items-stretch border-t border-line bg-surface"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {items.map(({ label, icon: Icon, active, to }) => (
        <button
          key={label}
          title={t(label)}
          aria-label={t(label)}
          aria-current={active ? "page" : undefined}
          onClick={to}
          className={cn(
            "relative flex min-h-[var(--nav-h)] flex-1 flex-col items-center justify-center gap-1 pt-1.5 text-xs active:bg-bar",
            active ? "font-semibold text-fg" : "text-muted",
          )}
        >
          {active && <span className="absolute top-0 h-0.5 w-9 rounded-full bg-accent" />}
          <Icon size={25} strokeWidth={1.6} />
          <span>{t(label)}</span>
        </button>
      ))}
    </nav>
  );
}

function Shell() {
  return (
    <div className="flex h-full flex-col">
      <a
        href="#content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("content")?.focus();
        }}
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:border focus:border-line focus:bg-surface focus:px-3 focus:py-1.5 focus:text-sm"
      >
        {t("Skip to content")}
      </a>
      <div className="flex min-h-0 flex-1 flex-col">
        <main id="content" tabIndex={-1} className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-bg outline-none">
          <CurrentView />
          <PlayerHost />
          <ImageViewer />
          <GoTo />
        </main>
      </div>
      <MobileNav />
      <NoteScreen />
    </div>
  );
}

installFocusModality();
watchDesignClasses();

// The note window is the same page in another window; it shows only what the app sends.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {isNoteWindow() ? (
      <NoteWindowView />
    ) : (
      <AppProvider>
        <Shell />
      </AppProvider>
    )}
  </StrictMode>,
);
