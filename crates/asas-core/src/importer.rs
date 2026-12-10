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

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportedCurrencies {
    pub fb: i32,
    pub tp: i32,
    #[serde(rename = "do")]
    pub do_gold: i32,
    pub lc: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportedWeapon {
    pub name: String,
    pub attack_test: String,
    pub damage: String,
    pub crit: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportedSpell {
    pub name: String,
    pub gd: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportedAbility {
    pub name: String,
    pub description: String,
    pub cost_mn: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportedItem {
    pub name: String,
    pub description: String,
    pub slots: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportedCharacterDraft {
    pub name: String,
    pub player_name: Option<String>,
    pub level: i32,
    pub age: Option<String>,
    pub height: Option<String>,
    pub race_hint: Option<String>,
    pub matrix_hint: Option<String>,
    pub class_hint: Option<String>,
    pub subclass_hint: Option<String>,
    pub element: Option<String>,
    pub protection_rank: Option<String>,
    pub condition: Option<String>,
    pub attributes: Attributes,
    pub hp_current: Option<i32>,
    pub hp_max: Option<i32>,
    pub mn_current: Option<i32>,
    pub mn_max: Option<i32>,
    pub skills: HashMap<String, i32>,
    pub currencies: ImportedCurrencies,
    pub weapons: Vec<ImportedWeapon>,
    pub spells: Vec<ImportedSpell>,
    pub abilities: Vec<ImportedAbility>,
    pub inventory: Vec<ImportedItem>,
    pub personality: Option<String>,
    pub appearance: Option<String>,
    pub clan: Option<String>,
    pub guild: Option<String>,
    pub adventurer_rank: Option<String>,
    pub birth_date: Option<String>,
    pub backstory: Option<String>,
    pub goal: Option<String>,
    pub fear: Option<String>,
    pub mania: Option<String>,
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
    let mut in_table_row = false;

    loop {
        match xml_reader.read_event_into(&mut buf) {
            Ok(Event::Start(ref e)) => match e.name().as_ref() {
                b"w:t" => in_text = true,
                b"w:tr" => in_table_row = true,
                _ => {}
            },
            Ok(Event::End(ref e)) => match e.name().as_ref() {
                b"w:t" => in_text = false,
                b"w:tc" => {
                    if in_table_row && !current_line.trim().is_empty() && !current_line.ends_with('|')
                    {
                        current_line.push_str(" | ");
                    }
                }
                b"w:tr" => {
                    in_table_row = false;
                    let trimmed = current_line.trim().trim_end_matches('|').trim().to_string();
                    if !trimmed.is_empty() {
                        lines.push(trimmed);
                    }
                    current_line.clear();
                }
                b"w:p" if !in_table_row => {
                    let trimmed = current_line.trim().to_string();
                    if !trimmed.is_empty() {
                        lines.push(trimmed);
                    }
                    current_line.clear();
                }
                _ => {}
            },
            Ok(Event::Text(e)) => {
                if in_text {
                    if let Ok(txt) = e.unescape() {
                        current_line.push_str(&txt);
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

fn clean_value(raw: &str) -> Option<String> {
    let cleaned = raw
        .trim()
        .trim_matches('_')
        .trim_matches('-')
        .trim();
    if cleaned.is_empty() || cleaned.chars().all(|c| c == '_' || c == ' ') {
        None
    } else {
        Some(cleaned.to_string())
    }
}

fn capture_str(text: &str, pattern: &str) -> Option<String> {
    let re = Regex::new(pattern).ok()?;
    let caps = re.captures(text)?;
    let raw = caps.get(1)?.as_str();
    clean_value(raw)
}

fn capture_inline_field(text: &str, label_regex: &str, stop_labels: &str) -> Option<String> {
    let pat = format!(r"(?im)(?:^|\s){label_regex}\s*[:\-]\s*([^\r\n]+)");
    let line_rest = capture_str(text, &pat)?;
    let stop_pat = format!(r"(?i)\s+(?:{stop_labels})\s*[:\-]");
    let trimmed = if let Ok(stop_re) = Regex::new(&stop_pat) {
        if let Some(m) = stop_re.find(&line_rest) {
            &line_rest[..m.start()]
        } else {
            &line_rest
        }
    } else {
        &line_rest
    };
    clean_value(trimmed)
}

fn capture_i32(text: &str, pattern: &str) -> Option<i32> {
    capture_str(text, pattern)?.parse::<i32>().ok()
}

fn strip_accents_lower(input: &str) -> String {
    input
        .chars()
        .map(|c| match c {
            'á' | 'à' | 'â' | 'ã' | 'ä' | 'Á' | 'À' | 'Â' | 'Ã' | 'Ä' => 'a',
            'é' | 'è' | 'ê' | 'ë' | 'É' | 'È' | 'Ê' | 'Ë' => 'e',
            'í' | 'ì' | 'î' | 'ï' | 'Í' | 'Ì' | 'Î' | 'Ï' => 'i',
            'ó' | 'ò' | 'ô' | 'õ' | 'ö' | 'Ó' | 'Ò' | 'Ô' | 'Õ' | 'Ö' => 'o',
            'ú' | 'ù' | 'û' | 'ü' | 'Ú' | 'Ù' | 'Û' | 'Ü' => 'u',
            'ç' | 'Ç' => 'c',
            other => other.to_ascii_lowercase(),
        })
        .collect()
}

fn extract_positional_row_attributes(text: &str) -> Option<Attributes> {
    let lines: Vec<&str> = text.lines().collect();
    let mut attrs = Attributes::default();
    let mut found_any = false;

    for (idx, line) in lines.iter().enumerate() {
        let norm = strip_accents_lower(line);
        let is_top = norm.contains("forca") && norm.contains("destreza") && norm.contains("magia");
        let is_bot = norm.contains("vitalidade")
            && norm.contains("inteligencia")
            && norm.contains("carisma");

        if !is_top && !is_bot {
            continue;
        }

        let mut candidate_nums: Vec<i32> = Vec::new();
        for offset in [1isize, -1isize, 2isize, -2isize] {
            let target = idx as isize + offset;
            if target >= 0 && (target as usize) < lines.len() {
                let adj = lines[target as usize];
                let nums: Vec<i32> = adj
                    .split_whitespace()
                    .filter_map(|w| w.trim_matches(|c: char| !c.is_ascii_digit()).parse::<i32>().ok())
                    .filter(|&n| (0..=16).contains(&n))
                    .collect();
                if nums.len() == 3 {
                    candidate_nums = nums;
                    break;
                }
            }
        }

        if candidate_nums.len() == 3 {
            found_any = true;
            if is_top {
                attrs.r#for = candidate_nums[0];
                attrs.des = candidate_nums[1];
                attrs.mag = candidate_nums[2];
            } else {
                attrs.vit = candidate_nums[0];
                attrs.int = candidate_nums[1];
                attrs.car = candidate_nums[2];
            }
        }
    }

    if found_any { Some(attrs) } else { None }
}

fn extract_skills(text: &str) -> HashMap<String, i32> {
    const SKILL_MAP: &[(&str, &str)] = &[
        ("acrobacia", "acrobacia"),
        ("alquimia", "alquimia"),
        ("arcanismo", "arcanismo"),
        ("atletismo", "atletismo"),
        ("coragem", "coragem"),
        ("empatia", "empatia"),
        ("engenharia (acao)", "engenharia_acao"),
        ("engenharia (intencao)", "engenharia_intencao"),
        ("engenharia", "engenharia_acao"),
        ("estrategia", "estrategia"),
        ("exploracao", "exploracao"),
        ("feitico", "feitico"),
        ("fortitude", "fortitude"),
        ("furtividade", "furtividade"),
        ("intimidacao", "intimidacao"),
        ("ladinagem", "ladinagem"),
        ("lideranca", "lideranca"),
        ("mira", "mira"),
        ("percepcao", "percepcao"),
        ("persuasao", "persuasao"),
        ("reflexos", "reflexos"),
        ("sobrevivencia", "sobrevivencia"),
        ("socorro", "socorro"),
        ("trabalho em equipe", "trabalho_em_equipe"),
        ("violencia", "violencia"),
    ];

    let mut skills = HashMap::new();
    let norm_text = strip_accents_lower(text);

    for (label, id) in SKILL_MAP {
        let esc = regex::escape(label);
        let pat_plus = format!(r"(?m)\b{esc}\b\s*[:\-]?\s*(?:\d+d\d+)?\s*\+\s*(\d{{1,2}})\b");
        let pat_plain = format!(r"(?m)\b{esc}\b\s*[:\-]?\s*(\d{{1,2}})(?:\s|$)");
        let val = capture_i32(&norm_text, &pat_plus).or_else(|| capture_i32(&norm_text, &pat_plain));
        if let Some(val) = val {
            if val > 0 {
                skills.entry((*id).to_string()).or_insert(val.clamp(0, 20));
            }
        }
    }
    skills
}

fn extract_currencies(text: &str) -> ImportedCurrencies {
    let norm = strip_accents_lower(text);
    ImportedCurrencies {
        fb: capture_i32(&norm, r"(?:florim de bronze\s*\(fb\)|\(\s*fb\s*\)|\bfb)\s*[:\-]?\s*(\d{1,6})").unwrap_or(0),
        tp: capture_i32(&norm, r"(?:talion de prata\s*\(tp\)|\(\s*tp\s*\)|\btp)\s*[:\-]?\s*(\d{1,6})").unwrap_or(0),
        do_gold: capture_i32(&norm, r"(?:dourin de ouro\s*\(do\)|\(\s*do\s*\))\s*[:\-]?\s*(\d{1,6})").unwrap_or(0),
        lc: capture_i32(&norm, r"(?:lustrium de cristal\s*\(lc\)|\(\s*lc\s*\)|\blc)\s*[:\-]?\s*(\d{1,6})").unwrap_or(0),
    }
}

fn extract_spells(text: &str) -> Vec<ImportedSpell> {
    let mut spells = Vec::new();
    let mut current_gd: Option<i32> = None;
    let gd_re = Regex::new(r"(?i)^GD\s*(15|20|25|30)\b").ok();
    let item_re = Regex::new(r"^\d+\.\s*(.+)$").ok();

    for raw_line in text.lines() {
        let line = raw_line.trim();
        if line.is_empty() {
            continue;
        }
        let low = strip_accents_lower(line);
        if low.starts_with("tabela de armas") || low.starts_with("tabela de habilidades") {
            current_gd = None;
            continue;
        }
        if let Some(ref re) = gd_re {
            if let Some(caps) = re.captures(line) {
                current_gd = caps.get(1).and_then(|m| m.as_str().parse::<i32>().ok());
                continue;
            }
        }
        if let Some(gd) = current_gd {
            if let Some(ref re) = item_re {
                if let Some(caps) = re.captures(line) {
                    if let Some(name) = clean_value(caps.get(1).map(|m| m.as_str()).unwrap_or("")) {
                        spells.push(ImportedSpell { name, gd });
                    }
                }
            }
        }
    }
    spells
}

fn split_table_columns(line: &str) -> Vec<String> {
    if line.contains('|') {
        return line
            .split('|')
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect();
    }
    Regex::new(r"\s{2,}|\t")
        .ok()
        .map(|re| {
            re.split(line.trim())
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .collect()
        })
        .unwrap_or_default()
}

fn parse_single_space_weapon(line: &str) -> Option<ImportedWeapon> {
    let re = Regex::new(
        r"(?i)^(.+?)\s+(Viol[eê]ncia|Mira|Arcanismo|Feiti[cç]o|Acrobacia|Ladinagem)?\s*(\d+d\d+(?:\s*[+-]\s*\d+)?(?:\s+[a-zçãõéê]+)?)\s+(\d+x|\d+/\d+x)?\s*$"
    ).ok()?;
    let caps = re.captures(line)?;
    let name = clean_value(caps.get(1)?.as_str())?;
    let attack_test = caps
        .get(2)
        .and_then(|m| clean_value(m.as_str()))
        .unwrap_or_else(|| "Violência".to_string());
    let damage = caps
        .get(3)
        .and_then(|m| clean_value(m.as_str()))
        .unwrap_or_else(|| "1d6".to_string());
    let crit = caps
        .get(4)
        .and_then(|m| clean_value(m.as_str()))
        .unwrap_or_else(|| "2x".to_string());
    Some(ImportedWeapon {
        name,
        attack_test,
        damage,
        crit,
    })
}

fn parse_single_space_inventory(line: &str) -> ImportedItem {
    if let Ok(re) = Regex::new(r"^(.+?)\s+(\d+(?:[.,]\d+)?)\s*(?:slots?)?\s*$") {
        if let Some(caps) = re.captures(line) {
            if let (Some(left), Some(slots_m)) = (caps.get(1), caps.get(2)) {
                let slots = slots_m
                    .as_str()
                    .replace(',', ".")
                    .parse::<f64>()
                    .unwrap_or(1.0);
                let name = clean_value(left.as_str()).unwrap_or_else(|| line.to_string());
                return ImportedItem {
                    name,
                    description: String::new(),
                    slots,
                };
            }
        }
    }
    ImportedItem {
        name: line.to_string(),
        description: String::new(),
        slots: 1.0,
    }
}

fn extract_tables(text: &str) -> (Vec<ImportedWeapon>, Vec<ImportedAbility>, Vec<ImportedItem>) {
    enum Section {
        None,
        Weapons,
        Abilities,
        Inventory,
    }

    let mut section = Section::None;
    let mut weapons = Vec::new();
    let mut abilities = Vec::new();
    let mut inventory = Vec::new();

    for raw_line in text.lines() {
        let line = raw_line.trim();
        if line.is_empty() {
            continue;
        }
        let low = strip_accents_lower(line);

        if low.contains("tabela de armas") {
            section = Section::Weapons;
            continue;
        }
        if low.contains("tabela de habilidades") {
            section = Section::Abilities;
            continue;
        }
        if low.contains("tabela de inventario") {
            section = Section::Inventory;
            continue;
        }
        if low.starts_with("personalidade:") || low.starts_with("asas de anjo rpg") {
            section = Section::None;
            continue;
        }
        if low.starts_with("nomes")
            || low.starts_with("limite:")
            || low == "limite"
            || low == "1"
            || low == "2"
            || low == "3"
        {
            continue;
        }

        let cols = split_table_columns(line);
        if cols.is_empty() {
            continue;
        }
        let Some(first_clean) = clean_value(&cols[0]) else {
            continue;
        };

        match section {
            Section::Weapons => {
                if cols.len() == 1 {
                    if let Some(w) = parse_single_space_weapon(&first_clean) {
                        weapons.push(w);
                    } else {
                        weapons.push(ImportedWeapon {
                            name: first_clean,
                            attack_test: "Violência".to_string(),
                            damage: "1d6".to_string(),
                            crit: "2x".to_string(),
                        });
                    }
                } else {
                    weapons.push(ImportedWeapon {
                        name: first_clean,
                        attack_test: cols.get(1).cloned().unwrap_or_else(|| "Violência".to_string()),
                        damage: cols.get(2).cloned().unwrap_or_else(|| "1d6".to_string()),
                        crit: cols.get(3).cloned().unwrap_or_else(|| "2x".to_string()),
                    });
                }
            }
            Section::Abilities => {
                abilities.push(ImportedAbility {
                    name: first_clean,
                    description: cols.get(1).cloned().unwrap_or_default(),
                    cost_mn: cols.get(2).cloned().unwrap_or_default(),
                });
            }
            Section::Inventory => {
                if cols.len() == 1 {
                    inventory.push(parse_single_space_inventory(&first_clean));
                } else {
                    let slots_idx = if cols.len() >= 3 { 2 } else { 1 };
                    let parsed_slots = cols
                        .get(slots_idx)
                        .and_then(|s| s.replace(',', ".").parse::<f64>().ok());
                    let slots = parsed_slots.unwrap_or(1.0);
                    let description = if cols.len() >= 3 || parsed_slots.is_none() {
                        cols.get(1).cloned().unwrap_or_default()
                    } else {
                        String::new()
                    };
                    inventory.push(ImportedItem {
                        name: first_clean,
                        description,
                        slots,
                    });
                }
            }
            Section::None => {}
        }
    }

    (weapons, abilities, inventory)
}

fn extract_adventurer_rank(text: &str) -> Option<String> {
    let re = Regex::new(r"(?i)Grau\s+(D|C|B|A|S|Especial)\s*\(\s*([xX✓✔•1])\s*\)").ok()?;
    let caps = re.captures(text)?;
    Some(format!("Grau {}", caps.get(1)?.as_str()))
}

pub fn extract_character_from_text(
    text: &str,
    detected_fields: HashMap<String, String>,
) -> ImportedCharacterDraft {
    let stop_header = r"Nome Jogador|Ra[cç]a|Idade|Altura|Matriz|Classe|Subclasse|Deslocamento|Ranque de Prote[cç][aã]o|Elemento|N[ií]vel";

    let name = capture_inline_field(text, r"(?:Nome(?:\s+do)?\s+Personagem|Nome|Personagem)", stop_header)
        .unwrap_or_else(|| "Personagem Importado".to_string());
    let player_name = capture_inline_field(text, r"Nome\s+(?:do\s+)?Jogador", stop_header);
    let age = capture_inline_field(text, r"Idade", stop_header);
    let height = capture_inline_field(text, r"Altura", stop_header);
    let race_hint = capture_inline_field(text, r"Ra[cç]a", stop_header);
    let matrix_hint = capture_inline_field(text, r"Matriz", stop_header);
    let class_hint = capture_inline_field(text, r"Classe", stop_header);
    let subclass_hint = capture_inline_field(text, r"Subclasse", stop_header);
    let element = capture_inline_field(text, r"Elemento", stop_header);
    let protection_rank = capture_inline_field(text, r"Ranque\s+de\s+Prote[cç][aã]o", stop_header);
    let condition = capture_str(text, r"(?im)Condi[cç][aã]o(?:\s+do\s+Personagem)?\s*[:\-]\s*([^\r\n]+)");

    let level = capture_i32(text, r"(?im)(?:n[ií]vel|nv\.?|level)\s*[:\-]?\s*(\d{1,3})")
        .unwrap_or(1)
        .clamp(1, 100);

    let mut attributes = Attributes {
        r#for: capture_i32(text, r"(?im)\b(?:FOR|For[cç]a)\b\s*[:\-]\s*(\d{1,2})").unwrap_or(0).clamp(0, 16),
        des: capture_i32(text, r"(?im)\b(?:DES|Destreza)\b\s*[:\-]\s*(\d{1,2})").unwrap_or(0).clamp(0, 16),
        mag: capture_i32(text, r"(?im)\b(?:MAG|Magia)\b\s*[:\-]\s*(\d{1,2})").unwrap_or(0).clamp(0, 16),
        vit: capture_i32(text, r"(?im)\b(?:VIT|Vitalidade)\b\s*[:\-]\s*(\d{1,2})").unwrap_or(0).clamp(0, 16),
        int: capture_i32(text, r"(?im)\b(?:INT|Intelig[eê]ncia)\b\s*[:\-]\s*(\d{1,2})").unwrap_or(0).clamp(0, 16),
        car: capture_i32(text, r"(?im)\b(?:CAR|Carisma)\b\s*[:\-]\s*(\d{1,2})").unwrap_or(0).clamp(0, 16),
    };

    if attributes.r#for == 0
        && attributes.des == 0
        && attributes.mag == 0
        && attributes.vit == 0
        && attributes.int == 0
        && attributes.car == 0
    {
        if let Some(pos_attrs) = extract_positional_row_attributes(text) {
            attributes = pos_attrs;
        }
    }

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

    let skills = extract_skills(text);
    let currencies = extract_currencies(text);
    let spells = extract_spells(text);
    let (weapons, abilities, inventory) = extract_tables(text);

    let personality = capture_str(text, r"(?im)^\s*Personalidade\s*[:\-]\s*([^\r\n]+)");
    let appearance = capture_str(text, r"(?im)^\s*Apar[eê]ncia\s*[:\-]\s*([^\r\n]+)");
    let clan = capture_str(text, r"(?im)^\s*Casa,\s*Cl[aã]\s*ou\s*Fam[ií]lia\s*[:\-]\s*([^\r\n]+)");
    let guild = capture_str(text, r"(?im)^\s*Guilda,\s*Ordem\s*ou\s*Organiza[cç][aã]o\s*[:\-]\s*([^\r\n]+)");
    let adventurer_rank = extract_adventurer_rank(text);
    let birth_date = capture_str(text, r"(?im)^\s*Data\s+de\s+Nascimento(?:\s*\([^)]+\))?\s*[:\-]\s*([^\r\n]+)");
    let backstory = capture_str(text, r"(?im)^\s*Passado\s+do\s+Personagem\s*[:\-]\s*([^\r\n]+)");
    let goal = capture_str(text, r"(?im)^\s*Objetivo\s+atual\s*[:\-]\s*([^\r\n]+)");
    let fear = capture_str(text, r"(?im)^\s*Maior\s+medo\s*[:\-]\s*([^\r\n]+)");
    let mania = capture_str(text, r"(?im)^\s*Mania\s*[:\-]\s*([^\r\n]+)");

    let preview: String = text.chars().take(1200).collect();

    ImportedCharacterDraft {
        name,
        player_name,
        level,
        age,
        height,
        race_hint,
        matrix_hint,
        class_hint,
        subclass_hint,
        element,
        protection_rank,
        condition,
        attributes,
        hp_current,
        hp_max,
        mn_current,
        mn_max,
        skills,
        currencies,
        weapons,
        spells,
        abilities,
        inventory,
        personality,
        appearance,
        clan,
        guild,
        adventurer_rank,
        birth_date,
        backstory,
        goal,
        fear,
        mania,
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
Nome Personagem: Kaelen Aurivell  Nome Jogador: Renato
Raça: Elfo  Idade: 120  Altura: 1.82m  Matriz: Aventureiro
Classe: Mago  Subclasse: Destrutivo  Elemento: Fogo  Nível: 10
HP: 30/33
MN: 38/42
FOR: 2  DES: 4  MAG: 6  VIT: 3  INT: 7  CAR: 1
Arcanismo: 3
Feitiço: 2
Florim de Bronze (fb): 15
Tálion de Prata (tp): 4
GD 15
1. Chama Eterna
Tabela de Armas
Nomes  Testes  Danos  Multiplicador Crítico
Cajado Solar  Arcanismo  1d8  2x
Tabela de Habilidades
Nomes  Descrição das Habilidades  Mana
Olhar Arcano  Detecta auras mágicas  2 MN
Tabela de Inventário
Nomes Itens  Descrição dos Itens  Slots
Poção de Mana  Recupera 1d6 MN  1
Personalidade: Analítico e calmo
Aventureiro: Grau B (X)
Objetivo atual: Decifrar os selos de Evermere
";
        let draft = extract_character_from_text(sample, HashMap::new());
        assert_eq!(draft.name, "Kaelen Aurivell");
        assert_eq!(draft.player_name.as_deref(), Some("Renato"));
        assert_eq!(draft.level, 10);
        assert_eq!(draft.race_hint.as_deref(), Some("Elfo"));
        assert_eq!(draft.element.as_deref(), Some("Fogo"));
        assert_eq!(draft.attributes.int, 7);
        assert_eq!(draft.skills.get("arcanismo").copied(), Some(3));
        assert_eq!(draft.skills.get("feitico").copied(), Some(2));
        assert_eq!(draft.currencies.fb, 15);
        assert_eq!(draft.currencies.tp, 4);
        assert_eq!(draft.spells.len(), 1);
        assert_eq!(draft.weapons.len(), 1);
        assert_eq!(draft.abilities.len(), 1);
        assert_eq!(draft.inventory.len(), 1);
        assert_eq!(draft.adventurer_rank.as_deref(), Some("Grau B"));
        assert_eq!(draft.goal.as_deref(), Some("Decifrar os selos de Evermere"));
    }

    #[test]
    fn extracts_single_space_weapons_and_inventory_ignoring_limits() {
        let sample = "\
Tabela de Armas
Nomes Testes Danos Multiplicador Crítico
Espada Longa Violência 2d6 corte 2x
Tabela de Inventário Limite: 4 / 10
Nomes Itens Descrição dos Itens Slots
Limite: 4 / 10
Mochila de Couro 2
Poção de Cura | Recupera HP | 1
";
        let draft = extract_character_from_text(sample, HashMap::new());
        assert_eq!(draft.weapons.len(), 1);
        assert_eq!(draft.weapons[0].name, "Espada Longa");
        assert_eq!(draft.weapons[0].attack_test, "Violência");
        assert_eq!(draft.weapons[0].damage, "2d6 corte");
        assert_eq!(draft.weapons[0].crit, "2x");
        assert_eq!(draft.inventory.len(), 2);
        assert_eq!(draft.inventory[0].name, "Mochila de Couro");
        assert_eq!(draft.inventory[0].slots, 2.0);
        assert_eq!(draft.inventory[1].name, "Poção de Cura");
        assert_eq!(draft.inventory[1].slots, 1.0);
    }

    #[test]
    fn extracts_positional_grid_attributes() {
        let sample = "\
Nome Personagem: Darius
Força          Destreza           Magia
4              3                  1
Vitalidade     Inteligência     Carisma
5              2                  3
";
        let draft = extract_character_from_text(sample, HashMap::new());
        assert_eq!(draft.attributes.r#for, 4);
        assert_eq!(draft.attributes.des, 3);
        assert_eq!(draft.attributes.mag, 1);
        assert_eq!(draft.attributes.vit, 5);
        assert_eq!(draft.attributes.int, 2);
        assert_eq!(draft.attributes.car, 3);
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
        let mut bytes = vec![0xFE, 0xFF];
        for unit in "Raça".encode_utf16() {
            bytes.extend_from_slice(&unit.to_be_bytes());
        }
        let obj = lopdf::Object::String(bytes, lopdf::StringFormat::Literal);
        assert_eq!(decode_pdf_obj_text(&obj), "Raça");
    }
}
