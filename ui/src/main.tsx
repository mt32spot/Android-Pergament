import { StrictMode, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { AppProvider, Rail, TitleStrip, useApp } from "./app";
import { GoTo } from "./components/go-to";
import { CommandPalette } from "./components/command-palette";
import { ImageViewer } from "./components/image-viewer";
import { PlayerHost } from "./components/player-host";
import { isNoteWindow } from "./lib/note-window";
import { NoteWindowView } from "./views/note-window";
import { ChaptersView } from "./views/chapters";
import { HomeView } from "./views/home";
import { BibleView } from "./views/bible";
import { CategoryView, LibraryView } from "./views/library";
import { MediaCategoryView } from "./views/media";
import { MeetingsView } from "./views/meetings";
import { OnlineView } from "./views/online";
import { PersonalView } from "./views/personal";
import { PlaylistView } from "./views/playlist";
import { PublicationView } from "./views/publication";
import { ReaderView } from "./views/reader";
import { SettingsView } from "./views/settings";
import { SearchView } from "./views/search";
import { t } from "./lib/i18n";
import { cn } from "./lib/utils";
import { BookOpen, Gem, Home, LibraryBig, Settings, Users } from "lucide-react";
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
}

function MobileNav() {
  const { view, switchTo } = useApp();
  const go = (section: any, v: any) => switchTo(section, v);
  const items = [
    { label: "Home", icon: Home, active: view.name === "home", to: () => go("home", { name: "home" }) },
    { label: "Bible", icon: BookOpen, active: view.name === "bible" || view.name === "publication" || view.name === "chapters" || view.name === "reader", to: () => go("bible", { name: "bible" }) },
    { label: "Library", icon: LibraryBig, active: view.name === "library" || view.name === "category" || view.name === "media", to: () => go("library", { name: "library" }) },
    { label: "Meetings", icon: Users, active: view.name === "meetings", to: () => go("meetings", { name: "meetings" }) },
    { label: "Personal", icon: Gem, active: view.name === "personal", to: () => go("personal", { name: "personal" }) },
    { label: "Settings", icon: Settings, active: view.name === "settings", to: () => go("settings", { name: "settings" }) },
  ];
  return (
    <nav
      aria-label={t("Main navigation")}
      className="flex shrink-0 items-center justify-start gap-1 overflow-x-auto border-t border-line bg-surface px-1 py-2 md:hidden"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      {items.map(({ label, icon: Icon, active, to }) => (
        <button
          key={label}
          title={t(label)}
          aria-label={t(label)}
          aria-current={active ? "page" : undefined}
          onClick={to}
          className={cn("flex min-h-[44px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-md px-2 py-1 text-[9px]", active ? "text-fg" : "text-muted")}
        >
          <Icon size={20} strokeWidth={1.6} />
          <span>{t(label)}</span>
        </button>
      ))}
    </nav>
  );
}

function Shell() {
  const { back } = useApp();
  return (
    <div
      className="flex h-full flex-col"
      onMouseUp={(e) => {
        // Mouse "back" button.
        if (e.button === 3) back();
      }}
    >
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
      <TitleStrip />
      <div className="flex min-h-0 flex-1">
        <div className="hidden md:flex"><Rail /></div>
        <main id="content" tabIndex={-1} className="relative flex min-w-0 flex-1 flex-col bg-bg outline-none">
          <div className="flex min-h-0 flex-1 flex-col">
            <CurrentView />
          </div>
          <PlayerHost />
          <ImageViewer />
          <GoTo />
          <CommandPalette />
        </main>
      </div>
      <MobileNav />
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
