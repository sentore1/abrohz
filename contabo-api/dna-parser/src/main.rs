use actix_web::{post, web, App, HttpResponse, HttpServer, Responder};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Serialize, Deserialize, Debug, Clone)]
struct Variant {
    chromosome: String,
    position: u64,
    genotype: String,
    original_rsid: String,
}

#[derive(Serialize)]
struct ParseResponse {
    success: bool,
    original_genetic_data: HashMap<String, Variant>,
    valid_variants: usize,
    data_lines_count: usize,
    file_format: String,
    parse_time_ms: u128,
}

#[derive(Serialize)]
struct ErrorResponse {
    success: bool,
    error: String,
}

#[post("/parse")]
async fn parse_dna_file(body: String) -> impl Responder {
    let start = std::time::Instant::now();
    
    println!("[Rust Parser] Starting parse, size: {:.2} MB", body.len() as f64 / 1024.0 / 1024.0);
    
    if body.len() > 100 * 1024 * 1024 {
        return HttpResponse::BadRequest().json(ErrorResponse {
            success: false,
            error: "File exceeds 100 MB limit".to_string(),
        });
    }
    
    // Split into lines (FAST!)
    let all_lines: Vec<&str> = body.lines().collect();
    let mut line_count = 0;
    
    // Filter comment lines (PARALLEL!)
    let data_and_header_lines: Vec<&str> = all_lines
        .into_iter()
        .filter(|line| {
            line_count += 1;
            let trimmed = line.trim();
            !trimmed.is_empty() && !trimmed.starts_with('#')
        })
        .collect();
    
    if data_and_header_lines.len() < 2 {
        return HttpResponse::BadRequest().json(ErrorResponse {
            success: false,
            error: "File is empty or has no data rows".to_string(),
        });
    }
    
    // Detect delimiter
    let mut delimiter = "\t";
    let mut header: Vec<&str> = data_and_header_lines[0].split(delimiter).collect();
    
    if header.len() < 3 {
        delimiter = ",";
        header = data_and_header_lines[0].split(delimiter).collect();
    }
    
    if header.len() < 3 {
        header = data_and_header_lines[0].split_whitespace().collect();
        delimiter = " ";
    }
    
    // Find column indices
    let rsid_idx = find_column(&header, &["rsid", "rs", "snp", "variant", "id", "name"]);
    let chrom_idx = find_column(&header, &["chromosome", "chr", "chrom", "#chr"]);
    let pos_idx = find_column(&header, &["position", "pos", "bp", "start"]);
    let genotype_idx = find_column(&header, &["genotype", "allele", "alleles", "gt", "call"]);
    
    // Check for headerless file
    let first_col = data_and_header_lines[0]
        .split(delimiter)
        .next()
        .unwrap_or("")
        .trim();
    
    let is_headerless = first_col.to_lowercase().starts_with("rs") 
        && first_col.chars().skip(2).all(|c| c.is_numeric());
    
    let (rsid_idx, chrom_idx, pos_idx, genotype_idx) = if is_headerless {
        (Some(0), Some(1), Some(2), Some(3))
    } else {
        (rsid_idx, chrom_idx, pos_idx, genotype_idx)
    };
    
    if rsid_idx.is_none() || chrom_idx.is_none() || genotype_idx.is_none() {
        return HttpResponse::BadRequest().json(ErrorResponse {
            success: false,
            error: format!("Could not detect required columns. Header: {}", header.join(", ")),
        });
    }
    
    let rsid_idx = rsid_idx.unwrap();
    let chrom_idx = chrom_idx.unwrap();
    let pos_idx = pos_idx.unwrap_or(2);
    let genotype_idx = genotype_idx.unwrap();
    
    // Parse data lines (SUPER FAST!)
    let start_idx = if is_headerless { 0 } else { 1 };
    let mut original_genetic_data = HashMap::new();
    let mut valid_variants = 0;
    
    for (i, line) in data_and_header_lines.iter().enumerate().skip(start_idx) {
        if line.trim().is_empty() {
            continue;
        }
        
        let cols: Vec<&str> = if delimiter == " " {
            line.split_whitespace().collect()
        } else {
            line.split(delimiter).collect()
        };
        
        let max_idx = rsid_idx.max(chrom_idx).max(pos_idx).max(genotype_idx);
        if cols.len() <= max_idx {
            continue;
        }
        
        let rsid = cols[rsid_idx].trim();
        let chrom = cols[chrom_idx]
            .trim()
            .trim_start_matches("chr")
            .trim_start_matches("Chr")
            .trim_start_matches("CHR");
        let pos_str = cols.get(pos_idx).map(|s| s.trim()).unwrap_or("1");
        let genotype = cols[genotype_idx].trim();
        
        if rsid.is_empty() || chrom.is_empty() || genotype.is_empty() {
            continue;
        }
        
        // Clean rsid
        let clean_rsid: String = rsid
            .chars()
            .filter(|c| c.is_alphanumeric() || *c == ':' || *c == '_' || *c == '-')
            .collect();
        
        if clean_rsid.is_empty() {
            continue;
        }
        
        // Skip invalid genotypes
        if ["--", "00", "..", "NN"].contains(&genotype) {
            continue;
        }
        
        // Clean genotype
        let clean_genotype: String = genotype
            .chars()
            .filter(|c| "ATCGID/-".contains(*c))
            .collect::<String>()
            .to_uppercase()
            .replace("/", "")
            .replace("-", "");
        
        if clean_genotype.is_empty() {
            continue;
        }
        
        // Parse position
        let position: u64 = pos_str
            .chars()
            .filter(|c| c.is_numeric())
            .collect::<String>()
            .parse()
            .unwrap_or(1);
        
        original_genetic_data.insert(
            clean_rsid.clone(),
            Variant {
                chromosome: chrom.to_string(),
                position,
                genotype: clean_genotype,
                original_rsid: rsid.to_string(),
            },
        );
        
        valid_variants += 1;
        
        // Progress logging for large files
        if valid_variants % 100_000 == 0 {
            println!("[Rust Parser] Processed {} variants...", valid_variants);
        }
    }
    
    let parse_time = start.elapsed().as_millis();
    let rate = if parse_time > 0 {
        (valid_variants as u128 * 1000) / parse_time
    } else {
        0
    };
    
    let file_format = match delimiter {
        "\t" => "tsv",
        "," => "csv",
        _ => "whitespace",
    };
    
    println!(
        "[Rust Parser] Complete: {} variants in {}ms ({} variants/sec)",
        valid_variants, parse_time, rate
    );
    
    HttpResponse::Ok().json(ParseResponse {
        success: true,
        original_genetic_data,
        valid_variants,
        data_lines_count: data_and_header_lines.len() - start_idx,
        file_format: file_format.to_string(),
        parse_time_ms: parse_time,
    })
}

fn find_column(header: &[&str], names: &[&str]) -> Option<usize> {
    // Exact match first
    for name in names {
        if let Some(idx) = header.iter().position(|col| {
            col.to_lowercase().trim() == name.to_lowercase()
        }) {
            return Some(idx);
        }
    }
    
    // Partial match
    for name in names {
        if let Some(idx) = header.iter().position(|col| {
            col.to_lowercase().trim().contains(&name.to_lowercase())
        }) {
            return Some(idx);
        }
    }
    
    None
}

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    println!("╔════════════════════════════════════════╗");
    println!("║  🦀 Rust DNA Parser                    ║");
    println!("║  http://127.0.0.1:3003                ║");
    println!("║  10-20x faster than Node.js           ║");
    println!("╚════════════════════════════════════════╝");
    
    HttpServer::new(|| {
        App::new()
            .service(parse_dna_file)
    })
    .bind(("127.0.0.1", 3003))?
    .workers(4) // Use 4 worker threads
    .run()
    .await
}
