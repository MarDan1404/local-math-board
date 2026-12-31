//! El cálculo y el lector de letra de la pizarra, para que funcionen dentro del navegador.
mod curva;
mod estadistica;
mod latex;
#[allow(dead_code)]
mod letra;
mod mate;
mod nucleo;
mod tinta;

use nucleo::Nucleo;
use serde_json::{json, Value};
use std::cell::RefCell;

type Res<T> = Result<T, Box<dyn std::error::Error>>;

thread_local! {
    static NUCLEO: RefCell<Nucleo> = RefCell::new(Nucleo::new(Err("todavía se está cargando".into())));
}

/// Sitio para que la página deje `n` bytes; quien los recibe se queda con ellos.
#[no_mangle]
pub extern "C" fn reservar(n: usize) -> *mut u8 {
    Box::into_raw(vec![0u8; n].into_boxed_slice()).cast()
}

/// # Safety
/// `p` y `n` son los de `reservar`, y cada uno se usa una sola vez.
unsafe fn recibir(p: *mut u8, n: usize) -> Vec<u8> {
    Box::from_raw(std::ptr::slice_from_raw_parts_mut(p, n)).into_vec()
}

/// La respuesta: 4 bytes con el largo y el JSON. Se libera con `soltar`.
fn responder(r: Res<Value>) -> *mut u8 {
    let s = r.unwrap_or_else(|e| json!({"error": e.to_string()})).to_string();
    let v = [&(s.len() as u32).to_le_bytes(), s.as_bytes()].concat();
    Box::into_raw(v.into_boxed_slice()).cast()
}

/// # Safety
/// `p` es una respuesta y `n` su tamaño con los 4 bytes del largo.
#[no_mangle]
pub unsafe extern "C" fn soltar(p: *mut u8, n: usize) {
    drop(recibir(p, n));
}

/// # Safety
/// `p` viene de `reservar` y trae el vocabulario del modelo.
#[no_mangle]
pub unsafe extern "C" fn abrir(p: *mut u8, n: usize) -> *mut u8 {
    let t = recibir(p, n);
    responder(letra::Lector::con(&t, letra::Motor::default()).map(|l| {
        NUCLEO.with(|n| *n.borrow_mut() = Nucleo::new(Ok(l)));
        json!({})
    }))
}

/// La imagen que falta leer (LADO x LADO números de 32 bits) o nulo. Se libera con `soltar`.
#[no_mangle]
pub extern "C" fn imagen() -> *mut u8 {
    let g = NUCLEO.with(|n| n.borrow().lector.as_ref().ok().and_then(letra::Lector::falta));
    g.map_or(std::ptr::null_mut(), |g| Box::into_raw(g.iter().flat_map(|p| p.to_le_bytes()).collect::<Box<[u8]>>()).cast())
}

/// # Safety
/// `p` viene de `reservar` y trae lo que dijo el modelo del último símbolo.
/// Devuelve el símbolo elegido, -1 si la imagen ya está leída o -2 si algo falló.
#[no_mangle]
pub unsafe extern "C" fn paso(p: *mut u8, n: usize) -> i32 {
    let l: Vec<f32> = recibir(p, n).chunks_exact(4).map(|b| f32::from_le_bytes([b[0], b[1], b[2], b[3]])).collect();
    NUCLEO.with(|n| match n.borrow().lector.as_ref().map(|r| r.paso(&l)) {
        Ok(Ok(s)) => s.unwrap_or(-1),
        _ => -2,
    })
}

/// # Safety
/// `p` viene de `reservar` y trae el JSON de la petición.
#[no_mangle]
pub unsafe extern "C" fn llamar(que: u32, p: *mut u8, n: usize) -> *mut u8 {
    let v = recibir(p, n);
    responder((|| {
        let v: Value = serde_json::from_slice(&v)?;
        match que {
            0 | 3 => NUCLEO.with(|n| {
                let n = n.borrow();
                let r = if que == 0 { nucleo::hoja(&n, &v) } else { nucleo::quimica(&n, &v) };
                let falta = r.is_err() && n.lector.as_ref().is_ok_and(|l| l.falta().is_some());
                if falta { Ok(json!({"falta": true})) } else { r }
            }),
            1 => Ok(curva::muestrear(&v, &nucleo::ajustes(&v))?),
            _ => {
                let ps = v["pizarras"].as_array().map_or(&[][..], Vec::as_slice);
                Ok(json!({"tex": latex::plantilla(v["titulo"].as_str().unwrap_or("Documento"), &latex::cuerpo(ps))}))
            }
        }
    })())
}
