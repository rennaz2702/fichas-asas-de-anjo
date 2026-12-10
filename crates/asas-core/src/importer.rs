use std::collections::HashMap;
use std::io::{Cursor, Read};

use lopdf::Document;
use quick_xml::events::Event;
use quick_xml::Reader;
use regex::Regex;
use serde::{Deserialize, Serialize};
use zip::ZipArchive;

use crate::rules::Attributes;

const MAX_IMPORT_FILE_BYTES: usize = 15 * 1024 * 1024; // 15 MB
const MAX_DOCX_XML_BYTES: u64 = 10 * 1024 * 1024; // 10 MB anti-zip-bomb limit

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportedCharacterDraft {
    pub name: String,
    pub level: i32,
    pub race_hint: Option<String>,
    pub matrix_hint: Option<String>,
    pub class_hint: Option<String>,
    pub subclass_hint: Option<String>,
    pub attributes: Attributes,
    pub hp_current: Option<i32>,
    pub hp_max: Option<i32>,
    pub mn_current: Option<i32>,
    pub mn_max: Option<i32>,
    pub notes: String,
    pub detected_fields: HashMap<String, String>,
    pub raw_preview: String,
}

pub fn parse_docx_bytes(bytes: &[u8]) -> Result<ImportedCharacterDraft, String> {
    if bytes.len() > MAX_IMPORT_FILE_BYTES {
        return Err("Arquivo DOCX excede o limite de 15 MB.".to_string());
    }
    let reader = Cursor::new(bytes);
    let mut archive = ZipArchive::new(reader).map_err(|e| format!("DOCX inválido: {e}"))?;
    let doc_xml = archive
        .by_name("word/document.xml")
        .map_err(|_| "Arquivo DOCX não contém word/document.xml".to_string())?;

    let mut xml_content = String::new();
    doc_xml
        .take(MAX_DOCX_XML_BYTES)
        .read_to_string(&mut xml_content)
        .map_err(|e| format!("Erro ao ler XML do DOCX: {e}"))?;

    let mut xml_reader = Reader::from_str(&xml_content);
    let mut buf = Vec::new();
    let mut lines: Vec<String> = Vec::new();
    let mut current_line = String::new();
    let mut in_text = false;

    loop {
        match xml_reader.read_event_into(&mut buf) {
            Ok(Event::Start(ref e)) => {
                if e.name().as_ref() == b"w:t" {
                    in_text = true;
                }
            }
            Ok(Event::End(ref e)) => {
                if e.name().as_ref() == b"w:t" {
                    in_text = false;
                } else if e.name().as_ref() == b"w:p" || e.name().as_ref() == b"w:tr" {
                    let trimmed = current_line.trim().to_string();
                    if !trimmed.is_empty() {
                        lines.push(trimmed);
                    }
                    current_line.clear();
                }
            }
            Ok(Event::Text(e)) => {
                if in_text {
                    if let Ok(txt) = e.unescape() {
                        current_line.push_str(&txt);
                        current_line.push(' ');
                    }
                }
            }
            Ok(Event::Eof) => break,
            Err(e) => return Err(format!("Erro ao analisar XML do DOCX: {e}")),
            _ => {}
        }
        buf.clear();
    }

    if !current_line.trim().is_empty() {
        lines.push(current_line.trim().to_string());
    }

    let full_text = lines.join("\n");
    Ok(extract_character_from_text(&full_text, HashMap::new()))
}

pub fn parse_pdf_bytes(bytes: &[u8]) -> Result<ImportedCharacterDraft, String> {
    if bytes.len() > MAX_IMPORT_FILE_BYTES {
        return Err("Arquivo PDF excede o limite de 15 MB.".to_string());
    }
    let doc = Document::load_mem(bytes).map_err(|e| format!("PDF inválido: {e}"))?;
    let mut form_fields: HashMap<String, String> = HashMap::new();

    for obj in doc.objects.values() {
        if let Ok(dict) = obj.as_dict() {
            if let (Ok(t_obj), Ok(v_obj)) = (dict.get(b"T"), dict.get(b"V")) {
                let key = decode_pdf_obj_text(t_obj);
                let val = decode_pdf_obj_text(v_obj);
                if !key.is_empty() && !val.is_empty() {
                    form_fields.insert(key, val);
                }
            }
        }
    }

    let pages: Vec<u32> = doc.get_pages().keys().copied().collect();
    let extracted_text = doc.extract_text(&pages).unwrap_or_default();

    let mut combined = String::new();
    if !form_fields.is_empty() {
        for (k, v) in &form_fields {
            combined.push_str(&format!("{k}: {v}\n"));
        }
    }
    combined.push_str(&extracted_text);

    if combined.trim().is_empty() {
        return Err(
            "Não foi possível extrair texto deste PDF (pode ser um PDF apenas de imagem escaneada)."
                .to_string(),
        );
    }

    Ok(extract_character_from_text(&combined, form_fields))
}

fn decode_pdf_obj_text(obj: &lopdf::Object) -> String {
    match obj {
        lopdf::Object::String(bytes, _) => {
            // Handle UTF-16BE BOM (0xFE 0xFF) commonly used in Portuguese AcroForm PDFs
            if bytes.len() >= 2 && bytes[0] == 0xFE && bytes[1] == 0xFF {
                let (chunks, _) = bytes[2..].as_chunks::<2>();
                let units: Vec<u16> = chunks
                    .iter()
                    .map(|c| u16::from_be_bytes([c[0], c[1]]))
                    .collect();
                return String::from_utf16_lossy(&units)
                    .trim_matches('\0')
                    .trim()
                    .to_string();
            }
            if let Ok(utf8) = std::str::from_utf8(bytes) {
                return utf8.trim_matches('\0').trim().to_string();
            }
            // Fallback to Latin-1 / PDFDocEncoding single-byte mapping
            bytes
                .iter()
                .map(|&b| b as char)
                .collect::<String>()
                .trim_matches('\0')
                .trim()
                .to_string()
        }
        lopdf::Object::Name(bytes) => String::from_utf8_lossy(bytes).trim().to_string(),
        lopdf::Object::Integer(i) => i.to_string(),
        lopdf::Object::Real(f) => f.to_string(),
        _ => String::new(),
    }
}

fn capture_str(text: &str, pattern: &str) -> Option<String> {
    let re = Regex::new(pattern).ok()?;
    let caps = re.captures(text)?;
    let m = caps.get(1)?.as_str().trim();
    if m.is_empty() {
        None
    } else {
        Some(m.to_string())
    }
}

fn capture_i32(text: &str, pattern: &str) -> Option<i32> {
    capture_str(text, pattern)?.parse::<i32>().ok()
}

pub fn extract_character_from_text(
    text: &str,
    detected_fields: HashMap<String, String>,
) -> ImportedCharacterDraft {
    let name = capture_str(text, r"(?im)^\s*(?:nome(?:\s+do\s+personagem)?|personagem)\s*[:\-]\s*([^\r\n]+)")
        .unwrap_or_else(|| "Personagem Importado".to_string());

    let level = capture_i32(text, r"(?im)(?:n[ií]vel|nv\.?|level)\s*[:\-]?\s*(\d{1,3})")
        .unwrap_or(1)
        .clamp(1, 100);

    let race_hint = capture_str(text, r"(?im)^\s*ra[cç]a\s*[:\-]\s*([^\r\n]+)");
    let matrix_hint = capture_str(text, r"(?im)^\s*matriz\s*[:\-]\s*([^\r\n]+)");
    let class_hint = capture_str(text, r"(?im)^\s*classe\s*[:\-]\s*([^\r\n]+)");
    let subclass_hint = capture_str(text, r"(?im)^\s*subclasse\s*[:\-]\s*([^\r\n]+)");

    let attributes = Attributes {
        r#for: capture_i32(text, r"(?im)\b(?:FOR|For[cç]a)\b\s*[:\-]?\s*(\d{1,2})").unwrap_or(0).clamp(0, 16),
        des: capture_i32(text, r"(?im)\b(?:DES|Destreza)\b\s*[:\-]?\s*(\d{1,2})").unwrap_or(0).clamp(0, 16),
        mag: capture_i32(text, r"(?im)\b(?:MAG|Magia)\b\s*[:\-]?\s*(\d{1,2})").unwrap_or(0).clamp(0, 16),
        vit: capture_i32(text, r"(?im)\b(?:VIT|Vitalidade)\b\s*[:\-]?\s*(\d{1,2})").unwrap_or(0).clamp(0, 16),
        int: capture_i32(text, r"(?im)\b(?:INT|Intelig[eê]ncia)\b\s*[:\-]?\s*(\d{1,2})").unwrap_or(0).clamp(0, 16),
        car: capture_i32(text, r"(?im)\b(?:CAR|Carisma)\b\s*[:\-]?\s*(\d{1,2})").unwrap_or(0).clamp(0, 16),
    };

    let (hp_current, hp_max) = if let Ok(re) = Regex::new(r"(?im)\b(?:HP|Vida)\b\s*[:\-]?\s*(\d{1,4})\s*/\s*(\d{1,4})") {
        if let Some(caps) = re.captures(text) {
            (
                caps.get(1).and_then(|m| m.as_str().parse::<i32>().ok()),
                caps.get(2).and_then(|m| m.as_str().parse::<i32>().ok()),
            )
        } else {
            (capture_i32(text, r"(?im)\b(?:HP|Vida)\b\s*[:\-]?\s*(\d{1,4})"), None)
        }
    } else {
        (None, None)
    };

    let (mn_current, mn_max) = if let Ok(re) = Regex::new(r"(?im)\b(?:MN|Mana)\b\s*[:\-]?\s*(\d{1,4})\s*/\s*(\d{1,4})") {
        if let Some(caps) = re.captures(text) {
            (
                caps.get(1).and_then(|m| m.as_str().parse::<i32>().ok()),
                caps.get(2).and_then(|m| m.as_str().parse::<i32>().ok()),
            )
        } else {
            (capture_i32(text, r"(?im)\b(?:MN|Mana)\b\s*[:\-]?\s*(\d{1,4})"), None)
        }
    } else {
        (None, None)
    };

    let preview: String = text.chars().take(1200).collect();

    ImportedCharacterDraft {
        name,
        level,
        race_hint,
        matrix_hint,
        class_hint,
        subclass_hint,
        attributes,
        hp_current,
        hp_max,
        mn_current,
        mn_max,
        notes: format!("Importado automaticamente de arquivo.\n\n{preview}"),
        detected_fields,
        raw_preview: preview,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;
    use zip::write::SimpleFileOptions;

    #[test]
    fn extracts_character_fields_from_text() {
        let sample = "\
Nome: Kaelen Aurivell
Nível: 10
Raça: Elfo
Matriz: Aventureiro
Classe: Mago
Subclasse: Destrutivo
FOR: 2  DES: 4  MAG: 6  VIT: 3  INT: 7  CAR: 1
HP: 30/33
MN: 38/42
";
        let draft = extract_character_from_text(sample, HashMap::new());
        assert_eq!(draft.name, "Kaelen Aurivell");
        assert_eq!(draft.level, 10);
        assert_eq!(draft.race_hint.as_deref(), Some("Elfo"));
        assert_eq!(draft.attributes.int, 7);
        assert_eq!(draft.hp_current, Some(30));
        assert_eq!(draft.hp_max, Some(33));
        assert_eq!(draft.mn_max, Some(42));
    }

    #[test]
    fn parses_valid_docx_archive() {
        let mut buf = Cursor::new(Vec::new());
        {
            let mut zip = zip::ZipWriter::new(&mut buf);
            let options = SimpleFileOptions::default();
            zip.start_file("word/document.xml", options).unwrap();
            let xml = r#"<?xml version="1.0" encoding="UTF-8"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:t>Nome: Lyra Clarion</w:t></w:r></w:p>
    <w:p><w:r><w:t>Raça: Clarion</w:t></w:r></w:p>
    <w:p><w:r><w:t>INT: 5 MAG: 4</w:t></w:r></w:p>
  </w:body>
</w:document>"#;
            zip.write_all(xml.as_bytes()).unwrap();
            zip.finish().unwrap();
        }
        let draft = parse_docx_bytes(buf.get_ref()).unwrap();
        assert_eq!(draft.name, "Lyra Clarion");
        assert_eq!(draft.race_hint.as_deref(), Some("Clarion"));
        assert_eq!(draft.attributes.int, 5);
        assert_eq!(draft.attributes.mag, 4);
    }

    #[test]
    fn decodes_utf16be_acroform_strings() {
        // "Raça" in UTF-16BE with BOM
        let mut bytes = vec![0xFE, 0xFF];
        for unit in "Raça".encode_utf16() {
            bytes.extend_from_slice(&unit.to_be_bytes());
        }
        let obj = lopdf::Object::String(bytes, lopdf::StringFormat::Literal);
        assert_eq!(decode_pdf_obj_text(&obj), "Raça");
    }
}
