#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
//! Local Math Board: servidor que solo escucha en este equipo y abre la pizarra en una ventana.
mod curva;
mod documento;
mod estadistica;
mod latex;
mod letra;
mod mate;
mod nucleo;
mod tinta;

use letra::Lector;
use nucleo::{ajustes, hoja, quimica, Nucleo};
use serde_json::{json, Value};
use std::error::Error;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{Arc, LazyLock};
use std::time::Duration;
use tiny_http::{Header, Method, Request, Response, Server};

/// Otro puerto deja probar una versión nueva sin cerrar la que está en uso.
static PUERTO: LazyLock<u16> = LazyLock::new(|| std::env::var("PIZARRA_PUERTO").ok().and_then(|p| p.parse().ok()).unwrap_or(7117));
const MAX_CUERPO: u64 = 200 << 20;
type Res<T> = Result<T, Box<dyn Error>>;

struct App {
    nucleo: Nucleo,
    datos: PathBuf,
    documentos: PathBuf,
}

fn main() -> Res<()> {
    let base = carpeta();
    let datos = base.join("notas");
    std::fs::create_dir_all(datos.join("archivos"))?;
    let url = format!("http://127.0.0.1:{}/", *PUERTO);
    let sin_ventana = std::env::args().any(|a| a == "--sin-ventana");
    let server = match Server::http(("127.0.0.1", *PUERTO)) {
        Ok(s) => Arc::new(s),
        // Ya está abierta: basta con otra ventana.
        Err(_) => {
            abrir(&url);
            return Ok(());
        }
    };
    if !sin_ventana {
        abrir(&url);
    }
    let app = Arc::new(App {
        nucleo: Nucleo::new(Lector::abrir(&base.join("modelo")).map_err(|e| e.to_string())),
        datos,
        documentos: base.join("documentos"),
    });
    let quieto = Arc::new(AtomicU32::new(0));
    for _ in 0..6 {
        let (server, app, quieto) = (server.clone(), app.clone(), quieto.clone());
        std::thread::Builder::new().stack_size(8 << 20).spawn(move || {
            while let Ok(req) = server.recv() {
                quieto.store(0, Ordering::Relaxed);
                atender(&app, req);
            }
        })?;
    }
    // La página da señales de vida; sin ellas durante 5 minutos, la app se cierra sola.
    // Cuenta vueltas y no hora de reloj para que suspender el portátil no la cierre.
    loop {
        std::thread::sleep(Duration::from_secs(10));
        if quieto.fetch_add(1, Ordering::Relaxed) >= 30 && !sin_ventana {
            return Ok(());
        }
    }
}

/// La carpeta que contiene `modelo`, desde el ejecutable hacia arriba.
fn carpeta() -> PathBuf {
    let exe = std::env::current_exe().unwrap_or_default();
    exe.ancestors().find(|p| p.join("modelo").is_dir()).map_or_else(|| PathBuf::from("."), Path::to_path_buf)
}

fn abrir(url: &str) {
    let edge = std::process::Command::new("cmd").args(["/c", "start", "", "msedge", &format!("--app={url}")]).status();
    if !edge.is_ok_and(|s| s.success()) {
        let _ = std::process::Command::new("cmd").args(["/c", "start", "", url]).status();
    }
}

fn cab(n: &str, v: &str) -> Header {
    Header::from_bytes(n, v).expect("cabecera fija válida")
}

fn atender(app: &App, mut req: Request) {
    let local = |v: &str| {
        let v = v.trim_start_matches("http://");
        v == format!("127.0.0.1:{}", *PUERTO) || v == format!("localhost:{}", *PUERTO)
    };
    // Otra web abierta en el navegador no debe poder leer ni tocar las notas.
    let propio = req.headers().iter().all(|h| {
        !(h.field.equiv("Host") || h.field.equiv("Origin")) || local(h.value.as_str())
    });
    let (codigo, tipo, cuerpo) = if !propio {
        (403, "text/plain; charset=utf-8", b"Solo local".to_vec())
    } else {
        // Un fallo inesperado no debe dejar la pizarra sin servidor.
        std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| responder(app, &mut req)))
            .unwrap_or_else(|_| Err("Error interno".into()))
            .unwrap_or_else(|e| (400, "application/json", json!({"error": e.to_string()}).to_string().into_bytes()))
    };
    let r = Response::from_data(cuerpo)
        .with_status_code(codigo)
        .with_header(cab("Content-Type", tipo))
        .with_header(cab("X-Content-Type-Options", "nosniff"))
        .with_header(cab("Cache-Control", "no-cache"));
    let _ = req.respond(r);
}

/// Los identificadores acaban en nombres de archivo: solo letras, cifras y guiones.
fn id_valido(s: &str) -> Res<&str> {
    let ok = (1..=64).contains(&s.len()) && s.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-');
    if ok { Ok(s) } else { Err("Identificador no válido".into()) }
}

/// Escribe en un archivo aparte y lo renombra: un corte de luz no deja una nota a medias.
fn guardar(ruta: &Path, datos: &[u8]) -> Res<()> {
    let tmp = ruta.with_extension("tmp");
    std::fs::write(&tmp, datos)?;
    std::fs::rename(&tmp, ruta)?;
    Ok(())
}

type Salida = (u16, &'static str, Vec<u8>);

fn responder(app: &App, req: &mut Request) -> Res<Salida> {
    const JSON: &str = "application/json";
    let ruta = req.url().split('?').next().unwrap_or("/").to_string();
    let mut cuerpo = vec![];
    req.as_reader().take(MAX_CUERPO + 1).read_to_end(&mut cuerpo)?;
    if cuerpo.len() as u64 > MAX_CUERPO {
        return Err("El archivo es demasiado grande (máximo 200 MB)".into());
    }
    let js = |v: Value| Ok((200, JSON, v.to_string().into_bytes()));
    let partes: Vec<&str> = ruta.trim_matches('/').split('/').collect();
    match (req.method(), partes.as_slice()) {
        (Method::Get, [""]) => Ok((200, "text/html; charset=utf-8", include_bytes!("../web/index.html").to_vec())),
        (Method::Get, ["app.js"]) => Ok((200, "text/javascript; charset=utf-8", include_bytes!("../web/app.js").to_vec())),
        (Method::Get, ["quimica.js"]) => Ok((200, "text/javascript; charset=utf-8", include_bytes!("../web/quimica.js").to_vec())),
        (Method::Get, ["nombres.js"]) => Ok((200, "text/javascript; charset=utf-8", include_bytes!("../web/nombres.js").to_vec())),
        (Method::Get, ["idioma.js"]) => Ok((200, "text/javascript; charset=utf-8", include_bytes!("../web/idioma.js").to_vec())),
        (Method::Get, ["nube.js"]) => Ok((200, "text/javascript; charset=utf-8", include_bytes!("../web/nube.js").to_vec())),
        (Method::Get, ["cuenta.js"]) => Ok((200, "text/javascript; charset=utf-8", include_bytes!("../web/cuenta.js").to_vec())),
        (Method::Get, ["estilo.css"]) => Ok((200, "text/css; charset=utf-8", include_bytes!("../web/estilo.css").to_vec())),
        (Method::Get, ["icono.svg"]) => Ok((200, "image/svg+xml", include_bytes!("../web/icono.svg").to_vec())),
        (Method::Get, ["api", "vivo"]) => js(json!({"lector": app.nucleo.lector.as_ref().err()})),
        (Method::Post, ["api", "hoja"]) => js(hoja(&app.nucleo, &serde_json::from_slice(&cuerpo)?)?),
        (Method::Post, ["api", "quimica"]) => js(quimica(&app.nucleo, &serde_json::from_slice(&cuerpo)?)?),
        (Method::Post, ["api", "grafica"]) => {
            let v = serde_json::from_slice(&cuerpo)?;
            js(curva::muestrear(&v, &ajustes(&v))?)
        },
        (Method::Post, ["api", "documento"]) => js(documento::crear(&app.documentos, &serde_json::from_slice(&cuerpo)?)?),
        (Method::Post, ["api", "documento", "abrir"]) => js(documento::abrir(&app.documentos, &serde_json::from_slice(&cuerpo)?)?),
        (Method::Get, ["api", "ia"]) => js(documento::estado_ia()),
        (Method::Post, ["api", "ia"]) => js(documento::entrar_ia(&serde_json::from_slice(&cuerpo)?)?),
        (Method::Get, ["api", "pizarras"]) => {
            let mut v = vec![];
            for e in std::fs::read_dir(&app.datos)? {
                let r = e?.path();
                if r.extension().is_some_and(|x| x == "json") {
                    let Ok(p) = serde_json::from_slice::<Value>(&std::fs::read(&r)?) else { continue };
                    if p["objetos"].is_array() {
                        v.push(json!({"id": r.file_stem().and_then(|s| s.to_str()), "nombre": p["nombre"], "carpeta": p["carpeta"], "fecha": p["fecha"], "mini": p["mini"], "paginas": p["paginas"].as_array().map_or(1, Vec::len)}));
                    }
                }
            }
            js(Value::Array(v))
        }
        (Method::Get, ["api", "pizarra", id]) => {
            Ok((200, JSON, std::fs::read(app.datos.join(format!("{}.json", id_valido(id)?)))?))
        }
        (Method::Post, ["api", "pizarra", id]) => {
            serde_json::from_slice::<Value>(&cuerpo)?;
            guardar(&app.datos.join(format!("{}.json", id_valido(id)?)), &cuerpo)?;
            js(json!({}))
        }
        (Method::Delete, ["api", "pizarra", id]) => {
            // A la papelera de la app, no borrada para siempre.
            let papelera = app.datos.join("papelera");
            std::fs::create_dir_all(&papelera)?;
            let f = format!("{}.json", id_valido(id)?);
            std::fs::rename(app.datos.join(&f), papelera.join(&f))?;
            js(json!({}))
        }
        (Method::Post, ["api", "archivo", ext]) => {
            // Uno que baja de la cuenta ya trae su nombre.
            let (id, ext) = ext.split_once('.').map_or((None, *ext), |(i, e)| (Some(i), e));
            if tipo_archivo(ext).is_none() {
                return Err("Solo se admiten imágenes y PDF".into());
            }
            use std::hash::{Hash, Hasher};
            let mut h = std::collections::hash_map::DefaultHasher::new();
            cuerpo.hash(&mut h);
            let f = match id {
                Some(id) => format!("{}.{ext}", id_valido(id)?),
                None => format!("{:016x}-{}.{ext}", h.finish(), cuerpo.len()),
            };
            guardar(&app.datos.join("archivos").join(&f), &cuerpo)?;
            js(json!({"url": format!("/archivos/{f}")}))
        }
        (Method::Get, ["archivos", f]) => {
            let (id, ext) = f.split_once('.').ok_or("Archivo no válido")?;
            let tipo = tipo_archivo(ext).ok_or("Archivo no válido")?;
            Ok((200, tipo, std::fs::read(app.datos.join("archivos").join(format!("{}.{ext}", id_valido(id)?)))?))
        }
        _ => Ok((404, "text/plain; charset=utf-8", b"No existe".to_vec())),
    }
}

fn tipo_archivo(ext: &str) -> Option<&'static str> {
    Some(match ext {
        "png" => "image/png",
        "jpg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "pdf" => "application/pdf",
        _ => return None,
    })
}
