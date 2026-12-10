use asas_core::{
    parse_docx_bytes, parse_pdf_bytes, ArchetypeKind, Attributes, ComputedDefenses,
    ImportedCharacterDraft,
};
use tracing_subscriber::EnvFilter;

#[tauri::command]
fn parse_character_file(file_name: String, bytes: Vec<u8>) -> Result<ImportedCharacterDraft, String> {
    let lower = file_name.to_lowercase();
    tracing::info!(file = %file_name, size = bytes.len(), "Parsing imported character sheet");
    if lower.ends_with(".pdf") {
        parse_pdf_bytes(&bytes)
    } else if lower.ends_with(".docx") {
        parse_docx_bytes(&bytes)
    } else {
        Err("Formato não suportado. Envie um arquivo .pdf ou .docx.".to_string())
    }
}

#[tauri::command]
fn compute_defenses_rust(attrs: Attributes, race_id: String) -> ComputedDefenses {
    asas_core::compute_defenses(attrs, &race_id)
}

#[tauri::command]
fn compute_hp_mn_rust(archetype: ArchetypeKind, level: i32, attrs: Attributes) -> (i32, i32) {
    asas_core::compute_auto_max_hp_mn(archetype, level, attrs)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let _guard = option_env!("VITE_SENTRY_DSN")
        .filter(|s| !s.trim().is_empty())
        .map(|dsn| {
            sentry::init((
                dsn,
                sentry::ClientOptions {
                    release: sentry::release_name!(),
                    ..Default::default()
                },
            ))
        });

    let _ = tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::from_default_env())
        .try_init();

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            parse_character_file,
            compute_defenses_rust,
            compute_hp_mn_rust
        ])
        .run(tauri::generate_context!())
        .expect("erro ao executar Fichas Asas de Anjo");
}
