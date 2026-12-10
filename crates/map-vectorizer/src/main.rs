use std::env;
use std::fs;
use vtracer::{ColorImage, Config, Preset};

fn main() {
    let args: Vec<String> = env::args().collect();
    if args.len() < 3 {
        eprintln!("Uso: map-vectorizer <input.png> <output.svg>");
        std::process::exit(1);
    }
    let input = &args[1];
    let output = &args[2];

    let img = image::open(input).expect("falha ao abrir PNG").to_rgba8();
    let (width, height) = img.dimensions();
    let color_img = ColorImage {
        pixels: img.into_raw(),
        width: width as usize,
        height: height as usize,
    };

    let mut cfg = Config::from_preset(Preset::Poster);
    cfg.filter_speckle = 3;
    cfg.color_precision = 6;
    cfg.layer_difference = 16;
    cfg.simplify = Some(0.65);
    cfg.path_precision = Some(1);

    let pipeline = cfg.build().expect("falha ao construir pipeline vtracer");
    let mut svg = pipeline.to_svg(&color_img).expect("falha ao gerar SVG");
    if !svg.contains("viewBox=") {
        svg = svg.replacen(
            "<svg ",
            &format!("<svg viewBox=\"0 0 {width} {height}\" "),
            1,
        );
    }
    fs::write(output, svg).expect("falha ao gravar SVG");
    println!("SVG vetorial gerado com sucesso ({width}x{height}): {output}");
}
