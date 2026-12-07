use std::path::{Path, PathBuf};
use std::sync::Mutex;

use tauri::{AppHandle, Emitter, Manager};

mod app_update;
mod backup;
mod catalog;
mod catalog_index;
mod db;
mod download;
mod import;
mod media;
mod navigate;
mod reader;
mod search;
mod sync;
mod userdata;
mod yeartext;

#[cfg(desktop)]
mod display;

use pergament_app::api;

#[cfg(mobile)]
#[tauri::mobile_entry_point]
pub fn mobile_main() {
    run();
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_sql::Builder::default().build())
        .setup(|app| {
            let handle = app.handle().clone();
            // Data directory
            let data_dir = app_data_dir(&handle);
            std::fs::create_dir_all(&data_dir).ok();
            // Store in state
            app.manage(Mutex::new(data_dir.clone()));
            // Init db
            let db_path = data_dir.join("userData.db");
            db::init(&db_path).ok();
            // Open window on desktop
            #[cfg(desktop)]
            {
                let _ = app.get_webview_window("main");
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // catalog
            catalog::list_publications,
            catalog::publication,
            catalog::catalog_search,
            catalog::catalog_languages,
            catalog::categories,
            catalog::category,
            catalog::teaching_toolbox,
            catalog::whats_new,
            catalog::home_lists,
            // reader
            reader::render_page,
            reader::link_action,
            // navigate
            navigate::open_location,
            // userdata
            userdata::favorites,
            userdata::set_favorite,
            userdata::favorite_entry,
            userdata::page_user_data,
            userdata::save_answer,
            userdata::add_mark,
            userdata::set_mark_color,
            userdata::delete_mark,
            userdata::save_note,
            userdata::delete_note,
            userdata::all_notes,
            userdata::tags,
            userdata::bookmarks,
            userdata::publication_bookmarks,
            userdata::save_bookmark,
            userdata::delete_bookmark,
            userdata::user_data_summary,
            userdata::export_backup,
            userdata::restore_backup,
            userdata::merge_backup,
            userdata::note_markdown,
            userdata::export_notes,
            // media
            media::media_links,
            media::media_category,
            media::download_media,
            media::media_downloads,
            media::remove_media,
            media::media,
            // download/import
            download::download_publication,
            import::import_files,
            import::running_jobs,
            // yeartext
            yeartext::year_text,
            // search
            search::search_publications,
            search::search_status,
            search::rebuild_search,
            // sync/backup
            sync::auto_settings,
            sync::set_rolling,
            sync::set_sync_folder,
            sync::sync_now,
            sync::sync_status,
            sync::resolve_peer,
            sync::open_backups_folder,
            // app update
            app_update::check_app_update,
            app_update::install_app_update,
            app_update::restart_app,
            // misc
            open_external,
            open_note_window,
            open_reader,
            remove_publication,
            languages,
            check_updates,
            dated_page,
            missing_entry,
            referenced_publications,
            chapter_study,
            book_overview,
            catalog_cached,
            load_catalog,
            meetings,
            reading_plan_catalog,
            reading_plans,
            start_reading_plan,
            set_reading_day,
            delete_reading_plan,
            playlists,
            playlist,
            create_playlist,
            rename_playlist,
            delete_playlist,
            remove_playlist_item,
            move_playlist_item,
            add_library_playlist_item,
            add_file_playlist_items,
            set_playlist_item_duration,
            set_playlist_item_thumbnail,
            import_playlist,
            export_playlist,
            book_abbreviations,
            last_verse,
            research_verses,
            research_guide,
            cache_usage,
            clear_cache,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

fn app_data_dir(handle: &AppHandle) -> PathBuf {
    #[cfg(target_os = "android")]
    {
        // Android data dir
        let _ = handle;
        PathBuf::from("/data/user/0/io.github.v3rm1n.pergament")
    }
    #[cfg(not(target_os = "android"))]
    {
        handle.path().app_data_dir().unwrap_or_else(|_| PathBuf::from("."))
    }
}

#[tauri::command]
fn open_external(url: String) -> Result<(), String> {
    #[cfg(desktop)]
    {
        tauri_plugin_opener::open_path(url, None::<&str>).map_err(|e| e.to_string())
    }
    #[cfg(mobile)]
    {
        // On mobile, open in browser via shell
        let _ = url;
        Ok(())
    }
}

#[tauri::command]
fn open_note_window(width: Option<f64>, height: Option<f64>) -> Result<(), String> {
    #[cfg(desktop)]
    {
        let _ = (width, height);
        Ok(())
    }
    #[cfg(mobile)]
    {
        let _ = (width, height);
        Ok(())
    }
}

#[tauri::command]
fn open_reader(pub_id: String, lang: String, location: String) -> Result<(), String> {
    let _ = (pub_id, lang, location);
    Ok(())
}

#[tauri::command]
fn remove_publication(dir: String) -> Result<(), String> {
    let _ = dir;
    Ok(())
}

#[tauri::command]
fn languages() -> Vec<String> {
    vec![]
}

#[tauri::command]
fn check_updates() -> Vec<String> {
    vec![]
}

#[tauri::command]
fn dated_page(lang: String, kind: String, date: String) -> Result<(), String> {
    let _ = (lang, kind, date);
    Ok(())
}

#[tauri::command]
fn missing_entry(lang: String, href: String) -> Result<(), String> {
    let _ = (lang, href);
    Ok(())
}

#[tauri::command]
fn referenced_publications(dir: String, lang: String) -> Result<(), String> {
    let _ = (dir, lang);
    Ok(())
}

#[tauri::command]
fn chapter_study(dir: String, book: i32, chapter: i32) -> Result<(), String> {
    let _ = (dir, book, chapter);
    Ok(())
}

#[tauri::command]
fn book_overview(dir: String, book: i32) -> Result<(), String> {
    let _ = (dir, book);
    Ok(())
}

#[tauri::command]
fn catalog_cached() -> bool {
    false
}

#[tauri::command]
fn load_catalog() {}

#[tauri::command]
fn meetings(lang: String, date: String) -> Result<(), String> {
    let _ = (lang, date);
    Ok(())
}

#[tauri::command]
fn reading_plan_catalog() -> Vec<String> {
    vec![]
}

#[tauri::command]
fn reading_plans() -> Vec<String> {
    vec![]
}

#[tauri::command]
fn start_reading_plan(plan_key: String, start_date: String, read_before: Option<i32>) -> Result<String, String> {
    let _ = (plan_key, start_date, read_before);
    Ok(String::new())
}

#[tauri::command]
fn set_reading_day(guid: String, day: i32, done: bool) -> Result<(), String> {
    let _ = (guid, day, done);
    Ok(())
}

#[tauri::command]
fn delete_reading_plan(guid: String) -> Result<(), String> {
    let _ = guid;
    Ok(())
}

#[tauri::command]
fn playlists() -> Vec<String> {
    vec![]
}

#[tauri::command]
fn playlist(id: i32) -> Result<(), String> {
    let _ = id;
    Ok(())
}

#[tauri::command]
fn create_playlist(name: String) -> Result<i32, String> {
    let _ = name;
    Ok(0)
}

#[tauri::command]
fn rename_playlist(id: i32, name: String) -> Result<(), String> {
    let _ = (id, name);
    Ok(())
}

#[tauri::command]
fn delete_playlist(id: i32) -> Result<(), String> {
    let _ = id;
    Ok(())
}

#[tauri::command]
fn remove_playlist_item(item: i32) -> Result<(), String> {
    let _ = item;
    Ok(())
}

#[tauri::command]
fn move_playlist_item(playlist: i32, item: i32, position: i32) -> Result<(), String> {
    let _ = (playlist, item, position);
    Ok(())
}

#[tauri::command]
fn add_library_playlist_item(playlist: i32, media: String, label: String, duration: Option<f64>) -> Result<i32, String> {
    let _ = (playlist, media, label, duration);
    Ok(0)
}

#[tauri::command]
fn add_file_playlist_items(playlist: i32, paths: Vec<String>) -> Result<(), String> {
    let _ = (playlist, paths);
    Ok(())
}

#[tauri::command]
fn set_playlist_item_duration(item: i32, seconds: f64) -> Result<(), String> {
    let _ = (item, seconds);
    Ok(())
}

#[tauri::command]
fn set_playlist_item_thumbnail(item: i32, jpeg: Vec<u8>) -> Result<(), String> {
    let _ = (item, jpeg);
    Ok(())
}

#[tauri::command]
fn import_playlist(path: String) -> Result<i32, String> {
    let _ = path;
    Ok(0)
}

#[tauri::command]
fn export_playlist(id: i32, path: String) -> Result<(), String> {
    let _ = (id, path);
    Ok(())
}

#[tauri::command]
fn book_abbreviations(dir: String) -> Result<(), String> {
    let _ = dir;
    Ok(())
}

#[tauri::command]
fn last_verse(dir: String, book: i32, chapter: i32) -> Result<i32, String> {
    let _ = (dir, book, chapter);
    Ok(0)
}

#[tauri::command]
fn research_verses(dir: String, book: i32, chapter: i32) -> Result<Vec<i32>, String> {
    let _ = (dir, book, chapter);
    Ok(vec![])
}

#[tauri::command]
fn research_guide(dir: String, book: i32, chapter: i32, verse: i32) -> Result<(), String> {
    let _ = (dir, book, chapter, verse);
    Ok(())
}

#[tauri::command]
fn cache_usage() -> Result<(), String> {
    Ok(())
}

#[tauri::command]
fn clear_cache() -> Result<(), String> {
    Ok(())
}
