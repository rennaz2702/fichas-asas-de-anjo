use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ArchetypeKind {
    Pugnadores,
    Feiticeiros,
    Eximios,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
pub struct Attributes {
    pub r#for: i32,
    pub des: i32,
    pub mag: i32,
    pub vit: i32,
    pub int: i32,
    pub car: i32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct ComputedDefenses {
    pub padrao: i32,
    pub esquiva: i32,
    pub bloqueio: i32,
    pub elfo_bonus: i32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct ComputedMovement {
    pub base_race: i32,
    pub normal: i32,
    pub effective: i32,
    pub is_overloaded: bool,
}

pub fn get_attribute_bonus_die(attr_value: i32) -> &'static str {
    match attr_value.clamp(0, 16) {
        0 => "Sem bônus",
        1..=3 => "1d4",
        4..=6 => "1d6",
        7..=9 => "1d8",
        10..=12 => "1d10",
        13..=15 => "1d12",
        _ => "1d20",
    }
}

pub fn compute_defenses(attrs: Attributes, race_id: &str) -> ComputedDefenses {
    let padrao = 10 + attrs.int;
    let elfo_bonus = if race_id == "elfo" && attrs.int > 6 {
        attrs.int / 2
    } else {
        0
    };
    ComputedDefenses {
        padrao,
        esquiva: padrao + attrs.des + elfo_bonus,
        bloqueio: padrao + attrs.vit + elfo_bonus,
        elfo_bonus,
    }
}

pub fn compute_movement(
    attrs: Attributes,
    base_race: i32,
    is_overloaded: bool,
) -> ComputedMovement {
    let normal = base_race + (attrs.des + attrs.vit).div_euclid(2);
    let effective = if is_overloaded {
        normal.div_euclid(2)
    } else {
        normal
    };
    ComputedMovement {
        base_race,
        normal,
        effective,
        is_overloaded,
    }
}

pub fn compute_auto_max_hp_mn(
    archetype: ArchetypeKind,
    level: i32,
    attrs: Attributes,
) -> (i32, i32) {
    let (base_hp, base_mn, hp_low, mn_low, hp_mid, mn_mid, hp_max, mn_max) = match archetype {
        ArchetypeKind::Pugnadores => (15, 13, 5, 3, 7, 5, 10, 8),
        ArchetypeKind::Feiticeiros => (13, 15, 3, 5, 5, 7, 8, 10),
        ArchetypeKind::Eximios => (14, 14, 4, 4, 6, 6, 9, 9),
    };

    let mut hp = base_hp;
    let mut mn = base_mn;
    let clamped = level.clamp(1, 100);
    let mut lvl = 5;
    while lvl <= clamped {
        if lvl <= 70 {
            hp += hp_low + attrs.vit;
            mn += mn_low + attrs.mag;
        } else if lvl < 100 {
            hp += hp_mid + attrs.vit;
            mn += mn_mid + attrs.mag;
        } else {
            hp += hp_max + attrs.vit;
            mn += mn_max + attrs.mag;
        }
        lvl += 5;
    }
    (hp, mn)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn elfo_defenses_apply_when_int_above_6() {
        let attrs = Attributes {
            r#for: 2,
            des: 4,
            mag: 2,
            vit: 3,
            int: 9,
            car: 1,
        };
        let defs = compute_defenses(attrs, "elfo");
        assert_eq!(defs.padrao, 19);
        assert_eq!(defs.elfo_bonus, 4);
        assert_eq!(defs.esquiva, 27);
        assert_eq!(defs.bloqueio, 26);
    }

    #[test]
    fn hp_mn_progression_matches_v14() {
        let attrs = Attributes {
            r#for: 4,
            des: 2,
            mag: 3,
            vit: 4,
            int: 2,
            car: 1,
        };
        assert_eq!(compute_auto_max_hp_mn(ArchetypeKind::Pugnadores, 1, attrs), (15, 13));
        assert_eq!(compute_auto_max_hp_mn(ArchetypeKind::Pugnadores, 5, attrs), (24, 19));
        assert_eq!(compute_auto_max_hp_mn(ArchetypeKind::Pugnadores, 10, attrs), (33, 25));
    }
}
