//! Reconocedor de letra: de trazos a LaTeX, sin salir del equipo.
use crate::{mate, tinta};
use std::error::Error;
#[cfg(not(target_arch = "wasm32"))]
use {rten::Model, rten_tensor::prelude::*, rten_tensor::NdTensor, std::path::Path};
#[cfg(target_arch = "wasm32")]
use {std::collections::HashMap, std::sync::Mutex};

pub const LADO: usize = 384;
const INICIO: i32 = 1;
const FIN: i32 = 2;
const MAX_SIMBOLOS: usize = 120;

pub type Trazo = Vec<[f32; 2]>;

#[cfg(not(target_arch = "wasm32"))]
pub struct Motor {
    encoder: Model,
    decoder: Model,
}

/// En el navegador el modelo lo ejecuta la página, que no puede esperar dentro de una llamada: si falta una
/// imagen se deja aquí y se abandona la lectura; cuando está leída, se empieza otra vez y ya se encuentra.
#[cfg(target_arch = "wasm32")]
#[derive(Default)]
pub struct Motor {
    hechas: Mutex<HashMap<u64, (String, f32)>>,
    falta: Mutex<Option<Pendiente>>,
}

#[cfg(target_arch = "wasm32")]
struct Pendiente {
    clave: u64,
    gris: Vec<f32>,
    quimica: bool,
    ids: Vec<i32>,
    seguridad: f32,
}

pub struct Lector {
    motor: Motor,
    simbolos: Vec<String>,
    permitido: Vec<Uso>,
    pena: Vec<f32>,
}

#[derive(Clone, Copy, PartialEq)]
enum Uso {
    Nunca,
    Suelto,
    TrasBarra,
}

/// Órdenes LaTeX que la calculadora entiende. Limitar el modelo a ellas evita
/// que lea tipografías y símbolos decorativos donde hay letras y números.
const ORDENES: &[&str] = &[
    "frac", "sqrt", "times", "cdot", "div", "pi", "sin", "cos", "tan", "arcsin", "arccos", "arctan",
    "sinh", "cosh", "tanh", "ln", "log", "exp", "circ", "left", "right",
    "operatorname", "%", "binom", "int", "infty", "prime", "leq", "geq", "le", "ge",
];

/// Lo que se escribe en los átomos de una molécula. Al leerla, el modelo solo puede elegir entre esto.
const LETREROS: &[&str] = &[
    "H", "C", "N", "O", "S", "P", "F", "I", "Cl", "Br", "B", "Si", "Na", "K", "Li", "Mg", "R",
    "CH", "HC", "CH2", "H2C", "CH3", "H3C", "NH", "HN", "NH2", "H2N", "NH3", "H3N", "OH", "HO", "OH2", "H2O", "SH", "HS", "PH2",
    "COOH", "HOOC", "CO2H", "HO2C", "CHO", "OHC", "CO", "CN", "NC", "NO", "NO2", "O2N", "SO3H", "HO3S", "SO2", "COO", "OOC", "CO2",
    "OCH3", "H3CO", "CH2OH", "HOCH2", "CH2CH3", "CH3CH2", "H3CCH2", "C2H5", "OCH2CH3", "OC2H5", "COOCH3", "CO2CH3", "COCH3", "OCOCH3", "CONH2",
    "NHCH3", "NCH3", "CH2NH2", "CF3", "CCl3", "CH2Cl", "CH2Br", "COCl", "ONa", "MgBr", "MgCl", "Me", "Et", "Ph", "OMe", "OEt",
];

/// Si `s`, escrito en LaTeX, puede empezar (o, con `fin`, ser) uno de los letreros.
fn letrero(s: &str, fin: bool) -> bool {
    let c: Vec<char> = s.chars().filter(|c| !c.is_whitespace()).collect();
    // «_» solo va tras una letra, y las llaves, tras él.
    let bien = c.iter().enumerate().all(|(i, &x)| match x {
        '_' => i > 0 && c[i - 1].is_ascii_alphabetic(),
        '{' => i > 0 && c[i - 1] == '_',
        '}' => i > 0 && c[i - 1].is_ascii_digit() && c[..i].contains(&'{'),
        _ => true,
    }) && !(fin && c.last() == Some(&'_'));
    let t: String = c.into_iter().filter(|c| !"_{}".contains(*c)).collect();
    bien && LETREROS.iter().any(|l| if fin { *l == t } else { l.starts_with(&t) })
}

fn uso(s: &str) -> Uso {
    let t = s.trim();
    if ORDENES.contains(&t) && t != "%" && !s.starts_with(' ') {
        return Uso::TrasBarra;
    }
    let simple = t.chars().all(|c| c.is_ascii_digit())
        || (t.chars().count() == 1 && t.chars().all(|c| c.is_ascii_alphanumeric() || "+-*/=.,()[]{}^_|!%<>\\'".contains(c)));
    if !t.is_empty() && simple || t == "\\%" || t == "\\," {
        Uso::Suelto
    } else {
        Uso::Nunca
    }
}

/// Maneras de dibujar la letra: grosor, margen y proporción. El modelo falla en sitios distintos con cada una.
const ENCUADRES: [(f32, f32, f32); 5] = [(0.008, 0.5, 5.0), (0.01, 0.3, 4.0), (0.012, 0.8, 5.0), (0.012, 0.5, 8.0), (0.015, 1.2, 6.0)];

impl Lector {
    #[cfg(not(target_arch = "wasm32"))]
    pub fn abrir(dir: &Path) -> Result<Self, Box<dyn Error>> {
        let modelo = |f| Model::load_file(dir.join(f));
        Self::con(&std::fs::read(dir.join("tokenizer.json"))?, Motor { encoder: modelo("encoder_model.onnx")?, decoder: modelo("decoder_model.onnx")? })
    }

    pub fn con(vocabulario: &[u8], motor: Motor) -> Result<Self, Box<dyn Error>> {
        let tok: serde_json::Value = serde_json::from_slice(vocabulario)?;
        let vocab = tok["model"]["vocab"].as_object().ok_or("tokenizer.json sin vocabulario")?;
        let mut simbolos = vec![String::new(); vocab.len()];
        for (s, id) in vocab {
            let id = id.as_u64().ok_or("identificador inválido")? as usize;
            // El vocabulario marca los espacios con Ġ; los 5 primeros son de control.
            if id >= 5 && id < simbolos.len() {
                simbolos[id] = s.replace('Ġ', " ").replace('Ċ', " ");
            }
        }
        Ok(Self {
            motor,
            permitido: simbolos.iter().map(|s| uso(s)).collect(),
            // Letras que casi siempre son una cifra mal leída, y mayúsculas, raras en una cuenta.
            pena: simbolos
                .iter()
                .map(|s| match s.trim() {
                    "O" | "l" | "I" | "|" | "o" => 4.0,
                    "circ" => 2.0,
                    // La de combinatoria.
                    "C" => 0.5,
                    t if t.len() == 1 && t.chars().all(|c| c.is_ascii_uppercase()) => 2.0,
                    _ => 0.0,
                })
                .collect(),
            simbolos,
        })
    }

    /// El símbolo que sigue a `ids` según el modelo, y el logaritmo de su probabilidad.
    fn siguiente(&self, ids: &[i32], logits: &[f32], quimica: bool) -> Result<(i32, f32), Box<dyn Error>> {
        let previo = self.simbolos[ids[ids.len() - 1] as usize].trim();
        let toca = if previo == "\\" { Uso::TrasBarra } else { Uso::Suelto };
        let hasta: String = if quimica { ids[1..].iter().map(|&i| self.simbolos[i as usize].as_str()).collect() } else { String::new() };
        let sig = (0..logits.len().min(self.permitido.len()))
            .filter(|&i| {
                if quimica {
                    return if i as i32 == FIN { letrero(&hasta, true) } else { !self.simbolos[i].trim().is_empty() && letrero(&(hasta.clone() + &self.simbolos[i]), false) };
                }
                i as i32 == FIN && toca == Uso::Suelto
                    || self.permitido[i] == toca
                        // Un "=" nunca abre un exponente ni un subíndice.
                        && !(previo == "{" && self.simbolos[i].trim() == "=")
            })
            .map(|i| (i, logits[i] - if quimica { 0.0 } else { self.pena[i] }))
            .max_by(|a, b| a.1.total_cmp(&b.1))
            .map(|x| x.0)
            .ok_or("el modelo no devolvió nada")?;
        let max = logits.iter().copied().fold(f32::MIN, f32::max);
        let suma: f32 = logits.iter().map(|l| (l - max).exp()).sum();
        Ok((sig as i32, (logits[sig] - max) - suma.ln()))
    }

    /// El LaTeX de los símbolos y su seguridad media (0 a 1).
    fn leido(&self, ids: &[i32], seguridad: f32) -> (String, f32) {
        let latex = ids[1..].iter().map(|&i| self.simbolos[i as usize].as_str()).collect();
        (latex, (seguridad / ids.len() as f32).exp())
    }

    /// `gris`: LADO x LADO, 0 = tinta, 1 = papel. Devuelve el LaTeX y su seguridad media (0 a 1).
    #[cfg(not(target_arch = "wasm32"))]
    fn leer_imagen(&self, gris: &[f32], quimica: bool) -> Result<(String, f32), Box<dyn Error>> {
        let Motor { encoder, decoder } = &self.motor;
        let img = NdTensor::<f32, 4>::from_fn([1, 3, LADO, LADO], |[_, _, y, x]| {
            gris[y * LADO + x] * 2.0 - 1.0
        });
        let estados: NdTensor<f32, 3> = encoder.run_one(img.view().into(), None)?.try_into()?;
        let n_ids = decoder.node_id("input_ids")?;
        let n_est = decoder.node_id("encoder_hidden_states")?;
        let salida = decoder.node_id("logits")?;
        let mut ids = vec![INICIO];
        let mut seguridad = 0.0;
        while ids.len() < MAX_SIMBOLOS {
            let entrada = NdTensor::from_data([1, ids.len()], ids.clone());
            let [logits] = decoder.run_n(
                vec![(n_ids, entrada.view().into()), (n_est, estados.view().into())],
                [salida],
                None,
            )?;
            let logits: NdTensor<f32, 3> = logits.try_into()?;
            let ult: Vec<f32> = logits.slice((0, logits.size(1) - 1)).iter().copied().collect();
            let (sig, p) = self.siguiente(&ids, &ult, quimica)?;
            seguridad += p;
            if sig == FIN {
                break;
            }
            ids.push(sig);
        }
        Ok(self.leido(&ids, seguridad))
    }

    #[cfg(target_arch = "wasm32")]
    fn leer_imagen(&self, gris: &[f32], quimica: bool) -> Result<(String, f32), Box<dyn Error>> {
        use std::hash::{DefaultHasher, Hasher};
        let mut h = DefaultHasher::new();
        gris.iter().for_each(|p| h.write_u32(p.to_bits()));
        h.write_u8(quimica as u8);
        let clave = h.finish();
        if let Some(r) = self.motor.hechas.lock().unwrap().get(&clave) {
            return Ok(r.clone());
        }
        *self.motor.falta.lock().unwrap() = Some(Pendiente { clave, gris: gris.to_vec(), quimica, ids: vec![INICIO], seguridad: 0.0 });
        Err("falta leer una imagen".into())
    }

    /// La imagen que la página tiene que pasar por el modelo, si quedó alguna.
    #[cfg(target_arch = "wasm32")]
    pub fn falta(&self) -> Option<Vec<f32>> {
        self.motor.falta.lock().unwrap().as_ref().map(|p| p.gris.clone())
    }

    /// Avanza un símbolo con lo que dijo el modelo. `None`: la imagen ya está leída.
    #[cfg(target_arch = "wasm32")]
    pub fn paso(&self, logits: &[f32]) -> Result<Option<i32>, Box<dyn Error>> {
        let mut falta = self.motor.falta.lock().unwrap();
        let p = falta.as_mut().ok_or("no hay ninguna imagen pendiente")?;
        let (sig, s) = self.siguiente(&p.ids, logits, p.quimica)?;
        p.seguridad += s;
        if sig != FIN {
            p.ids.push(sig);
            if p.ids.len() < MAX_SIMBOLOS {
                return Ok(Some(sig));
            }
        }
        let p = falta.take().unwrap();
        self.motor.hechas.lock().unwrap().insert(p.clave, self.leido(&p.ids, p.seguridad));
        Ok(None)
    }

    /// Lee los trazos de una línea y devuelve texto corriente.
    ///
    /// El modelo falla en sitios distintos según el grosor y el encuadre, así que cuando
    /// duda se compara la lectura con otras y con lo que se ve en el papel.
    pub fn leer_trazos(&self, trazos: &[Trazo]) -> Result<String, Box<dyn Error>> {
        let s = mate::repasar_puntos(&self.leer(trazos)?.0, &tinta::puntos(trazos));
        if let Some(t) = self.repasar_ncr(trazos, &s)? {
            return Ok(t);
        }
        if let Some(resto) = tinta::division_anotada(trazos) {
            // El número se lee mejor en su línea que suelto.
            let n = s.strip_suffix(')').and_then(|t| t.rsplit_once('(')).map_or("", |p| p.1.trim_start_matches(['-', '÷', '/', '*', '+']));
            return Ok(format!("{}(÷{n})", self.leer_trazos(&resto)?));
        }
        // Un solo trazo, como el 2 de «f(2)», se confunde con π: se mira aparte.
        if let Some(p) = tinta::parentesis(trazos).filter(|p| p.dentro.len() == 1 && s.matches("(pi)").count() == 1) {
            let sola = self.suelto(&p.dentro)?;
            if !sola.is_empty() {
                return Ok(s.replace("(pi)", &format!("({sola})")));
            }
        }
        Ok(s)
    }

    /// En «5C3=» el modelo duda con las cifras: se lee cada número por su lado.
    fn repasar_ncr(&self, trazos: &[Trazo], s: &str) -> Result<Option<String>, Box<dyn Error>> {
        let Some((n, k)) = s.strip_suffix('=').and_then(|s| s.split_once(['C', 'c'])) else { return Ok(None) };
        let (n, k) = (mate::cifras(n), mate::cifras(k.trim_start_matches('_').trim_matches(['(', ')'])));
        let signos = tinta::signos(trazos, &(0..trazos.len()).collect::<Vec<_>>());
        if [&n, &k].iter().any(|t| t.is_empty() || !t.bytes().all(|b| b.is_ascii_digit())) || signos.len() != n.len() + k.len() + 2 {
            return Ok(None);
        }
        let lee = |v: &[Vec<usize>]| self.numero_suelto(&v.iter().flatten().map(|&i| trazos[i].clone()).collect::<Vec<_>>());
        let (a, b) = (lee(&signos[..n.len()])?, lee(&signos[n.len() + 1..signos.len() - 1])?);
        Ok([&a, &b].iter().all(|t| !t.is_empty() && t.bytes().all(|b| b.is_ascii_digit())).then(|| format!("{a}C{b}=")))
    }

    /// Lee aparte lo de dentro de un paréntesis alto, que el modelo confunde si toca a sus vecinos.
    fn por_piezas(&self, trazos: &[Trazo]) -> Result<Option<String>, Box<dyn Error>> {
        let Some(p) = tinta::parentesis(trazos) else { return Ok(None) };
        let (dentro, seguro) = self.leer(&p.dentro)?;
        if !seguro {
            return Ok(None);
        }
        let (resto, seguro) = self.leer(&p.resto)?;
        // shortcut: si fuera del paréntesis hay otra «a» no se sabe cuál es cuál; haría falta otra letra de relleno.
        let texto = resto.replacen('a', &format!("({dentro})"), 1);
        Ok((seguro && resto.matches('a').count() == 1 && mate::sensato(&texto)).then_some(texto))
    }

    /// «n sobre k» entre paréntesis: cada número se lee por su lado, porque el modelo ve una fracción.
    fn por_combinatoria(&self, trazos: &[Trazo]) -> Result<Option<String>, Box<dyn Error>> {
        let (mut resto, mut detras, mut pares) = (trazos.to_vec(), None, vec![]);
        while let Some((v, r)) = tinta::combinatoria(&resto) {
            let mut t = String::new();
            for [n, k] in v {
                t += &format!("C({},{})", self.numero_suelto(&n)?, self.numero_suelto(&k)?);
            }
            pares.push(t);
            detras = r.detras;
            resto = r.resto;
        }
        if pares.is_empty() {
            return Ok(None);
        }
        // Lo que multiplica se lee mejor suelto que tras la «a», que con un número detrás parece un logaritmo.
        if let Some(t) = detras.filter(|_| pares.len() == 1) {
            if t.len() == 2 && tinta::tiene_igual(&t) {
                return Ok(Some(pares.remove(0) + "="));
            }
            if let Some(t) = tinta::sin_punto(&t) {
                // Entre números, una «z» suelta es un 2.
                let s = self.leer(&tinta::acercar_exponentes(&t))?.0;
                let s = if s.contains(['x', 'y']) { s } else { s.replace('z', "2") };
                return Ok(Some(format!("{}*{s}", pares[0])));
            }
        }
        // shortcut: con otra «a» en la línea no se sabe cuál es cuál, como en `por_piezas`.
        let leido = self.leer(&resto)?.0;
        let trozos: Vec<&str> = leido.split('a').collect();
        if trozos.len() != pares.len() + 1 {
            return Ok(None);
        }
        let texto = trozos[0].to_string() + &pares.iter().zip(&trozos[1..]).map(|(p, t)| format!("{p}{t}")).collect::<String>();
        Ok(mate::sensato(&texto).then_some(texto))
    }

    /// Una fila de una combinatoria. Si salen más o menos signos que en el papel, se mira de otra manera.
    fn numero_suelto(&self, t: &[Trazo]) -> Result<String, Box<dyn Error>> {
        let signos = tinta::signos(t, &(0..t.len()).collect::<Vec<_>>());
        // El modelo toma «11» por «1n» o por ππ: el 1 y el 0 se conocen por su forma y se lee solo lo demás.
        let formas: Vec<Option<&str>> = signos.iter().map(|s| match &s[..] {
            [i] if tinta::es_uno(&t[*i]) => Some("1"),
            [i] if tinta::es_cero(&t[*i]) => Some("0"),
            _ => None,
        }).collect();
        if formas.iter().any(Option::is_some) {
            let mut o = String::new();
            for v in (0..signos.len()).collect::<Vec<_>>().chunk_by(|&a, &b| formas[a] == formas[b]) {
                if let Some(s) = formas[v[0]] {
                    o += &s.repeat(v.len());
                } else {
                    let resto: Vec<Trazo> = v.iter().flat_map(|&i| &signos[i]).map(|&i| t[i].clone()).collect();
                    o += &self.numero_entero(&resto, v.len())?;
                }
            }
            return Ok(o);
        }
        self.numero_entero(t, signos.len())
    }

    fn numero_entero(&self, t: &[Trazo], n: usize) -> Result<String, Box<dyn Error>> {
        let mut mejor = (String::new(), 0.0);
        for (radio, margen, ancho) in ENCUADRES {
            let (latex, seguridad) = self.leer_imagen(&dibujar(&tinta::con_prefijo(t), radio, margen, ancho), false)?;
            let leido = mate::latex_a_texto(&latex);
            // Aquí no hay divisiones: «/» es un 1 inclinado.
            let s = mate::cifras(leido.split_once('=').map_or("", |p| p.1)).replace('/', "1");
            let cuadra = s.chars().count() == n && s.chars().all(|c| c.is_alphanumeric() || "+-".contains(c));
            // Lo que no cuadra con el papel solo vale si no hay otra cosa.
            let puntos = if cuadra { 1.0 + seguridad } else { seguridad * 0.5 };
            if puntos > mejor.1 {
                mejor = (s, puntos);
            }
            if mejor.1 > 1.85 {
                break;
            }
        }
        Ok(mejor.0)
    }

    /// Una letra suelta se lee mejor como «x=3».
    fn suelto(&self, t: &[Trazo]) -> Result<String, Box<dyn Error>> {
        let (radio, margen, ancho) = ENCUADRES[0];
        let s = mate::latex_a_texto(&self.leer_imagen(&dibujar(&tinta::con_prefijo(t), radio, margen, ancho), false)?.0);
        Ok(s.split_once('=').map_or(String::new(), |p| p.1.to_string()))
    }

    /// Una integral tiene una forma fija: se lee entera con un «dx» limpio y se repasan sus piezas por separado.
    fn por_integral(&self, trazos: &[Trazo]) -> Result<Option<String>, Box<dyn Error>> {
        let Some(p) = tinta::integral(trazos) else { return Ok(None) };
        let Some((funcion, c)) = tinta::cierre(&p.cuerpo) else { return Ok(None) };
        let limpia = tinta::con_dx(&[&[p.signo.clone()][..], &p.arriba, &p.abajo, &funcion].concat());
        let mut mejor: Option<((String, String, String), f32)> = None;
        // El último, más estrecho, es para integrales cortas.
        for (radio, margen, ancho) in [ENCUADRES[0], ENCUADRES[1], (0.01, 0.2, 2.5)] {
            let (latex, seguridad) = self.leer_imagen(&dibujar(&limpia, radio, margen, ancho), false)?;
            let Some((a, b, f)) = mate::partir_integral(&mate::arreglar(&mate::latex_a_texto(&latex))) else { continue };
            // Sin ninguna x, lo más probable es que se haya leído como otra cosa.
            let seguridad = if f.contains('x') { seguridad } else { seguridad - 0.2 };
            if mate::sensato(&f) && mejor.as_ref().is_none_or(|m| seguridad > m.1) {
                mejor = Some(((a, b, f), seguridad));
            }
            if seguridad > 0.93 && mejor.as_ref().is_some_and(|m| m.1 == seguridad) {
                break;
            }
        }
        let Some(((a, b, mut f), _)) = mejor else { return Ok(None) };
        if let Some(q) = tinta::parentesis(&funcion) {
            let (dentro, seguro) = self.leer(&q.dentro)?;
            if seguro {
                f = mate::repasar_parentesis(&f, &dentro);
            }
        }
        let limite = |t: &[Trazo], leido: String| -> Result<String, Box<dyn Error>> {
            // El lector toma el ∞ por π o por dos ceros; su forma no engaña.
            if let Some(s) = tinta::infinito(t) {
                return Ok(s.into());
            }
            let s = mate::cifras(&self.suelto(t)?);
            Ok(if s.len() == 1 && s.as_bytes()[0].is_ascii_digit() { s } else { mate::cifras(&leido) })
        };
        let (a, b) = (limite(&p.abajo, a)?, limite(&p.arriba, b)?);
        let var = match mate::variable(&f) {
            Some(v) => v,
            None => self.suelto(&c.dx)?.chars().last().filter(|v| f.contains(*v)).unwrap_or('x'),
        };
        let a = if a.chars().count() == 1 { a } else { format!("({a})") };
        let texto = format!("∫_{a}^({b}){f}d{var}{}", if c.igual { "=" } else { "" });
        Ok(mate::sensato(&texto).then_some(texto))
    }

    /// Una sola lectura con uno de los encuadres. `ultimo`: cuántos «=» hay, si la línea acaba en uno.
    fn una(&self, trazos: &[Trazo], (radio, margen, ancho): (f32, f32, f32), ultimo: Option<usize>) -> Result<(String, f32), Box<dyn Error>> {
        let (latex, seguridad) = self.leer_imagen(&dibujar(trazos, radio, margen, ancho), false)?;
        let mut texto = mate::arreglar(&mate::combinatoria_a_mano(&mate::latex_a_texto(&latex)));
        // Con fracciones, el modelo a veces sigue escribiendo tras el último «=», donde el papel está vacío.
        if let Some((k, _)) = ultimo.and_then(|n| texto.match_indices('=').nth(n - 1)) {
            texto.truncate(k + 1);
        }
        Ok((texto, seguridad))
    }

    /// Las letras de una molécula, como «CH_{3}» u «OH», leídas de varias maneras y con su seguridad: quien sabe de química elige.
    pub fn quimica(&self, trazos: &[Trazo]) -> Result<Vec<(String, f32)>, Box<dyn Error>> {
        let mut v = vec![];
        for (r, m, a) in [ENCUADRES[0], ENCUADRES[2], ENCUADRES[4]] {
            v.push(self.leer_imagen(&dibujar(trazos, r, m, a), true)?);
            if v[v.len() - 1].1 > 0.9 {
                break;
            }
        }
        Ok(v)
    }

    /// La misma línea leída de otras tres maneras: si no coinciden, no se sabe qué pone.
    pub fn otras(&self, trazos: &[Trazo]) -> Result<Vec<String>, Box<dyn Error>> {
        let barras = tinta::barras(trazos);
        let (t, ultimo, puntos) = (barras.as_deref().unwrap_or(trazos), tinta::acaba_en_igual(trazos), tinta::puntos(trazos));
        ENCUADRES[1..4].iter().map(|e| {
            let s = self.una(t, *e, ultimo)?.0;
            Ok(mate::repasar_puntos(&if barras.is_some() { s.replace(['[', ']'], "|") } else { s }, &puntos))
        }).collect()
    }

    /// El texto y si la lectura es de fiar.
    fn leer(&self, trazos: &[Trazo]) -> Result<(String, bool), Box<dyn Error>> {
        if let Some(t) = tinta::barras(trazos) {
            let (s, seguro) = self.leer(&t)?;
            if s.contains('[') && s.matches('[').count() == s.matches(']').count() {
                return Ok((s.replace(['[', ']'], "|"), seguro));
            }
        }
        if let Some(t) = self.por_integral(trazos)? {
            return Ok((t, true));
        }
        if let Some(t) = self.por_combinatoria(trazos)? {
            return Ok((t, true));
        }
        if let Some(t) = self.por_piezas(trazos)? {
            return Ok((t, true));
        }
        let ids: Vec<usize> = (0..trazos.len()).collect();
        let signos = tinta::signos(trazos, &ids).len() as f32;
        let igual = tinta::tiene_igual(trazos);
        let ultimo = tinta::acaba_en_igual(trazos);
        let integral = tinta::integral(trazos).is_some();
        let factoriales = tinta::factoriales(trazos);
        let mut votos: Vec<(String, f32)> = vec![];
        for (n, encuadre) in ENCUADRES.into_iter().enumerate() {
            // El encuadre estrecho lee mejor las integrales y peor lo demás.
            if n == 1 && !votos[0].0.contains('∫') {
                continue;
            }
            let (texto, seguridad) = self.una(trazos, encuadre, ultimo)?;
            let sensato = mate::sensato(&texto) && texto.matches('!').count() >= factoriales && (!integral || texto.starts_with('∫')) && (texto.contains('=') == igual || texto.contains(['≤', '≥']));
            // Los paréntesis que añade la conversión y los signos partidos no cuentan como diferencia.
            let largo = texto.chars().filter(|c| !"()^".contains(*c)).count() as f32;
            let parentesis = texto.chars().filter(|c| "()".contains(*c)).count() as f32;
            // Si hay más signos en el papel que en lo leído, se ha saltado alguno.
            if n < 2 && sensato && seguridad > 0.93 && signos <= largo + parentesis {
                return Ok((texto, true));
            }
            let puntos = seguridad + sensato as u8 as f32 - 0.08 * (largo - signos).abs().min(8.0);
            match votos.iter_mut().find(|v| v.0 == texto) {
                Some(v) => v.1 = v.1.max(puntos) + 0.4,
                None => votos.push((texto, puntos)),
            }
        }
        votos.sort_by(|a, b| b.1.total_cmp(&a.1));
        Ok((votos.swap_remove(0).0, false))
    }
}

/// Dibuja los trazos estirados a un cuadrado, igual que el modelo vio sus imágenes al entrenar.
///
/// `radio` y `margen` son fracciones del alto; `ancho` es la proporción mínima.
fn dibujar(trazos: &[Trazo], radio: f32, margen: f32, ancho: f32) -> Vec<f32> {
    let (mut x0, mut y0, mut x1, mut y1) = (f32::MAX, f32::MAX, f32::MIN, f32::MIN);
    for p in trazos.iter().flatten() {
        x0 = x0.min(p[0]);
        y0 = y0.min(p[1]);
        x1 = x1.max(p[0]);
        y1 = y1.max(p[1]);
    }
    let mut gris = vec![1.0f32; LADO * LADO];
    if x0 > x1 {
        return gris;
    }
    let alto = (y1 - y0).max((x1 - x0) * 0.12).max(8.0);
    let margen = alto * margen;
    let (cx, cy) = ((x0 + x1) / 2.0, (y0 + y1) / 2.0);
    let ancho = ((x1 - x0) + 2.0 * margen).max(alto * ancho);
    let alto = alto + 2.0 * margen;
    let (ox, oy) = (cx - ancho / 2.0, cy - alto / 2.0);
    let (px, py) = (ancho / LADO as f32, alto / LADO as f32);
    let radio = alto * radio;
    let borde = px.max(py) * 0.5;
    for t in trazos {
        for i in 0..t.len() {
            let (a, b) = (t[i], t[(i + 1).min(t.len() - 1)]);
            let r = radio + borde;
            let ix = |v: f32| ((v - ox) / px).clamp(0.0, (LADO - 1) as f32) as usize;
            let iy = |v: f32| ((v - oy) / py).clamp(0.0, (LADO - 1) as f32) as usize;
            for y in iy(a[1].min(b[1]) - r)..=iy(a[1].max(b[1]) + r) {
                for x in ix(a[0].min(b[0]) - r)..=ix(a[0].max(b[0]) + r) {
                    let p = [ox + (x as f32 + 0.5) * px, oy + (y as f32 + 0.5) * py];
                    let (dx, dy) = (b[0] - a[0], b[1] - a[1]);
                    let l2 = dx * dx + dy * dy;
                    let k = if l2 > 0.0 {
                        (((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2).clamp(0.0, 1.0)
                    } else {
                        0.0
                    };
                    let d = (p[0] - a[0] - k * dx).hypot(p[1] - a[1] - k * dy);
                    let v = ((d - radio) / borde * 0.5 + 0.5).clamp(0.0, 1.0);
                    let g = &mut gris[y * LADO + x];
                    *g = g.min(v);
                }
            }
        }
    }
    gris
}

#[cfg(test)]
mod pruebas {
    use super::*;

    /// Mide el lector con letra sintética: aciertos y total.
    fn medir(archivo: &str) -> (usize, usize) {
        let l = Lector::abrir("modelo".as_ref()).unwrap();
        let casos: serde_json::Value = serde_json::from_slice(&std::fs::read(archivo).unwrap()).unwrap();
        let casos = casos.as_array().unwrap();
        let mut bien = 0;
        for c in casos {
            let p: Vec<Trazo> = serde_json::from_value(c["p"].clone()).unwrap();
            let leido = l.leer_trazos(&p).unwrap();
            let quiero = c["t"].as_str().unwrap().replace("^2", "^(2)").replace("^3", "^(3)");
            if leido == quiero {
                bien += 1;
            } else {
                println!("{} {quiero} -> {leido}", c["e"]);
            }
        }
        println!("{archivo}: {bien} de {}", casos.len());
        (bien, casos.len())
    }

    /// cargo test --release banco -- --ignored --nocapture
    #[test]
    #[ignore = "necesita el modelo descargado"]
    fn banco() {
        let (bien, n) = medir("pruebas/letra.json");
        assert!(bien * 100 >= n * 85);
    }

    /// Letras de moléculas: imprime las lecturas de cada caso para que `pruebas/quimica-letras.js` las juzgue.
    #[test]
    #[ignore = "necesita el modelo descargado"]
    fn letras_quimicas() {
        let l = Lector::abrir("modelo".as_ref()).unwrap();
        let casos: Vec<(String, Vec<Trazo>)> = serde_json::from_slice(&std::fs::read("target/quimica-letras.json").unwrap()).unwrap();
        let r: Vec<_> = std::thread::scope(|s| {
            let h: Vec<_> = casos.chunks(casos.len().div_ceil(6)).map(|v| s.spawn(|| v.iter().map(|(t, p)| (t, l.quimica(p).unwrap())).collect::<Vec<_>>())).collect();
            h.into_iter().flat_map(|h| h.join().unwrap()).collect()
        });
        std::fs::write("target/quimica-leidas.json", serde_json::to_string(&r).unwrap()).unwrap();
    }

    #[test]
    #[ignore = "necesita el modelo descargado"]
    fn banco_nuevos() {
        let (bien, n) = medir("pruebas/nuevos.json");
        assert!(bien * 100 >= n * 70);
    }
}
