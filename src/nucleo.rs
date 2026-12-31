//! De los trazos de una pizarra a sus cuentas. Lo comparten el programa de Windows y la versión web.
use crate::letra::{Lector, Trazo};
use crate::mate::corregir::{Juicio, Paso};
use crate::mate::{self, Ajustes, Entorno};
use crate::{tinta, Res};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::Mutex;

pub struct Nucleo {
    pub lector: Result<Lector, String>,
    /// Lecturas ya hechas, por la forma exacta de los trazos.
    leidas: Mutex<HashMap<Vec<[i32; 2]>, String>>,
    /// Las letras de las moléculas.
    letras: Mutex<HashMap<Vec<[i32; 2]>, Value>>,
    /// Las segundas lecturas del modo corrección.
    otras: Mutex<HashMap<Vec<[i32; 2]>, Vec<String>>>,
}

/// Unos trazos por su forma, relativos al primer punto: mover una línea no obliga a leerla otra vez.
fn clave(ts: &[Trazo]) -> Vec<[i32; 2]> {
    let o = ts[0][0];
    ts.iter().flat_map(|t| t.iter().map(|p| [(p[0] - o[0]).round() as i32, (p[1] - o[1]).round() as i32]).chain([[i32::MAX; 2]])).collect()
}

pub fn ajustes(v: &Value) -> Ajustes {
    Ajustes {
        grados: v["grados"].as_bool().unwrap_or(false),
        monedas: v["monedas"].as_object().into_iter().flatten()
            .filter_map(|(k, t)| Some((k.clone(), t.as_f64().filter(|t| *t > 0.0)?))).collect(),
    }
}

impl Nucleo {
    pub fn new(lector: Result<Lector, String>) -> Self {
        Self { lector, leidas: Mutex::default(), letras: Mutex::default(), otras: Mutex::default() }
    }

    fn leer(&self, trazos: &[Trazo], ids: &[usize]) -> Result<String, String> {
        let l = self.lector.as_ref().map_err(|e| format!("No se pudo abrir el lector de letra: {e}"))?;
        let ts: Vec<Trazo> = ids.iter().map(|&i| trazos[i].clone()).collect();
        let clave = clave(&ts);
        if let Some(s) = self.leidas.lock().unwrap_or_else(|e| e.into_inner()).get(&clave) {
            return Ok(s.clone());
        }
        let s = l.leer_trazos(&ts).map_err(|e| e.to_string())?;
        self.leidas.lock().unwrap_or_else(|e| e.into_inner()).insert(clave, s.clone());
        Ok(s)
    }

    fn releer(&self, ts: &[Trazo]) -> Result<Vec<String>, String> {
        let l = self.lector.as_ref()?;
        let clave = clave(ts);
        if let Some(v) = self.otras.lock().unwrap_or_else(|e| e.into_inner()).get(&clave) {
            return Ok(v.clone());
        }
        let v = l.otras(ts).map_err(|e| e.to_string())?;
        self.otras.lock().unwrap_or_else(|e| e.into_inner()).insert(clave, v.clone());
        Ok(v)
    }
}

/// Lee las letras de unas moléculas. De cada grupo de trazos da sus lecturas, `[texto, seguridad]`.
pub fn quimica(app: &Nucleo, v: &Value) -> Res<Value> {
    let l = app.lector.as_ref().map_err(|e| format!("No se pudo abrir el lector de letra: {e}"))?;
    let mut salida = vec![];
    for g in v["grupos"].as_array().ok_or("Faltan los trazos")? {
        let ts: Vec<Trazo> = g.as_array().into_iter().flatten()
            .map(|p| p.as_array().into_iter().flatten().filter_map(|n| n.as_f64().map(|n| n as f32)).collect::<Vec<_>>().chunks_exact(2).map(|c| [c[0], c[1]]).collect())
            .filter(|t: &Trazo| !t.is_empty()).collect();
        if ts.is_empty() {
            salida.push(json!([]));
            continue;
        }
        let clave = clave(&ts);
        let hecha = app.letras.lock().unwrap_or_else(|e| e.into_inner()).get(&clave).cloned();
        salida.push(match hecha {
            Some(r) => r,
            None => {
                let r = json!(l.quimica(&ts)?);
                app.letras.lock().unwrap_or_else(|e| e.into_inner()).insert(clave, r.clone());
                r
            }
        });
    }
    Ok(json!({"grupos": salida}))
}

/// Un renglón ya mirado por el modo corrección. `trazos` va vacío si no hay duda de lo que pone.
struct Renglon {
    caja: tinta::Caja,
    paso: Paso,
    trazos: Vec<Trazo>,
}

/// El renglón que queda justo encima de `c`.
fn encima<'a>(v: &'a [Renglon], c: &tinta::Caja, h: f32) -> Option<&'a Renglon> {
    v.iter().filter(|r| {
        let hueco = c.y0 - r.caja.y1;
        r.caja.cy() < c.y0 && hueco < 2.0 * h.max(c.al().min(r.caja.al())) && r.caja.solape_x(c) > 0.3 * r.caja.an().min(c.an())
    }).max_by(|a, b| a.caja.y1.total_cmp(&b.caja.y1))
}

/// Compara un renglón con lo que debía dar. A mano, solo dice que algo está mal si al leerlo de otras maneras lo sigue estando.
fn corregir(app: &Nucleo, texto: &str, letra: bool, trazos: &[Trazo], env: &Entorno, aj: &Ajustes, arriba: Option<&Renglon>) -> Result<(Juicio, Paso), String> {
    let (j, paso) = mate::corregir::corregir(texto, letra, env, aj, arriba.map(|r| &r.paso));
    if !matches!(j, Juicio::Fallo(..) | Juicio::Nota(_)) {
        return Ok((j, paso));
    }
    let mira = |t: &str, p: Option<&Paso>| mate::corregir::corregir(t, letra, env, aj, p).0;
    let mut otros = vec![];
    if !trazos.is_empty() {
        otros.extend(app.releer(trazos)?.iter().map(|t| mira(t, arriba.map(|r| &r.paso))));
    }
    // Si el fallo depende del renglón de arriba, también puede ser ese el mal leído.
    if let Some(r) = arriba.filter(|r| !r.trazos.is_empty() && mira(texto, None) != j) {
        otros.extend(app.releer(&r.trazos)?.iter().map(|t| mira(texto, Some(&mate::corregir::corregir(t, true, env, aj, None).1))));
    }
    let de_acuerdo = otros.iter().filter(|o| **o == j).count();
    // Una integral es larga y casi nunca se lee cuatro veces igual: basta que una coincida y que las demás
    // tampoco cuadren con lo que debía salir.
    let sale = |o: &Juicio| if let Juicio::Fallo(_, Some(s)) = o { Some(s.clone()) } else { None };
    let (mismo, votos) = if texto.starts_with('∫') && de_acuerdo > 0 && sale(&j).is_some() {
        // Una relectura sin sentido no dice nada, ni a favor ni en contra.
        (otros.iter().filter(|o| sale(o) == sale(&j)).count(), otros.iter().filter(|o| !matches!(o, Juicio::NoSe | Juicio::Sigue)).count())
    } else {
        (de_acuerdo, otros.len())
    };
    let seguro = !otros.contains(&Juicio::Bien) && mismo * 3 >= votos * 2;
    Ok((if seguro { j } else { Juicio::Duda }, paso))
}

/// Lee una llave fila a fila, como «f(x)={2x-1,x≥2;4x+5,x<2}»: el modelo solo sabe leer renglones.
fn leer_llave(app: &Nucleo, trazos: &[Trazo], l: &tinta::Llave) -> Result<String, String> {
    let antes = if l.antes.is_empty() { "y=".into() } else { app.leer(trazos, &l.antes)? };
    let antes = if mate::es_cabecera(&antes) { antes } else { "f(x)=".into() };
    let mut filas = vec![];
    for f in &l.filas {
        let mut leida = None;
        for (e, c) in tinta::huecos(trazos, f).into_iter().take(3) {
            if let Some(c) = mate::condicion_a_mano(&app.leer(trazos, &c)?) {
                leida = Some(format!("{},{c}", app.leer(trazos, &tinta::sin_coma(trazos, &e))?));
                break;
            }
        }
        filas.push(match leida {
            Some(t) => t,
            None => app.leer(trazos, f)?,
        });
    }
    Ok(format!("{antes}{{{}}}", filas.join(";")))
}

/// Lee toda la pizarra de arriba a la izquierda a abajo a la derecha y la calcula.
pub fn hoja(app: &Nucleo, v: &Value) -> Res<Value> {
    let aj = ajustes(v);
    let entrada = v["trazos"].as_array().ok_or("Faltan los trazos")?;
    let mut ids = vec![];
    let mut trazos: Vec<Trazo> = vec![];
    for t in entrada {
        let p: Vec<f32> = t["p"].as_array().into_iter().flatten().filter_map(|n| n.as_f64().map(|n| n as f32)).filter(|n| n.is_finite()).collect();
        if p.len() >= 2 {
            ids.push(t["id"].as_str().unwrap_or(""));
            trazos.push(p.chunks_exact(2).map(|c| [c[0], c[1]]).collect());
        }
    }
    struct Linea<'a> {
        caja: tinta::Caja,
        grupo: Option<tinta::Grupo>,
        texto: Option<&'a Value>,
    }
    let mut ls: Vec<Linea> = tinta::agrupar(&trazos).into_iter().map(|g| Linea { caja: g.caja, grupo: Some(g), texto: None }).collect();
    for t in v["textos"].as_array().into_iter().flatten() {
        let n = |k: &str| t[k].as_f64().unwrap_or(0.0) as f32;
        ls.push(Linea { caja: tinta::Caja { x0: n("x"), y0: n("y"), x1: n("x") + n("w"), y1: n("y") + n("h") }, grupo: None, texto: Some(t) });
    }
    // Orden de lectura: por renglones, y dentro de cada uno de izquierda a derecha.
    ls.sort_by(|a, b| a.caja.y0.total_cmp(&b.caja.y0));
    let mut i = 0;
    while i < ls.len() {
        let medio = (ls[i].caja.y0 + ls[i].caja.y1) / 2.0;
        let f = i + ls[i..].iter().take_while(|l| l.caja.y0 < medio).count().max(1);
        ls[i..f].sort_by(|a, b| a.caja.x0.total_cmp(&b.caja.x0));
        i = f;
    }

    let cajas: Vec<_> = trazos.iter().map(tinta::Caja::de).collect();
    let altura = tinta::altura_tipica(&cajas);
    let corrige = v["corregir"].as_bool().unwrap_or(false);
    let mut renglones: Vec<Renglon> = vec![];
    let mut env = Entorno::default();
    let mut salida = vec![];
    for l in &ls {
        let mut r;
        let mut suyos: Vec<Trazo> = vec![];
        let mut segura = false;
        if let Some(t) = l.texto {
            r = mate::linea(t["texto"].as_str().unwrap_or(""), false, &mut env, &aj);
            r["ids"] = json!([t["id"]]);
            segura = true;
        } else if let Some(g) = &l.grupo {
            let mut nombres: Vec<&str> = g.trazos.iter().map(|&i| ids[i]).collect();
            nombres.sort_unstable();
            let correccion = v["correcciones"][nombres.join(",")].as_str();
            // Un dibujo grande o un garabato no es una cuenta.
            if correccion.is_none() && (g.trazos.len() < 2 || g.trazos.len() > 90) {
                continue;
            }
            if let (Some(filas), None) = (&g.filas, correccion) {
                let textos: Result<Vec<String>, String> =
                    filas.iter().map(|f| app.leer(&trazos, f)).collect();
                let t = textos?;
                r = match mate::vertical(&t, &aj) {
                    Ok(x) => json!({"tipo": "resultado", "vertical": true, "resultado": x, "texto": t.join("\n")}),
                    Err(_) => continue,
                };
            } else {
                let texto = match correccion {
                    Some(c) => c.to_string(),
                    None => match &g.llave {
                        Some(l) => leer_llave(app, &trazos, l)?,
                        None => app.leer(&trazos, &g.trazos)?,
                    },
                };
                suyos = g.trazos.iter().map(|&i| trazos[i].clone()).collect();
                let elegido = &v["apilado"];
                let filas = if g.llave.is_none() { tinta::combinatoria(&suyos) } else { None };
                let mut otro = env.clone();
                r = mate::linea(&texto, correccion.is_none(), &mut env, &aj);
                // «5 sobre 2» también es un vector: si las dos cosas tienen sentido, se pregunta una vez por pizarra.
                if filas.is_some() && correccion.is_none() && texto.contains("C(") && texto.ends_with('=') {
                    let vector = mate::en_vector(&texto);
                    let v = mate::linea(&vector, false, &mut otro, &aj);
                    if v["tipo"] == "resultado" {
                        let ambigua = r["tipo"] == "resultado";
                        match elegido.as_str() {
                            Some("combinatoria") if ambigua => {}
                            None if ambigua => r = json!({"tipo": "duda", "texto": texto}),
                            _ => (r, env) = (v, otro),
                        }
                        r["apilada"] = json!(ambigua);
                    }
                }
                // El alto de sus cifras: el de los paréntesis haría enorme el resultado.
                if let Some((v, _)) = &filas {
                    r["alto"] = json!(v.iter().flatten().flatten().map(|t| tinta::Caja::de(t).al()).fold(0.0, f32::max));
                }
                segura = correccion.is_some();
                if r["tipo"] == "nada" && !texto.contains('=') {
                    if corrige {
                        let paso = mate::corregir::corregir(&texto, true, &env, &aj, None).1;
                        renglones.push(Renglon { caja: l.caja, paso, trazos: if segura { vec![] } else { suyos } });
                    }
                    continue;
                }
                // Los signos del usuario, para escribir los resultados con su propia letra.
                let simples: Vec<char> = r["texto"].as_str().unwrap_or("").chars().collect();
                if !simples.iter().any(|c| "^_()√∫{".contains(*c) || c.is_alphabetic() && !"xyz".contains(*c)) {
                    let s = tinta::signos(&trazos, &g.trazos);
                    if s.len() == simples.len() {
                        r["signos"] = s.iter().zip(&simples)
                            .filter(|(_, c)| c.is_ascii_digit() || "-.".contains(**c))
                            .map(|(s, c)| json!([c, s.iter().map(|&i| ids[i]).collect::<Vec<_>>()])).collect();
                    }
                }
            }
            r["ids"] = json!(nombres);
            r["letra"] = json!(true);
        }
        else { continue }
        let c = l.caja;
        if corrige {
            let mut paso = Paso::default();
            let leido = segura || !suyos.is_empty();
            if segura {
                suyos.clear();
            }
            if leido && r["dudoso"].is_null() && r["tipo"] != "duda" {
                let j;
                (j, paso) = corregir(app, r["texto"].as_str().unwrap_or(""), r["letra"] == true, &suyos, &env, &aj, encima(&renglones, &c, altura))?;
                // Callar no es dar por bueno: si había una respuesta que mirar, se dice que no se pudo.
                let texto = r["texto"].as_str().unwrap_or("");
                let respuesta = texto.rsplit_once('=').is_some_and(|(_, d)| !d.trim().is_empty());
                if j == Juicio::Duda || j == Juicio::NoSe && respuesta && (texto.starts_with('∫') || r["tipo"] == "error") {
                    r["sin_revisar"] = json!(true);
                }
                if !matches!(j, Juicio::NoSe | Juicio::Duda) && r["tipo"] == "error" {
                    // «∫2x dx = x²+C» solo se entiende aquí.
                    r["tipo"] = json!("nada");
                    r["mensaje"] = Value::Null;
                }
                match j {
                    Juicio::Fallo(m, sale) => r["correccion"] = json!({"mensaje": m, "sale": sale}),
                    Juicio::Nota(m) => r["correccion"] = json!({"mensaje": m, "nota": true}),
                    _ => {}
                }
            }
            renglones.push(Renglon { caja: c, paso, trazos: suyos });
        }
        r["caja"] = json!([c.x0, c.y0, c.x1, c.y1]);
        salida.push(r);
    }
    Ok(json!({"lineas": salida, "altura": altura}))
}

#[cfg(test)]
mod pruebas {
    use super::*;

    fn leer_archivo(archivo: &str, sin: usize) -> Vec<Value> {
        let app = Nucleo::new(Lector::abrir("modelo".as_ref()).map_err(|e| e.to_string()));
        let trazos: Vec<Vec<f32>> = serde_json::from_slice(&std::fs::read(archivo).unwrap()).unwrap();
        let trazos: Vec<Value> = trazos[..trazos.len() - sin].iter().enumerate().map(|(i, p)| json!({"id": i.to_string(), "p": p})).collect();
        hoja(&app, &json!({"trazos": trazos, "textos": [], "correcciones": {}})).unwrap()["lineas"].as_array().unwrap().clone()
    }

    /// Una pizarra de verdad, escrita con la Wacom, de los trazos a las ecuaciones.
    #[test]
    #[ignore = "necesita el modelo descargado"]
    fn banco_real() {
        let r = leer_archivo("pruebas/real.json", 0);
        let textos: Vec<&str> = r.iter().filter_map(|l| l["texto"].as_str()).collect();
        assert_eq!(textos, ["3+2=", "y=x^(2)-2x", "y=e^(ax)-4", "f(x)={2x-1,x≥2;4x+5,x<2}"]);
    }

    /// La misma integral según se escribe: sin el cuadrado, con él y con «=».
    #[test]
    #[ignore = "necesita el modelo descargado"]
    fn banco_integral() {
        for (sin, texto, resultado) in [(3, "∫_3^(5)(2x^(2)-3x)dx", None), (2, "∫_3^(5)(2x^(2)-3x)^(2)dx", None), (0, "∫_3^(5)(2x^(2)-3x)^(2)dx=", Some("967.6"))] {
            let r = leer_archivo("pruebas/real_integral.json", sin);
            assert_eq!((r.len(), r[0]["texto"].as_str(), r[0]["resultado"].as_str()), (1, Some(texto), resultado));
        }
    }

    /// Una integral pequeña y una función escrita al doble de tamaño, tal como las escribió el usuario.
    #[test]
    #[ignore = "necesita el modelo descargado"]
    fn banco_tamanos() {
        let r = leer_archivo("pruebas/real_tamanos.json", 0);
        let v: Vec<_> = r.iter().map(|l| (l["texto"].as_str().unwrap(), l["resultado"].as_str(), l["par"].to_string())).collect();
        assert_eq!(v, [("∫_3^(5)ln(2+x^(2))dx=", Some("5.75181525"), "[]".to_string()), ("y=2^(ax)-3x", None, "[\"a\"]".to_string())]);
    }

    /// Barras de valor absoluto y una «d» que empieza por el palo.
    #[test]
    #[ignore = "necesita el modelo descargado"]
    fn banco_absoluto() {
        let r = leer_archivo("pruebas/real_absoluto.json", 0);
        let v: Vec<_> = r.iter().map(|l| (l["texto"].as_str().unwrap(), l["resultado"].as_str())).collect();
        assert_eq!(v, [("∫_0^(2pi)|cos(3x)|dx=", Some("4"))]);
    }

    /// Un ∞ de verdad, que el lector tomaba por π.
    #[test]
    #[ignore = "necesita el modelo descargado"]
    fn banco_infinito() {
        let r = leer_archivo("pruebas/real_infinito.json", 0);
        let v: Vec<_> = r.iter().map(|l| (l["texto"].as_str().unwrap(), l["resultado"].as_str())).collect();
        assert_eq!(v, [("∫_0^(∞)(2-3e^(-x))dx=", Some("∞ (diverge)"))]);
    }

    /// «(÷2)» al final de una ecuación es una nota, no «por -2».
    #[test]
    #[ignore = "necesita el modelo descargado"]
    fn banco_division() {
        let r = leer_archivo("pruebas/real_division.json", 0);
        let v: Vec<_> = r.iter().map(|l| (l["texto"].as_str().unwrap(), l["resultado"].as_str())).collect();
        assert_eq!(v, [("0=2x^(2)-4x-4(÷2)", Some("x₁ = -0.7320508076,  x₂ = 2.732050808"))]);
    }

    /// Integrales compuestas con los trazos del usuario y los límites en distintos sitios.
    #[test]
    #[ignore = "necesita el modelo descargado"]
    fn banco_integrales() {
        medir_hoja("pruebas/integrales.json", 85);
    }

    /// Lo mismo con barras de valor absoluto, en integrales y en funciones.
    #[test]
    #[ignore = "necesita el modelo descargado"]
    fn banco_absolutos() {
        medir_hoja("pruebas/absolutos.json", 85);
    }

    /// Derivadas, ecuaciones e integrales hasta el infinito.
    #[test]
    #[ignore = "necesita el modelo descargado"]
    fn banco_calculo() {
        medir_hoja("pruebas/calculo.json", 85);
    }

    /// Fracciones con letras y con «=» al final: detrás el modelo se inventaba otra. `node pruebas/genera.js fracciones`
    #[test]
    #[ignore = "necesita el modelo descargado"]
    fn banco_fracciones() {
        medir_hoja("pruebas/fracciones.json", 100);
    }

    /// Factorial y combinatoria en sus cuatro escrituras, por el resultado. `node pruebas/genera.js combinatoria`
    #[test]
    #[ignore = "necesita el modelo descargado"]
    fn banco_combinatoria() {
        medir_hoja("pruebas/combinatoria.json", 85);
    }

    /// Cuentas escritas a mano de verdad, y otras compuestas con sus mismos trazos.
    #[test]
    #[ignore = "necesita el modelo descargado"]
    fn banco_propio() {
        medir_hoja("pruebas/propio_real.json", 100);
        medir_hoja("pruebas/propio.json", 75);
    }

    fn medir_hoja(archivo: &str, minimo: usize) {
        let app = Nucleo::new(Lector::abrir("modelo".as_ref()).map_err(|e| e.to_string()));
        let casos: Vec<Value> = serde_json::from_slice(&std::fs::read(archivo).unwrap()).unwrap();
        // Entre varios hilos: uno solo tarda minutos.
        let bien: usize = std::thread::scope(|s| {
            let hilos: Vec<_> = casos.chunks(casos.len().div_ceil(6)).map(|v| s.spawn(|| v.iter().filter(|c| acierta(&app, c)).count())).collect();
            hilos.into_iter().map(|h| h.join().unwrap()).sum()
        });
        println!("{archivo}: {bien} de {}", casos.len());
        assert!(bien * 100 >= casos.len() * minimo);
    }

    fn acierta(app: &Nucleo, c: &Value) -> bool {
        let trazos: Vec<Value> = c["p"].as_array().unwrap().iter().enumerate().map(|(i, p)| json!({"id": i.to_string(), "p": p})).collect();
        let r = hoja(app, &json!({"trazos": trazos, "apilado": "combinatoria"})).unwrap();
        let campo = |k: &str| r["lineas"].as_array().unwrap().iter().filter_map(|l| l[k].as_str().map(String::from)).collect::<Vec<_>>();
        let leido = campo("texto");
        // Donde una cuenta se escribe de varias maneras cuenta el resultado, no el texto.
        if c["v"].as_str().map_or_else(|| leido == [c["t"].as_str().unwrap()], |v| campo("resultado") == [v]) {
            return true;
        }
        println!("{} -> {leido:?}", c["t"]);
        false
    }
}
