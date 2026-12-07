import { listen } from "@tauri-apps/api/event";
import { invoke } from "@tauri-apps/api/core";
import { load, type Store } from "@tauri-apps/plugin-store";
import type { Layout, NoteOpen, Theme } from "@/lib/types";

export type UiLangSetting = "system" | string;

export function loadUiLang(): UiLangSetting {
  return (localStorage.getItem("uiLang") as UiLangSetting) ?? "system";
}
export function saveUiLang(v: UiLangSetting) {
  localStorage.setItem("uiLang", v);
}

export function loadTheme(): Theme {
  return (localStorage.getItem("theme") as Theme) ?? "system";
}
export function saveTheme(v: Theme) {
  localStorage.setItem("theme", v);
}

export function loadLayout(): Layout {
  return (localStorage.getItem("layout") as Layout) ?? "centered";
}
export function saveLayout(v: Layout) {
  localStorage.setItem("layout", v);
}

export function loadNoteOpen(): NoteOpen {
  return (localStorage.getItem("noteOpen") as NoteOpen) ?? "page";
}
export function saveNoteOpen(v: NoteOpen) {
  localStorage.setItem("noteOpen", v);
}

export function loadMediaQuality(): number {
  const v = localStorage.getItem("mediaQuality");
  return v ? Number(v) : 720;
}
export function saveMediaQuality(v: number) {
  localStorage.setItem("mediaQuality", String(v));
}

export function loadAutoQuality(): boolean {
  return localStorage.getItem("autoQuality") !== "false";
}
export function saveAutoQuality() {
  localStorage.setItem("autoQuality", "true");
}

export type SecondDisplay = { enabled: boolean };
export function loadSecondDisplay(): SecondDisplay {
  return { enabled: false };
}
export function saveSecondDisplay(_v: SecondDisplay) {}
