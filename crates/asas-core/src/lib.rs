pub mod importer;
pub mod rules;

pub use importer::{parse_docx_bytes, parse_pdf_bytes, ImportedCharacterDraft};
pub use rules::{
    compute_auto_max_hp_mn, compute_defenses, compute_movement, get_attribute_bonus_die,
    ArchetypeKind, Attributes, ComputedDefenses, ComputedMovement,
};

#[cfg(feature = "wasm")]
use wasm_bindgen::prelude::*;

#[cfg(feature = "wasm")]
#[wasm_bindgen]
pub fn wasm_parse_pdf_to_json(bytes: &[u8]) -> Result<String, JsValue> {
    let draft = parse_pdf_bytes(bytes).map_err(|e| JsValue::from_str(&e))?;
    serde_json::to_string(&draft).map_err(|e| JsValue::from_str(&e.to_string()))
}

#[cfg(feature = "wasm")]
#[wasm_bindgen]
pub fn wasm_parse_docx_to_json(bytes: &[u8]) -> Result<String, JsValue> {
    let draft = parse_docx_bytes(bytes).map_err(|e| JsValue::from_str(&e))?;
    serde_json::to_string(&draft).map_err(|e| JsValue::from_str(&e.to_string()))
}
