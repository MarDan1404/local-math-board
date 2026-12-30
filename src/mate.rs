//! Calculadora: entiende LaTeX (de la letra) o texto escrito, con variables y unidades.
use serde_json::{json, Value};
use std::collections::{BTreeSet, HashMap};
use std::sync::atomic::{AtomicUsize, Ordering};

mod calculo;
pub mod corregir;

/// Lo declarado hasta ahora en la hoja: variables y funciones.
#[derive(Clone, Default)]
pub struct Entorno {
    v: HashMap<String, Cant>,
    f: Vec<Funcion>,
}

#[derive(Clone)]
struct Funcion {
    nombre: String,
    par: String,
    exp: Exp,
    texto: String,
}

impl Entorno {
    fn funcion(&self, n: &str) -> Option<&Funcion> {
        self.f.iter().rev().find(|f| f.nombre == n)
    }
}

/// Metro, kilogramo, segundo, amperio, kelvin, byte, dinero, mol.
type Dim = [i8; 8];
const SIN: Dim = [0; 8];
const SI: [&str; 8] = ["m", "kg", "s", "A", "K", "B", "USD", "mol"];

#[derive(Clone, Debug, PartialEq)]
pub struct Unidad {
    nombre: String,
    factor: f64,
    cero: f64,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Cant {
    pub v: f64,
    d: Dim,
    u: Option<Unidad>,
}

impl Cant {
    pub fn num(v: f64) -> Self {
        Cant { v, d: SIN, u: None }
    }
    /// Valor en la unidad en la que se muestra.
    pub fn visible(&self) -> f64 {
        self.u.as_ref().map_or(self.v, |u| (self.v - u.cero) / u.factor)
    }
}

const M: Dim = [1, 0, 0, 0, 0, 0, 0, 0];
const KG: Dim = [0, 1, 0, 0, 0, 0, 0, 0];
const S: Dim = [0, 0, 1, 0, 0, 0, 0, 0];
const A: Dim = [0, 0, 0, 1, 0, 0, 0, 0];
const K: Dim = [0, 0, 0, 0, 1, 0, 0, 0];
const B: Dim = [0, 0, 0, 0, 0, 1, 0, 0];
const DINERO: Dim = [0, 0, 0, 0, 0, 0, 1, 0];
const MOL: Dim = [0, 0, 0, 0, 0, 0, 0, 1];
const L3: Dim = [3, 0, 0, 0, 0, 0, 0, 0];
const L2: Dim = [2, 0, 0, 0, 0, 0, 0, 0];
const VEL: Dim = [1, 0, -1, 0, 0, 0, 0, 0];
const N: Dim = [1, 1, -2, 0, 0, 0, 0, 0];
const J: Dim = [2, 1, -2, 0, 0, 0, 0, 0];
const W: Dim = [2, 1, -3, 0, 0, 0, 0, 0];
const PA: Dim = [-1, 1, -2, 0, 0, 0, 0, 0];
const HZ: Dim = [0, 0, -1, 0, 0, 0, 0, 0];
const V: Dim = [2, 1, -3, -1, 0, 0, 0, 0];
const OHM: Dim = [2, 1, -3, -2, 0, 0, 0, 0];

/// (nombres separados por espacios; el primero es el que se muestra), factor al SI, cero, dimensión.
const UNIDADES: &[(&str, f64, f64, Dim)] = &[
    ("m metro metros meter meters", 1.0, 0.0, M),
    ("km kilometro kilometros kilometer kilometers", 1e3, 0.0, M),
    ("cm centimetro centimetros", 1e-2, 0.0, M),
    ("mm milimetro milimetros", 1e-3, 0.0, M),
    ("µm um micras", 1e-6, 0.0, M),
    ("nm", 1e-9, 0.0, M),
    ("ft feet foot pie pies", 0.3048, 0.0, M),
    ("in inch inches pulgada pulgadas", 0.0254, 0.0, M),
    ("yd yard yards yarda yardas", 0.9144, 0.0, M),
    ("mi mile miles milla millas", 1609.344, 0.0, M),
    ("kg kilo kilos kilogramo kilogramos", 1.0, 0.0, KG),
    ("g gramo gramos gram grams", 1e-3, 0.0, KG),
    ("mg miligramo miligramos", 1e-6, 0.0, KG),
    ("ton tonelada toneladas", 1e3, 0.0, KG),
    ("lb lbs libra libras pound pounds", 0.45359237, 0.0, KG),
    ("oz onza onzas ounce ounces", 0.028349523125, 0.0, KG),
    ("s seg segundo segundos sec second seconds", 1.0, 0.0, S),
    ("ms", 1e-3, 0.0, S),
    ("min minuto minutos minute minutes", 60.0, 0.0, S),
    ("h hr hora horas hour hours", 3600.0, 0.0, S),
    ("días dia dias día day days", 86400.0, 0.0, S),
    ("semanas semana week weeks", 604800.0, 0.0, S),
    ("años año ano anos year years", 31557600.0, 0.0, S),
    ("L l litro litros liter liters", 1e-3, 0.0, L3),
    ("mL ml mililitro mililitros", 1e-6, 0.0, L3),
    ("gal galon galones gallon gallons", 3.785411784e-3, 0.0, L3),
    ("tazas taza cup cups", 2.365882365e-4, 0.0, L3),
    ("ha hectarea hectareas", 1e4, 0.0, L2),
    ("acres acre", 4046.8564224, 0.0, L2),
    ("mph", 0.44704, 0.0, VEL),
    ("kph", 1.0 / 3.6, 0.0, VEL),
    ("K kelvin", 1.0, 0.0, K),
    ("°C celsius", 1.0, 273.15, K),
    ("°F fahrenheit", 5.0 / 9.0, 255.3722222222222, K),
    ("A amperio amperios", 1.0, 0.0, A),
    ("mA", 1e-3, 0.0, A),
    ("mol moles", 1.0, 0.0, MOL),
    ("N newton newtons", 1.0, 0.0, N),
    ("kN", 1e3, 0.0, N),
    ("J julio julios joule joules", 1.0, 0.0, J),
    ("kJ", 1e3, 0.0, J),
    ("cal caloria calorias", 4.184, 0.0, J),
    ("kcal", 4184.0, 0.0, J),
    ("kWh", 3.6e6, 0.0, J),
    ("W watt watts vatio vatios", 1.0, 0.0, W),
    ("kW", 1e3, 0.0, W),
    ("hp", 745.6998715822702, 0.0, W),
    ("Pa pascal", 1.0, 0.0, PA),
    ("kPa", 1e3, 0.0, PA),
    ("bar", 1e5, 0.0, PA),
    ("atm", 101325.0, 0.0, PA),
    ("psi", 6894.757293168361, 0.0, PA),
    ("Hz", 1.0, 0.0, HZ),
    ("kHz", 1e3, 0.0, HZ),
    ("V voltio voltios volt volts", 1.0, 0.0, V),
    ("Ω ohm ohms ohmios", 1.0, 0.0, OHM),
    ("B byte bytes", 1.0, 0.0, B),
    ("bit bits", 0.125, 0.0, B),
    ("KB kB", 1e3, 0.0, B),
    ("MB", 1e6, 0.0, B),
    ("GB", 1e9, 0.0, B),
    ("TB", 1e12, 0.0, B),
];

const FUNCIONES: &[&str] = &[
    "sin", "sen", "cos", "tan", "tg", "asin", "acos", "atan", "arcsin", "arccos", "arctan", "arcsen", "sinh",
    "cosh", "tanh", "asinh", "acosh", "atanh", "ln", "log", "exp", "sqrt", "cbrt", "abs", "sec", "csc", "cot",
    "round", "floor", "ceil", "root", "binom",
];

/// Ajustes que valen para toda la hoja.
pub struct Ajustes {
    pub grados: bool,
    /// Unidades de cada moneda por dólar.
    pub monedas: HashMap<String, f64>,
}

fn unidad(nombre: &str, aj: &Ajustes) -> Option<Cant> {
    let hacer = |n: &str, f: f64, c: f64, d: Dim| Cant {
        v: f + c,
        d,
        u: Some(Unidad { nombre: n.into(), factor: f, cero: c }),
    };
    for (ns, f, c, d) in UNIDADES {
        let mut it = ns.split(' ');
        let primero = it.next().unwrap_or(ns);
        if primero == nombre || it.any(|n| n == nombre || nombre.len() > 3 && n == nombre.to_lowercase()) {
            return Some(hacer(primero, *f, *c, *d));
        }
    }
    let codigo = match nombre {
        "$" => "USD",
        "€" => "EUR",
        "£" => "GBP",
        "¥" => "JPY",
        n => n,
    };
    let tasa = if codigo == "USD" { 1.0 } else { *aj.monedas.get(codigo)? };
    Some(hacer(codigo, 1.0 / tasa, 0.0, DINERO))
}

// ---------------------------------------------------------------- LaTeX a texto

fn grupo(c: &[char], i: &mut usize) -> Vec<char> {
    while *i < c.len() && c[*i] == ' ' {
        *i += 1;
    }
    if *i >= c.len() {
        return vec![];
    }
    if c[*i] == '\\' {
        let ini = *i;
        *i += 1;
        while *i < c.len() && c[*i].is_ascii_alphabetic() {
            *i += 1;
        }
        return c[ini..*i].to_vec();
    }
    if c[*i] != '{' {
        *i += 1;
        return vec![c[*i - 1]];
    }
    let (ini, mut n) = (*i + 1, 0);
    while *i < c.len() {
        match c[*i] {
            '{' => n += 1,
            '}' => n -= 1,
            _ => {}
        }
        *i += 1;
        if n == 0 {
            return c[ini..*i - 1].to_vec();
        }
    }
    c[ini..].to_vec()
}

fn plano(c: &[char]) -> String {
    let mut o = String::new();
    let mut i = 0;
    while i < c.len() {
        match c[i] {
            '\\' => {
                i += 1;
                let ini = i;
                while i < c.len() && c[i].is_ascii_alphabetic() {
                    i += 1;
                }
                let orden: String = c[ini..i].iter().collect();
                match orden.as_str() {
                    "" => {
                        // \, \! \% y parecidas
                        match c.get(i) {
                            Some('%') => o.push('%'),
                            Some(x @ ('{' | '}')) => o.push(*x),
                            _ => o.push(' '),
                        }
                        i += 1;
                    }
                    "frac" | "dfrac" | "tfrac" => {
                        let a = plano(&grupo(c, &mut i));
                        let b = plano(&grupo(c, &mut i));
                        o += &format!("(({a})/({b}))");
                    }
                    "sqrt" => {
                        while c.get(i) == Some(&' ') {
                            i += 1;
                        }
                        if c.get(i) == Some(&'[') {
                            let fin = c[i..].iter().position(|&x| x == ']').map_or(c.len(), |p| p + i);
                            let n = plano(&c[i + 1..fin]);
                            i = (fin + 1).min(c.len());
                            o += &format!(" root({n};{})", plano(&grupo(c, &mut i)));
                        } else {
                            o += &format!(" sqrt({})", plano(&grupo(c, &mut i)));
                        }
                    }
                    "binom" | "dbinom" | "tbinom" => {
                        let a = plano(&grupo(c, &mut i));
                        let b = plano(&grupo(c, &mut i));
                        if o.trim_end().ends_with(char::is_alphabetic) {
                            o.push('·');
                        }
                        o += &format!("C({a},{b})");
                    }
                    "times" | "cdot" | "ast" => o.push('*'),
                    "div" => o.push('÷'),
                    "circ" | "degree" => o.push('°'),
                    "leq" | "le" => o.push('≤'),
                    "geq" | "ge" => o.push('≥'),
                    "int" => o.push('∫'),
                    "infty" => o.push('∞'),
                    "prime" => o.push('\''),
                    "left" | "right" | "quad" | "displaystyle" => {}
                    "lvert" | "rvert" | "vert" => o.push('|'),
                    otra => {
                        let s = match otra {
                            "operatorname" | "mathrm" | "mathbf" | "mathit" | "text" => {
                                plano(&grupo(c, &mut i)).split_whitespace().collect()
                            }
                            _ => otra.to_string(),
                        };
                        // «a sin(x)» no es «asin(x)»: los espacios se pierden después.
                        if o.trim_end().ends_with(char::is_alphabetic) && (es_funcion(&s) || s == "pi") {
                            o.push('·');
                        }
                        o += &s;
                    }
                }
            }
            '^' => {
                i += 1;
                let g = plano(&grupo(c, &mut i));
                if g.trim() == "°" {
                    o.push('°');
                } else if g.contains('\'') && g.trim_matches([' ', '\'']).is_empty() {
                    o += &g;
                } else if g.contains('=') {
                    o += &g;
                } else {
                    o += &format!("^({g})");
                }
            }
            '_' => {
                i += 1;
                let g: String = plano(&grupo(c, &mut i)).split_whitespace().collect();
                if g.chars().all(|x| x.is_alphanumeric()) {
                    o += &format!("_{g} ");
                } else if g.contains(',') && o.trim_end().ends_with(['C', 'c']) {
                    o += &format!("({g})");
                } else {
                    o += &g;
                }
            }
            '{' | '}' => i += 1,
            x => {
                o.push(x);
                i += 1;
            }
        }
    }
    o
}

/// De LaTeX, tal como lo da el lector, a texto corriente.
pub fn latex_a_texto(s: &str) -> String {
    // El modelo separa cada símbolo con un espacio que no estaba en el papel.
    plano(&s.chars().collect::<Vec<_>>()).split_whitespace().collect()
}

/// «cos(5,2)» y «c(5,2)» son «C(5,2)»: nadie escribe a mano el coseno de 5,2 con coma y sin más decimales.
pub fn combinatoria_a_mano(s: &str) -> String {
    let Some((a, b)) = s.split_once("cos(") else { return s.into() };
    let par = b.split_once(')').and_then(|(d, _)| d.split_once(',')).is_some_and(|(n, k)| {
        matches!((n.parse::<u32>(), k.parse::<u32>()), (Ok(n), Ok(k)) if n >= k)
    });
    let b = combinatoria_a_mano(b);
    if par { format!("{a}C({b}") } else { format!("{a}cos({b}") }
}

/// Lo leído de «n sobre k», tomado como vector: «3C(5,2)» es «3(5;2)».
pub fn en_vector(s: &str) -> String {
    let mut p = s.split("C(");
    p.next().unwrap_or("").to_string() + &p.map(|t| format!("({}", t.replacen(',', ";", 1))).collect::<String>()
}

/// Una x hecha con dos rayas es idéntica a × y casi a +: solo es signo si tiene algo a cada lado.
pub fn arreglar(s: &str) -> String {
    // «i/4» sin otra i es un 1 con su rabito; con otra, puede ser el índice de una suma.
    let ies = std::cell::Cell::new(0);
    por_palabras(s, |c| {
        ies.set(ies.get() + (c == 'i') as usize);
        c
    });
    let uno = if ies.get() == 1 { s.replace("((i)/(", "((1)/(") } else { s.into() };
    let c: Vec<char> = uno.chars().collect();
    let mut o = String::new();
    for (i, &x) in c.iter().enumerate() {
        let antes = o.chars().last().is_some_and(|a| a.is_alphanumeric() || ")°%!".contains(a));
        let sig = c.get(i + 1);
        let despues = sig.is_some_and(|d| d.is_alphanumeric() || "(√.*".contains(*d));
        let cortado = antes && sig.is_none_or(|d| ")=,;<>≤≥".contains(*d));
        o.push(if x == '*' && !(antes && despues) || x == '+' && cortado { 'x' } else { x });
    }
    // «∫2*dt»: nadie multiplica por «dt»; era «2x dx».
    let (sin, igual) = o.strip_suffix('=').map_or((o.as_str(), ""), |s| (s, "="));
    if let Some((f, v)) = sin.rsplit_once("*d").filter(|(f, v)| f.starts_with('∫') && v.chars().count() == 1) {
        return format!("{f}xd{}{igual}", if f.contains(v) { v } else { "x" });
    }
    // En «y = e^(at)» sin ninguna x, la t es una x con el trazo recto.
    if (o.starts_with("y=") || o.contains("(x)=")) && !o.split_once('=').is_some_and(|p| p.1.contains('x')) {
        return por_palabras(&o, |c| if c == 't' { 'x' } else { c });
    }
    o
}

/// La única letra de una función, que es la de su «dx»; `None` si hay varias. Sin letras vale la x.
pub fn variable(s: &str) -> Option<char> {
    let v = std::cell::RefCell::new(BTreeSet::new());
    por_palabras(s, |c| {
        if c.is_alphabetic() && c != 'e' {
            v.borrow_mut().insert(c.to_ascii_lowercase());
        }
        c
    });
    let v = v.into_inner();
    (v.len() < 2).then(|| v.first().copied().unwrap_or('x'))
}

/// «∫_a^(b)f dx» en sus tres piezas.
pub fn partir_integral(s: &str) -> Option<(String, String, String)> {
    // El final es siempre el «dx» que dibuja la app, aunque se lea «*x» o «dt».
    let c = s.strip_prefix('∫')?;
    let c: Vec<char> = ["dx", "*x", "dt", "ds"].iter().find_map(|f| c.strip_suffix(f))?.chars().collect();
    let (mut lim, mut i) = ([None, None], 0);
    while let Some(k) = c.get(i).and_then(|x| "_^".find(*x)) {
        let fin = if c.get(i + 1) == Some(&'(') { cierre(&c, i + 1)? } else { i + 2 };
        let t: String = c.get(i + 1..fin)?.iter().collect();
        lim[k] = Some(t.trim_start_matches('(').to_string());
        i = fin + (c[i + 1] == '(') as usize;
    }
    let [a, b] = lim;
    let f: String = c.get(i..)?.iter().collect();
    // La X mayúscula es la misma x, escrita grande; y un «por» al final, también.
    let f = f.strip_suffix('*').map_or(f.clone(), |g| format!("{g}x")).replace('X', "x");
    (!f.is_empty()).then(|| Some((a?, b?, f)))?
}

/// Cifras que en un límite se confunden con letras.
pub fn cifras(s: &str) -> String {
    por_palabras(s.trim_end_matches(['.', ',']), |c| match c {
        'o' | 'O' | '°' => '0',
        'l' | 'I' | 'i' | '|' => '1',
        'z' | 'Z' => '2',
        's' | 'S' => '5',
        c => c,
    })
}

/// Pone «*» donde el punto multiplica. `producto`: lo que se ve en el papel, de izquierda a derecha.
pub fn repasar_puntos(s: &str, producto: &[bool]) -> String {
    let c: Vec<char> = s.chars().collect();
    let decimales = c.iter().filter(|x| **x == '.').count();
    let todos = c.iter().filter(|x| ".*".contains(**x)).count();
    let mut n = 0;
    c.iter().enumerate().map(|(i, &x)| {
        let visto = if producto.iter().all(|p| *p) { !producto.is_empty() } else { (producto.len() == decimales || producto.len() == todos) && producto.get(n) == Some(&true) };
        n += (x == '.' || x == '*' && producto.len() == todos) as usize;
        // Tras un paréntesis o una letra tampoco puede ser un decimal.
        let tras = i > 0 && (c[i - 1] == ')' || c[i - 1].is_alphabetic());
        if x == '.' && i > 0 && c.get(i + 1).is_some_and(|d| d.is_alphanumeric() || *d == '(') && (visto || tras) { '*' } else { x }
    }).collect()
}

/// Cambia lo de dentro del primer paréntesis escrito por una lectura hecha aparte, si se parecen.
pub fn repasar_parentesis(f: &str, dentro: &str) -> String {
    let c: Vec<char> = f.chars().collect();
    let d: Vec<char> = dentro.chars().collect();
    for i in (0..c.len()).filter(|&i| "([".contains(c[i]) && (i == 0 || !"^_(/".contains(c[i - 1]))) {
        let mut nivel = 0;
        let Some(n) = c[i..].iter().position(|x| {
            nivel += "([".contains(*x) as i32 - ")]".contains(*x) as i32;
            nivel == 0
        }) else { break };
        let (a, tope) = (&c[i + 1..i + n], d.len().max(n - 1) / 3);
        // «[(x+1)]»: el paréntesis leído es el de dentro.
        if a.first() == Some(&'(') && a.last() == Some(&')') {
            continue;
        }
        // Distancia de edición: cuántos signos hay que tocar para pasar de una lectura a la otra.
        let mut fila: Vec<usize> = (0..=d.len()).collect();
        for (y, p) in a.iter().enumerate() {
            let mut diagonal = std::mem::replace(&mut fila[0], y + 1);
            for (x, q) in d.iter().enumerate() {
                let nuevo = (diagonal + (p != q) as usize).min(fila[x] + 1).min(fila[x + 1] + 1);
                diagonal = std::mem::replace(&mut fila[x + 1], nuevo);
            }
        }
        if fila[d.len()] <= tope.max(2) {
            let t = |v: &[char]| v.iter().collect::<String>();
            return format!("{}({dentro}){}", t(&c[..i]), t(&c[i + n + 1..]));
        }
    }
    f.to_string()
}

/// Cambia letras sueltas sin tocar los nombres de función, como la t de «tan».
fn por_palabras(s: &str, f: impl Fn(char) -> char) -> String {
    let mut o = String::new();
    let mut resto = s;
    while !resto.is_empty() {
        let n = resto.find(|c: char| !c.is_alphabetic()).unwrap_or(resto.len());
        let (p, r) = resto.split_at(n);
        if FUNCIONES.iter().any(|k| p.to_lowercase().contains(k)) || p == "pi" {
            o += p;
        } else {
            o.extend(p.chars().map(&f));
        }
        let c = r.chars().next();
        o.extend(c.map(&f));
        resto = &r[c.map_or(0, char::len_utf8)..];
    }
    o
}

/// Si el texto se puede leer como matemáticas, estén o no declaradas sus variables.
pub fn sensato(s: &str) -> bool {
    let mut env = Entorno::default();
    // Aún no se sabe si f, g y h están definidas en otra línea.
    for n in ["f", "g", "h", "y'"] {
        env.f.push(Funcion { nombre: n.into(), par: "x".into(), exp: Exp::Var("x".into()), texto: "x".into() });
    }
    let aj = Ajustes { grados: false, monedas: HashMap::new() };
    let c: Vec<char> = s.chars().collect();
    let suelto = c.iter().enumerate().any(|(i, x)| *x == '°' && (i == 0 || !c[i - 1].is_ascii_digit() && c[i - 1] != ')' && !(c[i - 1].is_alphabetic() && c.get(i + 1).is_some_and(|d| d.is_alphabetic()))));
    !suelto
        && !s.starts_with(['=', '<', '>', '≤', '≥'])
        && !s.ends_with(['<', '>', '≤', '≥'])
        && s.split(['=', '<', '>', '≤', '≥']).filter(|p| !p.is_empty()).all(|p| leer(p, &Ctx { env: &env, aj: &aj, letra: true }).is_ok())
}

/// Ordena lo leído de una condición como «x ≥ 2»; `None` si no lo es.
pub fn condicion_a_mano(s: &str) -> Option<String> {
    let s: String = s.trim_matches([',', '.', ';']).chars().map(|c| match c {
        'z' | 'Z' => '2',
        'X' | '*' => 'x',
        c => c,
    }).collect();
    (hay_comparador(&s) && sensato(&s)).then_some(s)
}

/// Lo que va delante de una llave: «f(x)=» o «y=».
pub fn es_cabecera(s: &str) -> bool {
    s.strip_suffix('=').is_some_and(|n| nombre(n, true).is_some())
}

const COMPARA: [char; 5] = ['<', '>', '≤', '≥', '≠'];

/// Si hay una desigualdad fuera de llaves.
fn hay_comparador(s: &str) -> bool {
    !partir_fuera(s, &COMPARA).1.is_empty()
}

/// Corta por los signos que no están dentro de paréntesis ni llaves. Devuelve trozos y cortes.
fn partir_fuera<'a>(s: &'a str, cortes: &[char]) -> (Vec<&'a str>, Vec<char>) {
    let (mut v, mut o, mut prof, mut ini) = (vec![], vec![], 0, 0);
    for (i, c) in s.char_indices() {
        match c {
            '(' | '{' | '[' => prof += 1,
            ')' | '}' | ']' => prof -= 1,
            _ if prof <= 0 && cortes.contains(&c) => {
                v.push(&s[ini..i]);
                o.push(c);
                ini = i + c.len_utf8();
            }
            _ => {}
        }
    }
    v.push(&s[ini..]);
    (v, o)
}

// ---------------------------------------------------------------- Símbolos

#[derive(Clone, Debug, PartialEq)]
enum Tok {
    Num(f64),
    Id(String),
    Uni(String),
    Op(char),
    A,
    /// Una llave de trozos o una integral, ya analizada.
    Hecho(Exp),
    /// «d/dx», con las veces que se deriva y la variable.
    Der(u32, String),
    /// «f'»: la derivada y su variable.
    Prima(Exp, String),
}

struct Ctx<'a> {
    env: &'a Entorno,
    aj: &'a Ajustes,
    letra: bool,
}

impl Ctx<'_> {
    /// «5C2», «C(5,2)», «⁵C₂», «C₅²»: todas pasan a «binom(5;2)».
    fn combinaciones(&self, s: &str) -> String {
        if !s.contains(['C', 'c']) {
            return s.into();
        }
        let c: Vec<char> = s.chars().collect();
        let (mut o, mut i) = (String::new(), 0);
        while i < c.len() {
            if let Some((n, k, fin, corte)) = self.combinacion(&c, i, &o) {
                o.truncate(corte);
                if o.trim_end().ends_with(|x: char| x.is_ascii_digit()) {
                    o.push('*');
                }
                o += &format!("binom({};{})", self.combinaciones(&n), self.combinaciones(&k));
                i = fin;
            } else {
                o.push(c[i]);
                i += 1;
            }
        }
        o
    }

    /// La combinatoria cuya «C» está en `i`: n, k, dónde acaba y dónde empieza en `o`, lo ya copiado.
    fn combinacion(&self, c: &[char], i: usize, o: &str) -> Option<(String, String, usize, usize)> {
        // A mano, la «C» se lee muchas veces como minúscula.
        let mayus = c[i] == 'C';
        if !mayus && !(self.letra && c[i] == 'c') {
            return None;
        }
        let antes = o.trim_end();
        let suelta = !antes.ends_with(|x: char| x.is_alphabetic() || x == '°');
        let salta = |mut j: usize| { while c.get(j) == Some(&' ') { j += 1 } j };
        let j = salta(i + 1);
        if c.get(j) == Some(&'(') && (suelta || mayus && self.letra) {
            let fin = cierre(c, j)?;
            let d: String = c[j + 1..fin].iter().collect();
            if let [n, k] = partir_fuera(&d, &[',', ';']).0[..] {
                // «C(1,000)» es C por mil.
                if !n.trim().is_empty() && !k.trim().is_empty() && !k.starts_with("00") {
                    return Some((n.into(), k.into(), fin + 1, o.len()));
                }
            }
        }
        let baja = |n: &str| if self.letra { n.to_lowercase() } else { n.to_string() };
        let vale = |n: &str| self.env.v.contains_key(&baja(n));
        // «nCk», si n tiene valor.
        let mut previas = antes.chars().rev();
        let letra = previas.next().filter(|x| mayus && x.is_alphabetic() && vale(&x.to_string())).filter(|_| !previas.next().is_some_and(char::is_alphabetic));
        if !suelta && letra.is_none() || vale(&c[i].to_string()) {
            return None;
        }
        // Un número, un paréntesis o una letra; sin subíndice ni exponente, la letra tiene que tener valor.
        let dato = |j: usize, marca: bool| -> Option<(String, usize)> {
            let x = *c.get(j)?;
            if x.is_ascii_digit() {
                let n = (j..c.len()).take_while(|&k| c[k].is_ascii_digit() || matches!(c[k], '.' | ',') && c.get(k + 1).is_some_and(char::is_ascii_digit)).count();
                return Some((c[j..j + n].iter().collect(), j + n));
            }
            if x == '(' && marca {
                let fin = cierre(c, j)?;
                return Some((c[j + 1..fin].iter().collect(), fin + 1));
            }
            let sola = x.is_alphabetic() && !c.get(j + 1).is_some_and(|x| x.is_alphabetic());
            (sola && (marca || mayus && vale(&x.to_string()))).then(|| (x.to_string(), j + 1))
        };
        let marca = c.get(j).copied().filter(|x| matches!(x, '_' | '^'));
        let (uno, fin) = dato(if marca.is_some() { salta(j + 1) } else { j }, marca.is_some())?;
        if marca == Some('_') && vale(&format!("{}_{uno}", c[i])) {
            return None;
        }
        let ini = if antes.ends_with(')') {
            let mut nivel = 0;
            let k = antes.char_indices().rev().find(|(_, x)| {
                nivel += match x { ')' => 1, '(' => -1, _ => 0 };
                nivel == 0
            })?.0;
            Some(k).filter(|k| !antes[..*k].ends_with(char::is_alphabetic))
        } else {
            let n = antes.trim_end_matches(|x: char| x.is_ascii_digit() || matches!(x, '.' | ',')).len();
            if n < antes.len() { Some(n) } else { letra.map(|x| n - x.len_utf8()) }
        };
        if let (Some(ini), true) = (ini, marca != Some('^')) {
            let n = antes[ini..].strip_prefix('(').and_then(|n| n.strip_suffix(')')).unwrap_or(&antes[ini..]);
            // En «⁵C₂» el 5 no es exponente de nada; en «x^5C2», sí.
            let previo = antes[..ini].strip_suffix(['^', '_']);
            let suyo = previo.filter(|p| marca == Some('_') || !p.trim_end().ends_with(|x: char| x.is_alphanumeric() || x == ')'));
            return Some((n.into(), uno, fin, suyo.map_or(ini, str::len)));
        }
        // Sin nada delante: «C₅²» o «C⁵₂». El mayor es n, porque cada país lo escribe en un sitio.
        let marca = marca?;
        let j = salta(fin);
        let otra = c.get(j).copied().filter(|x| matches!(x, '_' | '^') && *x != marca)?;
        let (dos, fin) = dato(salta(j + 1), true)?;
        let (n, k) = if otra == '_' { (dos, uno) } else { (uno, dos) };
        let al_reves = matches!((n.parse::<f64>(), k.parse::<f64>()), (Ok(n), Ok(k)) if n < k);
        Some(if al_reves { (k, n, fin, o.len()) } else { (n, k, fin, o.len()) })
    }

    fn conocida(&self, s: &str) -> bool {
        self.env.v.contains_key(s) || self.env.funcion(s).is_some() || es_funcion(s) || matches!(s, "pi" | "π" | "e")
    }

    /// Divide letras seguidas: «minfeet» es «m in feet» y «xsin» es «x sin».
    fn partir(&self, r: &str, tras_num: bool) -> Vec<Tok> {
        if self.env.v.contains_key(r) || es_funcion(r) || matches!(r, "pi" | "π") {
            return vec![Tok::Id(r.into())];
        }
        let c: Vec<char> = r.chars().collect();
        let sub = |a: usize, b: usize| c[a..b].iter().collect::<String>();
        if tras_num {
            if unidad(r, self.aj).is_some() {
                return vec![Tok::Uni(r.into())];
            }
            for i in 1..c.len().saturating_sub(2) {
                if !matches!(sub(i, i + 2).as_str(), "in" | "to" | "en") {
                    continue;
                }
                let (a, b) = (sub(0, i), sub(i + 2, c.len()));
                if let (Some(x), Some(y)) = (unidad(&a, self.aj), unidad(&b, self.aj)) {
                    if x.d == y.d {
                        return vec![Tok::Uni(a), Tok::A, Tok::Uni(b)];
                    }
                }
            }
        }
        // El menor número de trozos conocidos que cubre todo.
        let mut mejor: Vec<Option<(usize, usize)>> = vec![None; c.len() + 1];
        mejor[0] = Some((0, 0));
        for f in 1..=c.len() {
            for i in 0..f {
                let Some((n, _)) = mejor[i] else { continue };
                let t = sub(i, f);
                let coste = if self.conocida(&t) {
                    1
                } else if matches!(t.as_str(), "x" | "y" | "z") {
                    2
                } else {
                    continue;
                };
                if mejor[f].is_none_or(|(m, _)| n + coste < m) {
                    mejor[f] = Some((n + coste, i));
                }
            }
        }
        if mejor[c.len()].is_some() {
            let (mut v, mut f) = (vec![], c.len());
            while f > 0 {
                let i = mejor[f].map_or(0, |m| m.1);
                v.push(Tok::Id(sub(i, f)));
                f = i;
            }
            v.reverse();
            return v;
        }
        if self.letra {
            let min = r.to_lowercase();
            if min != r {
                return self.partir(&min, tras_num);
            }
        }
        // «ax» o «mx» sin declarar son letras que se multiplican; «precio» es un nombre.
        let ejes = c.iter().any(|x| "xyzt".contains(*x));
        if c.len() == 2 || ejes && c.len() <= if self.letra { 5 } else { 3 } {
            return c.iter().map(|x| Tok::Id(x.to_string())).collect();
        }
        vec![Tok::Id(r.into())]
    }

    /// La función `n`, o la última gráfica «y = …», derivada.
    fn prima(&self, n: &str, var: Option<&str>, veces: u32) -> Result<(Exp, String), String> {
        let f = self.env.funcion(n).or_else(|| self.env.funcion(&format!("{n}'"))).ok_or_else(|| if n == "y" { "Escribe antes y = …".into() } else { format!("Define antes {n}(x)") })?;
        let x = var.unwrap_or(&f.par);
        if x != f.par && !contiene(&f.exp, x) {
            return Err(format!("«{n}» no depende de «{x}»"));
        }
        Ok((calculo::derivada(&f.exp, x, veces, self.aj.grados)?, x.into()))
    }

    fn simbolos(&self, s: &str) -> Result<Vec<Tok>, String> {
        let s = &self.combinaciones(&raiz_con_indice(s));
        let c: Vec<char> = s.chars().collect();
        let mut v: Vec<Tok> = vec![];
        let mut i = 0;
        while i < c.len() {
            let x = c[i];
            if x.is_whitespace() {
                i += 1;
            } else if let Some((fin, veces, quien, var)) = operador(&c, i).filter(|_| !self.env.v.contains_key("d")) {
                let baja = |x: char| if self.letra { x.to_lowercase().collect() } else { x.to_string() };
                v.push(match quien {
                    Some(n) => Tok::Hecho(self.prima(&baja(n), Some(&baja(var)), veces)?.0),
                    None => Tok::Der(veces, baja(var)),
                });
                i = fin;
            } else if x == '∞' {
                v.push(Tok::Hecho(Exp::Val(Cant::num(f64::INFINITY))));
                i += 1;
            } else if x == '{' {
                let fin = cierre(&c, i).unwrap_or(c.len());
                v.push(Tok::Hecho(self.trozos(&c[i + 1..fin].iter().collect::<String>())?));
                i = fin + 1;
            } else if x == '∫' {
                v.push(Tok::Hecho(self.integral(&c, &mut i)?));
            } else if matches!(x, '°' | '∘')
                && matches!(v.last(), Some(Tok::Id(n)) if self.env.funcion(n).is_some())
                && c[i + 1..].iter().find(|d| !d.is_whitespace()).is_some_and(|d| d.is_alphabetic())
            {
                i += 1;
                v.push(Tok::Op('∘'));
            } else if x.is_ascii_digit() || (x == '.' && c.get(i + 1).is_some_and(|d| d.is_ascii_digit())) {
                let ini = i;
                while i < c.len()
                    && (c[i].is_ascii_digit()
                        || (matches!(c[i], '.' | ',') && c.get(i + 1).is_some_and(|d| d.is_ascii_digit())))
                {
                    i += 1;
                }
                // Con teclado, 1.5e3 es 1500. A mano, la «e» es siempre la de los logaritmos.
                if !self.letra && c.get(i) == Some(&'e') && c.get(i + 1).is_some_and(char::is_ascii_digit) {
                    i += 1;
                    while c.get(i).is_some_and(char::is_ascii_digit) {
                        i += 1;
                    }
                }
                let t: String = c[ini..i].iter().collect();
                if ini > 0 && es_punto(&c, ini, i) {
                    return Err(format!("«({t})» parece un punto; si es un decimal, escribe {}", t.replace(',', ".")));
                }
                v.push(Tok::Num(numero(&t)?));
            } else if x == '°' {
                i += 1;
                match c.get(i) {
                    Some(l @ ('C' | 'F' | 'c' | 'f')) => {
                        v.push(Tok::Uni(format!("°{}", l.to_ascii_uppercase())));
                        i += 1;
                    }
                    _ => v.push(Tok::Op('°')),
                }
            } else if matches!(x, '$' | '€' | '£' | '¥') {
                i += 1;
                // «$ 20» se lee como «20 $».
                let previo = matches!(v.last(), Some(Tok::Num(_)));
                let resto: String = c[i..].iter().collect::<String>().trim_start().chars()
                    .take_while(|d| d.is_ascii_digit() || matches!(d, '.' | ',')).collect();
                if !previo && !resto.is_empty() {
                    while c[i].is_whitespace() {
                        i += 1;
                    }
                    i += resto.chars().count();
                    v.push(Tok::Num(numero(resto.trim_end_matches(['.', ',']))?));
                }
                v.push(Tok::Uni(x.into()));
            } else if x.is_alphabetic() {
                let ini = i;
                while i < c.len() && c[i].is_alphabetic() {
                    i += 1;
                }
                let mut r: String = c[ini..i].iter().collect();
                let primas = c[i..].iter().take_while(|d| "'’′".contains(**d)).count();
                if primas > 0 {
                    let n = r.pop().map(|n| if self.letra { n.to_lowercase().collect() } else { n.to_string() }).unwrap_or_default();
                    if !r.is_empty() {
                        v.extend(self.partir(&r, false));
                    }
                    let (e, x) = self.prima(&n, None, primas as u32)?;
                    v.push(Tok::Prima(e, x));
                    i += primas;
                    continue;
                }
                if c.get(i) == Some(&'_') {
                    let ini = i;
                    i += 1;
                    while i < c.len() && c[i].is_alphanumeric() {
                        i += 1;
                    }
                    r += &c[ini..i].iter().collect::<String>();
                    v.push(Tok::Id(r));
                    continue;
                }
                let tras_uni = |v: &[Tok]| match v.last() {
                    Some(Tok::Num(_) | Tok::A) => true,
                    Some(Tok::Op('/' | '*' | '÷')) => {
                        matches!(v.get(v.len().wrapping_sub(2)), Some(Tok::Uni(_)))
                    }
                    Some(Tok::Uni(_)) => true,
                    _ => false,
                };
                // En «5 in in cm» el primero son pulgadas; en «m/s^2 in N», no.
                let pulgadas = matches!(v.last(), Some(Tok::Num(_)))
                    && v.get(v.len().wrapping_sub(2)) != Some(&Tok::Op('^'));
                let queda = c[i..].iter().any(|d| d.is_alphabetic());
                // «(a x)»: justo tras un paréntesis o un signo no hay nada que convertir.
                let algo = !matches!(v.last(), None | Some(Tok::Der(..) | Tok::Op('(' | '|' | '+' | '-' | '*' | '/' | '÷' | '^' | ';' | ',')));
                if matches!(r.as_str(), "in" | "to" | "en" | "a") && queda && algo && !pulgadas && !self.env.v.contains_key(&r) {
                    v.push(Tok::A);
                } else {
                    v.extend(self.partir(&r, tras_uni(&v)));
                }
            } else {
                i += 1;
                v.push(Tok::Op(match x {
                    '×' | '·' | '∗' => '*',
                    '−' | '–' => '-',
                    '[' => '(',
                    ']' => ')',
                    '²' | '³' => {
                        v.push(Tok::Op('^'));
                        v.push(Tok::Num(if x == '²' { 2.0 } else { 3.0 }));
                        continue;
                    }
                    '√' => {
                        v.push(Tok::Id("sqrt".into()));
                        continue;
                    }
                    '+' | '-' | '*' | '/' | '÷' | '^' | '(' | ')' | '|' | '!' | '%' | ';' | ',' => x,
                    _ => return Err(format!("No entiendo «{x}»")),
                }));
            }
        }
        mixtos(v)
    }

    /// Trozos separados por «;»: «2x-1, x≥2; 4x+5, x<2».
    fn trozos(&self, s: &str) -> Result<Exp, String> {
        let mut v = vec![];
        for fila in partir_fuera(s, &[';', '\n']).0.into_iter().filter(|f| !f.trim().is_empty()) {
            let mut fila = fila.to_string();
            for si in [" si ", " if ", ":"] {
                fila = fila.replace(si, ",");
            }
            let (ps, _) = partir_fuera(&fila, &[',']);
            // Las comas anteriores a la primera condición son decimales.
            let k = ps.iter().position(|p| hay_comparador(p)).unwrap_or(ps.len());
            let mut conds = vec![];
            for p in &ps[k..] {
                conds.extend(self.condicion(p)?);
            }
            let resto = ps[k..].is_empty();
            let mut e = ps[..k].join(",");
            if resto {
                for otro in ["en otro caso", "otro caso", "otherwise", "resto"] {
                    e = e.replace(otro, "");
                }
            }
            v.push((leer(e.trim_matches([',', ' ']), self)?, conds));
        }
        if v.is_empty() {
            return Err("Falta lo que va dentro de la llave".into());
        }
        Ok(Exp::Partes(v))
    }

    /// «0 < x ≤ 3» son dos comparaciones: 0 < x y x ≤ 3.
    fn condicion(&self, s: &str) -> Result<Vec<Comp>, String> {
        let (ps, ops) = partir_fuera(s, &['<', '>', '≤', '≥', '≠', '=']);
        let e = ps.iter().map(|p| leer(p, self)).collect::<Result<Vec<_>, _>>()?;
        Ok(ops.iter().enumerate().map(|(i, o)| Comp(e[i].clone(), *o, e[i + 1].clone())).collect())
    }

    /// «∫_(0)^(2) x^2 dx», con la posición en el signo de integral.
    fn integral(&self, c: &[char], i: &mut usize) -> Result<Exp, String> {
        *i += 1;
        let mut lim: [Option<String>; 2] = [None, None];
        loop {
            let k = match c.get(*i) {
                Some('_') => 0,
                Some('^') => 1,
                Some(' ') => {
                    *i += 1;
                    continue;
                }
                _ => break,
            };
            *i += 1;
            let ini = *i;
            if matches!(c.get(ini), Some('(' | '{')) {
                let fin = cierre(c, ini).ok_or("Falta cerrar un límite de la integral")?;
                lim[k] = Some(c[ini + 1..fin].iter().collect());
                *i = fin + 1;
            } else {
                *i += (c.get(*i) == Some(&'-')) as usize;
                let num = |x: &char| x.is_ascii_digit() || *x == '.';
                if c.get(*i).is_some_and(num) {
                    while c.get(*i).is_some_and(num) {
                        *i += 1;
                    }
                } else if c[*i..].starts_with(&['p', 'i']) {
                    *i += 2;
                } else {
                    *i += 1;
                }
                lim[k] = Some(c[ini..(*i).min(c.len())].iter().collect::<String>());
                *i = (*i).min(c.len());
            }
        }
        let [Some(a), Some(b)] = lim else {
            return Err("La integral necesita sus dos límites".into());
        };
        // Hasta la «dx» que le toca, saltando las de integrales interiores.
        let (ini, mut prof, mut dentro) = (*i, 0, 0);
        while *i < c.len() {
            match c[*i] {
                '(' | '{' => prof += 1,
                ')' | '}' => prof -= 1,
                '∫' => dentro += 1,
                'd' if prof == 0 && c.get(*i + 1).is_some_and(|v| v.is_alphabetic()) && c.get(*i + 2).is_none_or(|v| !v.is_alphabetic()) => {
                    if dentro == 0 {
                        break;
                    }
                    dentro -= 1;
                }
                _ => {}
            }
            *i += 1;
        }
        if *i >= c.len() {
            return Err("Falta la «dx» al final de la integral".into());
        }
        let var = c[*i + 1].to_string();
        let mut cuerpo: String = c[ini..*i].iter().collect();
        *i += 2;
        if cuerpo.trim().is_empty() {
            cuerpo = "1".into();
        }
        // La variable de dentro es solo suya, aunque fuera haya otra con el mismo nombre.
        static N: AtomicUsize = AtomicUsize::new(0);
        let propia = format!("{var}#{}", N.fetch_add(1, Ordering::Relaxed));
        let mut e = leer(&cuerpo, self)?;
        cambiar(&mut e, &var, &Exp::Var(propia.clone()))?;
        Ok(Exp::Int(Box::new(leer(&a, self)?), Box::new(leer(&b, self)?), Box::new(e), propia))
    }
}

/// «d/dx», «dy/dx», «d^2/dx^2» o la misma fracción escrita a mano, «((d)/(dx))».
/// Devuelve dónde acaba, cuántas veces se deriva, qué función y respecto a qué.
fn operador(c: &[char], i: usize) -> Option<(usize, u32, Option<char>, char)> {
    if !matches!(c[i], 'd' | '(') || i > 0 && c[i - 1].is_alphabetic() {
        return None;
    }
    let mut j = i;
    let ve = |j: usize| c[j..].iter().position(|x| !x.is_whitespace()).map(|p| j + p);
    let come = |j: &mut usize, x: char| ve(*j).filter(|&p| c[p] == x).map(|p| *j = p + 1).is_some();
    let letra = |j: &mut usize| ve(*j).filter(|&p| c[p].is_alphabetic()).map(|p| { *j = p + 1; c[p] });
    let veces = |j: &mut usize| -> Option<u32> {
        if come(j, '²') || come(j, '³') {
            return Some(if c[*j - 1] == '²' { 2 } else { 3 });
        }
        if !come(j, '^') {
            return Some(1);
        }
        let par = come(j, '(');
        let n = c.get(ve(*j)?)?.to_digit(10).filter(|n| (1..=9).contains(n))?;
        *j = ve(*j)? + 1;
        (!par || come(j, ')')).then_some(n)
    };
    let abre = come(&mut j, '(') as u8;
    let abre = abre + (abre == 1 && come(&mut j, '(')) as u8;
    let ok = |b: bool| b.then_some(());
    ok(come(&mut j, 'd'))?;
    let n = veces(&mut j)?;
    let quien = letra(&mut j);
    ok(abre < 2 || come(&mut j, ')'))?;
    ok(come(&mut j, '/'))?;
    ok(abre < 2 || come(&mut j, '('))?;
    ok(come(&mut j, 'd'))?;
    let var = letra(&mut j)?;
    ok(veces(&mut j)? == n)?;
    for _ in 0..abre {
        ok(come(&mut j, ')'))?;
    }
    Some((j, n, quien, var))
}

/// «√[3](27)» se escribe por dentro como «root(3;27)».
fn raiz_con_indice(s: &str) -> String {
    let mut s = s.replace("∛(", "cbrt(");
    for r in ["sqrt[", "√["] {
        while let Some((a, resto)) = s.split_once(r) {
            let Some((n, b)) = resto.split_once("](") else { break };
            s = format!("{a}root({n};{b}");
        }
    }
    s
}

/// Si el número con coma de `a` a `b` está solo entre paréntesis, como «(1,2)», y no son miles.
fn es_punto(c: &[char], a: usize, b: usize) -> bool {
    let t = &c[a..b];
    let miles = t.split(|x| *x == ',').skip(1).all(|g| g.len() == 3);
    if miles || !"([".contains(c[a - 1]) || !c.get(b).is_some_and(|x| ")]".contains(*x)) || c.get(b + 1) == Some(&'/') {
        return false;
    }
    // sin(1,5), x^(1,5) y 1/(1,5) sí son decimales; log(8,2) no se sabe.
    let antes: String = c[..a - 1].iter().collect();
    antes.ends_with("log") || !antes.ends_with(|x: char| x.is_alphabetic() || "^_/√".contains(x))
}

/// «3 1/2» y «3½» son tres y medio, no tres por un medio.
fn mixtos(mut v: Vec<Tok>) -> Result<Vec<Tok>, String> {
    let (abre, cierra, raya) = (Tok::Op('('), Tok::Op(')'), Tok::Op('/'));
    let mut i = 0;
    while i < v.len() {
        let partes = match &v[i..] {
            _ if i > 0 && v[i - 1] == Tok::Op('^') => None,
            [Tok::Num(a), Tok::Num(b), r, Tok::Num(c), ..] if *r == raya => Some((*a, *b, *c, 4)),
            [Tok::Num(a), p, q, Tok::Num(b), s, r, t, Tok::Num(c), u, w, ..]
                if [p, q, t] == [&abre; 3] && [s, u, w] == [&cierra; 3] && *r == raya => Some((*a, *b, *c, 10)),
            [Tok::Num(a), Tok::Num(b), ..] => return Err(format!("Falta un signo entre {} y {}", texto_num(*a), texto_num(*b))),
            _ => None,
        };
        if let Some((a, b, c, n)) = partes {
            let bien = [a, b, c].iter().all(|x| x.fract() == 0.0) && b < c && v.get(i + n) != Some(&Tok::Op('^'));
            if bien {
                let val = |x| Box::new(Exp::Val(Cant::num(x)));
                v.splice(i..i + n, [Tok::Hecho(Exp::Bin('+', val(a), Box::new(Exp::Bin('/', val(b), val(c)))))]);
            } else if n == 4 {
                return Err(format!("Falta un signo entre {} y {}", texto_num(a), texto_num(b)));
            }
        }
        i += 1;
    }
    Ok(v)
}

/// Posición del paréntesis o la llave que cierra el que está en `i`.
fn cierre(c: &[char], i: usize) -> Option<usize> {
    let mut n = 0;
    c[i..].iter().position(|x| {
        n += matches!(x, '(' | '{') as i32 - matches!(x, ')' | '}') as i32;
        n == 0
    }).map(|p| p + i)
}

/// Sustituye una variable por una expresión.
fn cambiar(e: &mut Exp, n: &str, por: &Exp) -> Result<(), String> {
    fn tam(e: &Exp) -> usize {
        1 + hijos(e).into_iter().map(tam).sum::<usize>()
    }
    fn ir(e: &mut Exp, n: &str, por: &Exp) {
        match e {
            Exp::Var(v) if v == n => *e = por.clone(),
            Exp::Val(_) | Exp::Var(_) => {}
            Exp::Neg(a) | Exp::Fact(a) | Exp::Porc(a) => ir(a, n, por),
            Exp::Bin(_, a, b) | Exp::Conv(a, b) => { ir(a, n, por); ir(b, n, por) }
            Exp::Fun(_, v) => v.iter_mut().for_each(|a| ir(a, n, por)),
            Exp::Int(a, b, c, _) => { ir(a, n, por); ir(b, n, por); ir(c, n, por) }
            Exp::Partes(v) => for (x, cs) in v {
                ir(x, n, por);
                for Comp(a, _, b) in cs { ir(a, n, por); ir(b, n, por) }
            },
        }
    }
    // f(f(f(…))) crece muy deprisa.
    if tam(e).saturating_mul(tam(por)) > 200_000 {
        return Err("La operación es demasiado larga".into());
    }
    ir(e, n, por);
    Ok(())
}

fn hijos(e: &Exp) -> Vec<&Exp> {
    match e {
        Exp::Val(_) | Exp::Var(_) => vec![],
        Exp::Neg(a) | Exp::Fact(a) | Exp::Porc(a) => vec![a],
        Exp::Bin(_, a, b) | Exp::Conv(a, b) => vec![a, b],
        Exp::Fun(_, v) => v.iter().collect(),
        Exp::Int(a, b, c, _) => vec![a, b, c],
        Exp::Partes(v) => v.iter().flat_map(|(x, cs)| std::iter::once(x).chain(cs.iter().flat_map(|c| [&c.0, &c.2]))).collect(),
    }
}

fn es_funcion(s: &str) -> bool {
    FUNCIONES.contains(&s)
}

/// La coma separa miles si los grupos son de tres cifras; si no, decimales.
fn numero(s: &str) -> Result<f64, String> {
    let p: Vec<&str> = s.split(',').collect();
    let miles = p.len() > 1
        && (1..=3).contains(&p[0].len())
        && p[0] != "0"
        && p[1..].iter().all(|g| g.split('.').next().is_some_and(|e| e.len() == 3));
    if !miles && p.len() > 2 {
        return Err(format!("No sé si «{s}» son varios números o uno"));
    }
    let limpio = if miles { s.replace(',', "") } else { s.replace(',', ".") };
    limpio.parse().map_err(|_| format!("«{s}» no es un número"))
}

// ---------------------------------------------------------------- Análisis

#[derive(Clone, Debug, PartialEq)]
pub struct Comp(Exp, char, Exp);

#[derive(Clone, Debug, PartialEq)]
pub enum Exp {
    Val(Cant),
    Var(String),
    Neg(Box<Exp>),
    Bin(char, Box<Exp>, Box<Exp>),
    Fun(String, Vec<Exp>),
    Fact(Box<Exp>),
    Porc(Box<Exp>),
    Conv(Box<Exp>, Box<Exp>),
    /// Vale el primer trozo cuyas condiciones se cumplen todas.
    Partes(Vec<(Exp, Vec<Comp>)>),
    /// Desde, hasta, función y variable.
    Int(Box<Exp>, Box<Exp>, Box<Exp>, String),
}

struct Lec<'a> {
    t: &'a [Tok],
    i: usize,
    prof: usize,
    /// Dentro de «|…», donde la próxima barra cierra.
    abs: bool,
    aj: &'a Ajustes,
    env: &'a Entorno,
}

impl Lec<'_> {
    fn ve(&self, c: char) -> bool {
        self.t.get(self.i) == Some(&Tok::Op(c))
    }
    fn come(&mut self, c: char) -> bool {
        let si = self.ve(c);
        self.i += si as usize;
        si
    }

    fn todo(&mut self) -> Result<Exp, String> {
        let mut e = self.suma()?;
        if self.t.get(self.i) == Some(&Tok::A) {
            self.i += 1;
            e = Exp::Conv(Box::new(e), Box::new(self.producto()?));
        }
        if self.i < self.t.len() {
            return Err("La operación no está completa".into());
        }
        Ok(e)
    }

    fn suma(&mut self) -> Result<Exp, String> {
        self.prof += 1;
        if self.prof > 60 {
            return Err("La operación es demasiado larga".into());
        }
        let mut e = self.producto()?;
        while let Some(Tok::Op(o @ ('+' | '-'))) = self.t.get(self.i) {
            self.i += 1;
            e = Exp::Bin(*o, Box::new(e), Box::new(self.producto()?));
        }
        self.prof -= 1;
        Ok(e)
    }

    fn producto(&mut self) -> Result<Exp, String> {
        let mut e = self.signo()?;
        loop {
            let o = match self.t.get(self.i) {
                Some(Tok::Op('*')) => '*',
                Some(Tok::Op('/' | '÷')) => '/',
                // Multiplicación sin signo: 2x, 3(4), (a)(b)
                Some(Tok::Num(_) | Tok::Id(_) | Tok::Uni(_) | Tok::Hecho(_) | Tok::Der(..) | Tok::Prima(..) | Tok::Op('(')) => {
                    e = Exp::Bin('*', Box::new(e), Box::new(self.potencia()?));
                    continue;
                }
                // 2|x|, |x||y|
                Some(Tok::Op('|')) if !self.abs => {
                    e = Exp::Bin('*', Box::new(e), Box::new(self.potencia()?));
                    continue;
                }
                _ => return Ok(e),
            };
            self.i += 1;
            e = Exp::Bin(o, Box::new(e), Box::new(self.signo()?));
        }
    }

    fn signo(&mut self) -> Result<Exp, String> {
        if self.come('-') {
            return Ok(Exp::Neg(Box::new(self.signo_seguro()?)));
        }
        if self.come('+') {
            return self.signo_seguro();
        }
        self.potencia()
    }

    fn signo_seguro(&mut self) -> Result<Exp, String> {
        self.prof += 1;
        if self.prof > 60 {
            return Err("La operación es demasiado larga".into());
        }
        let e = self.signo();
        self.prof -= 1;
        e
    }

    fn potencia(&mut self) -> Result<Exp, String> {
        let mut e = self.atomo()?;
        // Una cantidad con su unidad va junta: 10 m / 2 s
        if let (Exp::Val(c), Some(Tok::Uni(u))) = (&e, self.t.get(self.i)) {
            let mut q = unidad(u, self.aj).ok_or("Unidad desconocida")?;
            self.i += 1;
            if self.ve('^') {
                self.i += 1;
                let b = Exp::Bin('^', Box::new(Exp::Val(q)), Box::new(self.signo_seguro()?));
                e = Exp::Bin('*', Box::new(e), Box::new(b));
            } else {
                if let Some(w) = &q.u {
                    q.v = c.v * w.factor + w.cero;
                }
                e = Exp::Val(q);
            }
        }
        loop {
            if self.come('!') {
                e = Exp::Fact(Box::new(e));
            } else if self.come('%') {
                e = Exp::Porc(Box::new(e));
            } else if self.come('°') {
                e = Exp::Bin('*', Box::new(e), Box::new(Exp::Val(Cant::num(std::f64::consts::PI / 180.0))));
            } else if self.come('^') {
                e = Exp::Bin('^', Box::new(e), Box::new(self.signo_seguro()?));
            } else {
                return Ok(e);
            }
        }
    }

    fn atomo(&mut self) -> Result<Exp, String> {
        let t = self.t.get(self.i).cloned().ok_or("Falta un número")?;
        self.i += 1;
        match t {
            Tok::Num(v) => Ok(Exp::Val(Cant::num(v))),
            Tok::Uni(u) => Ok(Exp::Val(unidad(&u, self.aj).ok_or("Unidad desconocida")?)),
            Tok::Hecho(e) => Ok(e),
            Tok::Prima(mut e, x) => {
                if self.come('(') {
                    let fuera = std::mem::take(&mut self.abs);
                    let a = self.suma()?;
                    self.abs = fuera;
                    if !self.come(')') {
                        return Err("Falta cerrar un paréntesis".into());
                    }
                    cambiar(&mut e, &x, &a)?;
                }
                Ok(e)
            }
            Tok::Der(veces, x) => {
                self.prof += 1;
                if self.prof > 20 {
                    return Err("La operación es demasiado larga".into());
                }
                let ini = self.i;
                // «d/dx(x²)·x»: con un solo paréntesis, solo se deriva lo de dentro.
                let mut solo = None;
                if self.ve('(') {
                    solo = Some(self.potencia()?).filter(|_| !matches!(self.t.get(self.i), Some(Tok::Num(_) | Tok::Id(_) | Tok::Uni(_) | Tok::Hecho(_) | Tok::Prima(..) | Tok::Der(..) | Tok::Op('('))));
                }
                let e = match solo {
                    Some(e) => e,
                    None => {
                        self.i = ini;
                        let e = self.producto()?;
                        if self.ve('+') || self.ve('-') {
                            return Err("Pon entre paréntesis todo lo que se deriva".into());
                        }
                        e
                    }
                };
                self.prof -= 1;
                calculo::derivada(&e, &x, veces, self.aj.grados)
            }
            // (f∘g)(x) es f(g(x))
            Tok::Op('(') if self.t.get(self.i + 1) == Some(&Tok::Op('∘')) => {
                let mut fs = vec![];
                while let Some(Tok::Id(n)) = self.t.get(self.i) {
                    fs.push(n.clone());
                    self.i += 1;
                    if !self.come('∘') {
                        break;
                    }
                }
                if !(self.come(')') && self.come('(')) {
                    return Err("Escribe la composición como (f∘g)(x)".into());
                }
                let mut e = self.suma()?;
                if !self.come(')') {
                    return Err("Falta cerrar un paréntesis".into());
                }
                for n in fs.iter().rev() {
                    e = self.aplicar(n, e)?;
                }
                Ok(e)
            }
            Tok::Op('(') => {
                let fuera = std::mem::take(&mut self.abs);
                let mut v = vec![self.suma()?];
                while self.come(';') {
                    v.push(self.suma()?);
                }
                self.abs = fuera;
                if !self.come(')') {
                    return Err("Falta cerrar un paréntesis".into());
                }
                Ok(if v.len() > 1 { Exp::Fun("vec".into(), v) } else { v.remove(0) })
            }
            Tok::Op('|') => {
                let fuera = std::mem::replace(&mut self.abs, true);
                let e = self.suma()?;
                self.abs = fuera;
                if !self.come('|') {
                    return Err("Falta cerrar el valor absoluto".into());
                }
                Ok(Exp::Fun("abs".into(), vec![e]))
            }
            Tok::Id(n) if es_funcion(&n) || n.starts_with("log_") => {
                let exp = match (self.come('^'), self.come('-')) {
                    (true, true) => Some(Exp::Neg(Box::new(self.atomo()?))),
                    (true, false) => Some(self.atomo()?),
                    (false, true) => {
                        self.i -= 1;
                        None
                    }
                    _ => None,
                };
                let mut args = vec![];
                if self.come('(') {
                    args.push(self.suma()?);
                    while self.come(';') || self.come(',') {
                        args.push(self.suma()?);
                    }
                    if !self.come(')') {
                        return Err("Falta cerrar un paréntesis".into());
                    }
                } else {
                    // «sin 2x» toma todo el producto pegado
                    let mut a = self.signo_seguro()?;
                    while matches!(self.t.get(self.i), Some(Tok::Id(m)) if !es_funcion(m)) {
                        a = Exp::Bin('*', Box::new(a), Box::new(self.potencia()?));
                    }
                    args.push(a);
                }
                let f = Exp::Fun(n, args);
                Ok(match exp {
                    // sin^{-1} es la función inversa
                    Some(Exp::Neg(u)) if matches!(&*u, Exp::Val(c) if c.v == 1.0) => match f {
                        Exp::Fun(n, a) => Exp::Fun(format!("a{}", n.replace("sen", "sin").replace("tg", "tan")), a),
                        f => f,
                    },
                    Some(p) => Exp::Bin('^', Box::new(f), Box::new(p)),
                    None => f,
                })
            }
            Tok::Id(n) if self.ve('(') && (self.env.funcion(&n).is_some() || matches!(n.as_str(), "f" | "g" | "h") && !self.env.v.contains_key(&n)) => {
                self.i += 1;
                let a = self.suma()?;
                if !self.come(')') {
                    return Err("Falta cerrar un paréntesis".into());
                }
                self.aplicar(&n, a)
            }
            Tok::Id(n) => Ok(Exp::Var(n)),
            Tok::Op(c) => Err(format!("«{c}» está fuera de lugar")),
            Tok::A => Err("Falta la cantidad que quieres convertir".into()),
        }
    }
}

impl Lec<'_> {
    fn aplicar(&self, n: &str, a: Exp) -> Result<Exp, String> {
        let f = self.env.funcion(n).ok_or_else(|| format!("Define antes {n}(x)"))?;
        let mut e = f.exp.clone();
        cambiar(&mut e, &f.par, &a)?;
        Ok(e)
    }
}

fn libres(e: &Exp, env: &Entorno, o: &mut BTreeSet<String>) {
    match e {
        Exp::Var(n) if !n.contains('#') && !env.v.contains_key(n) && !matches!(n.as_str(), "pi" | "π" | "e") => {
            o.insert(n.clone());
        }
        e => hijos(e).into_iter().for_each(|a| libres(a, env, o)),
    }
}

// ---------------------------------------------------------------- Evaluación

fn unir(a: &Cant, b: &Cant, div: bool, d: Dim) -> Option<Unidad> {
    if d == SIN {
        return None;
    }
    let signo = if div { '/' } else { '·' };
    match (&a.u, &b.u) {
        (Some(x), None) if b.d == SIN => Some(x.clone()),
        (None, Some(y)) if a.d == SIN && !div => Some(y.clone()),
        (Some(x), Some(y)) => Some(Unidad {
            nombre: if !div && x.nombre == y.nombre {
                format!("{}²", x.nombre)
            } else if !div && x.nombre == format!("{}²", y.nombre) {
                format!("{}³", y.nombre)
            } else {
                format!("{}{signo}{}", x.nombre, y.nombre)
            },
            factor: if div { x.factor / y.factor } else { x.factor * y.factor },
            cero: 0.0,
        }),
        _ => None,
    }
}

const NO_VECTOR: &str = "Con vectores solo se suma, se resta y se multiplica";

fn con_vector(e: &Exp) -> bool {
    matches!(e, Exp::Fun(n, _) if n == "vec") || hijos(e).into_iter().any(con_vector)
}

/// Una cuenta con vectores como «(5;2)»: sus componentes, o una sola si sale un número.
fn vectorial(e: &Exp, env: &Entorno, grados: bool) -> Result<Vec<Cant>, String> {
    let v = |e: &Exp| vectorial(e, env, grados);
    let op = |o: char, a: &Cant, b: &Cant| valor(&Exp::Bin(o, Box::new(Exp::Val(a.clone())), Box::new(Exp::Val(b.clone()))), env, grados);
    let escalar = |a: &[Cant], b: &[Cant]| -> Result<Cant, String> {
        let mut t = a.iter().zip(b).map(|(a, b)| op('*', a, b)).collect::<Result<Vec<_>, _>>()?.into_iter();
        let uno = t.next().ok_or(NO_VECTOR)?;
        t.try_fold(uno, |s, x| op('+', &s, &x))
    };
    match e {
        e if !con_vector(e) => Ok(vec![valor(e, env, grados)?]),
        Exp::Fun(n, c) if n == "vec" => c.iter().map(|c| valor(c, env, grados)).collect(),
        Exp::Neg(a) => v(a)?.into_iter().map(|c| valor(&Exp::Neg(Box::new(Exp::Val(c))), env, grados)).collect(),
        Exp::Fun(n, a) if n == "abs" => {
            let a = v(&a[0])?;
            Ok(vec![valor(&Exp::Fun("sqrt".into(), vec![Exp::Val(escalar(&a, &a)?)]), env, grados)?])
        }
        Exp::Bin(o, a, b) => {
            let (a, b) = (v(a)?, v(b)?);
            match (o, a.len(), b.len()) {
                (_, 1, 1) => Ok(vec![op(*o, &a[0], &b[0])?]),
                ('+' | '-', n, m) if n == m => a.iter().zip(&b).map(|(a, b)| op(*o, a, b)).collect(),
                ('*', 1, _) => b.iter().map(|b| op('*', &a[0], b)).collect(),
                ('*' | '/', _, 1) => a.iter().map(|a| op(*o, a, &b[0])).collect(),
                ('*', n, m) if n == m => Ok(vec![escalar(&a, &b)?]),
                _ => Err(NO_VECTOR.into()),
            }
        }
        _ => Err(NO_VECTOR.into()),
    }
}

pub fn valor(e: &Exp, env: &Entorno, grados: bool) -> Result<Cant, String> {
    let ev = |e: &Exp| valor(e, env, grados);
    Ok(match e {
        Exp::Val(c) => c.clone(),
        Exp::Var(n) => match env.v.get(n) {
            Some(c) => c.clone(),
            None if n == "e" => Cant::num(std::f64::consts::E),
            None if n == "pi" || n == "π" => Cant::num(std::f64::consts::PI),
            None => return Err(format!("«{n}» no está declarada todavía")),
        },
        Exp::Neg(a) => {
            let mut a = ev(a)?;
            // -5 °C es cinco bajo cero, no el opuesto en kelvin
            let cero = a.u.as_ref().map_or(0.0, |u| u.cero);
            a.v = 2.0 * cero - a.v;
            a
        }
        Exp::Porc(a) => {
            let mut a = ev(a)?;
            a.v /= 100.0;
            a
        }
        Exp::Fact(a) => {
            let a = ev(a)?;
            if a.d != SIN || a.v < 0.0 || a.v.fract() != 0.0 {
                return Err("El factorial necesita un entero positivo".into());
            }
            Cant::num((1..=a.v.min(171.0) as u32).fold(1.0, |p, k| p * k as f64))
        }
        Exp::Conv(a, b) => {
            let (a, b) = (ev(a)?, ev(b)?);
            if a.d != b.d || b.u.is_none() {
                return Err("Esas unidades no se pueden convertir entre sí".into());
            }
            Cant { v: a.v, d: a.d, u: b.u }
        }
        Exp::Bin(o, a, b) => {
            // 200 + 10 % suma el diez por ciento de 200
            if let (true, Exp::Porc(p)) = (matches!(o, '+' | '-'), &**b) {
                let (mut a, p) = (ev(a)?, ev(p)?);
                a.v *= 1.0 + if *o == '+' { p.v } else { -p.v } / 100.0;
                return Ok(a);
            }
            let (a, b) = (ev(a)?, ev(b)?);
            match o {
                '+' | '-' => {
                    if a.d != b.d {
                        return Err("Estás mezclando unidades distintas".into());
                    }
                    let cero = b.u.as_ref().map_or(0.0, |u| u.cero);
                    let bv = if a.u.as_ref().is_some_and(|u| u.cero != 0.0) { b.v - cero } else { b.v };
                    Cant { v: if *o == '+' { a.v + bv } else { a.v - bv }, d: a.d, u: a.u.or(b.u) }
                }
                '*' | '/' => {
                    let div = *o == '/';
                    let mut d = a.d;
                    for (x, y) in d.iter_mut().zip(b.d) {
                        *x = if div { x.checked_sub(y) } else { x.checked_add(y) }.ok_or("Unidad demasiado grande")?;
                    }
                    if div && b.v == 0.0 && a.v.is_finite() {
                        return Err("No se puede dividir entre cero".into());
                    }
                    Cant { v: if div { a.v / b.v } else { a.v * b.v }, d, u: unir(&a, &b, div, d) }
                }
                _ => {
                    if b.d != SIN {
                        return Err("El exponente no puede llevar unidades".into());
                    }
                    let mut d = SIN;
                    for (x, y) in d.iter_mut().zip(a.d) {
                        let p = y as f64 * b.v;
                        if p.fract() != 0.0 || p.abs() > 60.0 {
                            return Err("Esa potencia no vale para esta unidad".into());
                        }
                        *x = p as i8;
                    }
                    let u = a.u.filter(|_| d != SIN && b.v.fract() == 0.0 && b.v > 0.0).map(|u| Unidad {
                        nombre: match b.v as i32 {
                            1 => u.nombre,
                            2 => u.nombre + "²",
                            3 => u.nombre + "³",
                            n => format!("{}^{n}", u.nombre),
                        },
                        factor: u.factor.powf(b.v),
                        cero: 0.0,
                    });
                    Cant { v: a.v.powf(b.v), d, u }
                }
            }
        }
        Exp::Partes(v) => {
            for (x, cs) in v {
                let mut todas = true;
                for c in cs {
                    todas = todas && cumple(c, env, grados)?;
                }
                if todas {
                    return ev(x);
                }
            }
            return Err("Ningún trozo cubre ese valor".into());
        }
        Exp::Int(a, b, f, x) => {
            let (a, b) = (ev(a)?.v, ev(b)?.v);
            if a.is_nan() || b.is_nan() {
                return Err("Los límites de la integral deben ser números".into());
            }
            let mut env = env.clone();
            let mut f = |v| {
                env.v.insert(x.clone(), Cant::num(v));
                valor(f, &env, grados).map(|c| c.v)
            };
            let finita = a.is_finite() && b.is_finite();
            Cant::num(limpio(if finita { integrar(&mut f, a, b) } else { calculo::impropia(&mut f, a, b) }?))
        }
        Exp::Fun(n, args) if n == "@" => {
            let hay = ev(&args[1])?.v.is_finite();
            if hay { ev(&args[0])? } else { Cant::num(f64::NAN) }
        }
        Exp::Fun(n, _) if n == "vec" => return Err(NO_VECTOR.into()),
        Exp::Fun(n, args) => {
            let a = ev(&args[0])?;
            if matches!(n.as_str(), "abs" | "round" | "floor" | "ceil") {
                let f: fn(f64) -> f64 = match n.as_str() {
                    "abs" => f64::abs,
                    "round" => f64::round,
                    "floor" => f64::floor,
                    _ => f64::ceil,
                };
                let (k, c) = a.u.as_ref().map_or((1.0, 0.0), |u| (u.factor, u.cero));
                return Ok(Cant { v: f(a.visible()) * k + c, ..a });
            }
            if n == "sqrt" {
                return valor(
                    &Exp::Bin('^', Box::new(Exp::Val(a)), Box::new(Exp::Val(Cant::num(0.5)))),
                    env,
                    grados,
                );
            }
            if a.d != SIN {
                return Err(format!("«{n}» no admite unidades"));
            }
            let x = a.v;
            let k = if grados { std::f64::consts::PI / 180.0 } else { 1.0 };
            // El símbolo ° ya convierte a radianes
            let con_simbolo = calculo::con_simbolo(&args[0]);
            let r = if con_simbolo { x } else { x * k };
            Cant::num(match n.as_str() {
                "sin" | "sen" => limpio(r.sin()),
                "cos" => limpio(r.cos()),
                "tan" | "tg" => {
                    if limpio(r.cos()) == 0.0 {
                        f64::NAN
                    } else {
                        limpio(r.tan())
                    }
                }
                "sec" => 1.0 / limpio(r.cos()),
                "csc" => 1.0 / limpio(r.sin()),
                "cot" => limpio(r.cos()) / limpio(r.sin()),
                "asin" | "arcsin" | "arcsen" => x.asin() / k,
                "acos" | "arccos" => x.acos() / k,
                "atan" | "arctan" => x.atan() / k,
                "sinh" => x.sinh(),
                "cosh" => x.cosh(),
                "tanh" => x.tanh(),
                "asinh" => x.asinh(),
                "acosh" => x.acosh(),
                "atanh" => x.atanh(),
                "ln" => x.ln(),
                "log" => match args.get(1) {
                    Some(b) => x.ln() / ev(b)?.v.ln(),
                    None => x.log10(),
                },
                "exp" => x.exp(),
                "cbrt" => x.cbrt(),
                "binom" => {
                    let k = ev(args.get(1).ok_or("Falta un número")?)?;
                    if k.d != SIN || [x, k.v].iter().any(|v| *v < 0.0 || v.fract() != 0.0) {
                        return Err("La combinatoria necesita dos enteros, de 0 en adelante".into());
                    }
                    // Multiplicar y dividir a la vez deja siempre un entero.
                    let (k, mut r) = (k.v.min(x - k.v), 1.0);
                    let mut i = 1.0;
                    while i <= k && f64::is_finite(r) {
                        r = r * (x - k + i) / i;
                        i += 1.0;
                    }
                    if k < 0.0 { 0.0 } else { r }
                }
                "root" => {
                    let y = ev(args.get(1).ok_or("Falta el número de la raíz")?)?.v;
                    if y < 0.0 && x % 2.0 != 0.0 { -(-y).powf(1.0 / x) } else { y.powf(1.0 / x) }
                }
                n => {
                    let base = n.strip_prefix("log_").ok_or_else(|| format!("No conozco la función «{n}»"))?;
                    let base = match base.parse::<f64>() {
                        Ok(b) => b,
                        Err(_) => ev(&Exp::Var(base.into()))?.v,
                    };
                    x.ln() / base.ln()
                }
            })
        }
    })
}

fn cumple(Comp(a, o, b): &Comp, env: &Entorno, grados: bool) -> Result<bool, String> {
    let (a, b) = (valor(a, env, grados)?.v, valor(b, env, grados)?.v);
    Ok(match o {
        '<' => a < b,
        '>' => a > b,
        '≤' => a <= b,
        '≥' => a >= b,
        '≠' => a != b,
        _ => a == b,
    })
}

/// Gauss-Kronrod de 15 puntos, partiendo por la mitad donde más error queda.
pub fn integrar(f: &mut dyn FnMut(f64) -> Result<f64, String>, a: f64, b: f64) -> Result<f64, String> {
    const X: [f64; 8] = [0.991455371120813, 0.949107912342759, 0.864864423359769, 0.741531185599394, 0.586087235467691, 0.405845151377397, 0.207784955007898, 0.0];
    const K: [f64; 8] = [0.022935322010529, 0.063092092629979, 0.104790010322250, 0.140653259715525, 0.169004726639267, 0.190350578064785, 0.204432940075298, 0.209482141084728];
    const G: [f64; 4] = [0.129484966168870, 0.279705391489277, 0.381830050505119, 0.417959183673469];
    let mut tramo = |a: f64, b: f64| -> Result<(f64, f64, f64, f64), String> {
        let (c, h) = ((a + b) / 2.0, (b - a) / 2.0);
        let (mut k, mut g) = (0.0, 0.0);
        for i in 0..8 {
            let y = if i == 7 { f(c)? } else { f(c - h * X[i])? + f(c + h * X[i])? };
            k += K[i] * y;
            if i % 2 == 1 {
                g += G[i / 2] * y;
            }
        }
        Ok((a, b, k * h, ((k - g) * h).abs()))
    };
    let mut v = vec![tramo(a, b)?];
    for _ in 0..200 {
        let (total, error) = v.iter().fold((0.0, 0.0), |s, t| (s.0 + t.2, s.1 + t.3));
        if error <= 1e-11 + 1e-12 * total.abs() {
            break;
        }
        let i = (0..v.len()).max_by(|&i, &j| v[i].3.total_cmp(&v[j].3)).unwrap_or(0);
        let (a, b, ..) = v.swap_remove(i);
        let m = (a + b) / 2.0;
        v.push(tramo(a, m)?);
        v.push(tramo(m, b)?);
    }
    let (total, error) = v.iter().fold((0.0, 0.0), |s, t| (s.0 + t.2, s.1 + t.3));
    if !total.is_finite() || error > 1e-4 * (1.0 + total.abs()) {
        return Err("La integral no tiene un valor finito".into());
    }
    Ok(total)
}

/// Quita el ruido de coma flotante: sin(π) es 0.
fn limpio(v: f64) -> f64 {
    if v.abs() < 1e-14 { 0.0 } else { v }
}

pub fn texto_num(v: f64) -> String {
    if v == 0.0 {
        return "0".into();
    }
    let a = v.abs();
    if !(1e-6..1e15).contains(&a) {
        let s = format!("{v:.8e}");
        let (m, e) = s.split_once('e').unwrap_or((&s, "0"));
        let m = if m.contains('.') { m.trim_end_matches('0').trim_end_matches('.') } else { m };
        return format!("{m}×10^{e}");
    }
    let dec = (9 - a.log10().floor() as i32).clamp(0, 10) as usize;
    let s = format!("{v:.dec$}");
    if s.contains('.') { s.trim_end_matches('0').trim_end_matches('.').into() } else { s }
}

pub fn texto_cant(c: &Cant) -> Result<String, String> {
    let v = c.visible();
    if v.is_nan() {
        return Err("El resultado no está definido".into());
    }
    if v.is_infinite() {
        return Err("El resultado es demasiado grande".into());
    }
    let u = match &c.u {
        Some(u) => u.nombre.clone(),
        None if c.d == SIN => return Ok(texto_num(v)),
        None => match UNIDADES.iter().find(|u| u.3 == c.d && u.1 == 1.0 && u.2 == 0.0) {
            Some(u) => u.0.split(' ').next().unwrap_or("").into(),
            None => c.d.iter().zip(SI).filter(|(e, _)| **e != 0)
                .map(|(e, n)| if *e == 1 { n.to_string() } else { format!("{n}^{e}") })
                .collect::<Vec<_>>().join("·"),
        },
    };
    if c.d == DINERO {
        return Ok(format!("{v:.2} {u}"));
    }
    Ok(format!("{} {u}", texto_num(v)))
}

// ---------------------------------------------------------------- Líneas de la hoja

fn leer(s: &str, cx: &Ctx) -> Result<Exp, String> {
    let t = cx.simbolos(s)?;
    Lec { t: &t, i: 0, prof: 0, abs: false, aj: cx.aj, env: cx.env }.todo()
}

/// Lo que vale un dato escrito en un cuadro, como «1/6» o «0,25».
pub fn cuanto(s: &str, aj: &Ajustes) -> Result<f64, String> {
    let env = Entorno::default();
    let c = valor(&leer(s, &Ctx { env: &env, aj, letra: false })?, &env, aj.grados)?;
    if c.d == SIN && c.v.is_finite() { Ok(c.v) } else { Err("No es un número".into()) }
}

/// «f(x)» a la izquierda del «=»: nombre de la función y su variable.
fn definicion(s: &str, letra: bool) -> Option<(String, String)> {
    let (f, a) = s.trim().strip_suffix(')')?.split_once('(')?;
    let una = |s: &str| {
        let s = s.trim();
        let s = if letra { s.to_lowercase() } else { s.into() };
        (s.chars().count() == 1 && s.chars().all(char::is_alphabetic)).then_some(s)
    };
    Some((una(f)?, una(a)?))
}

/// Nombre de variable a la izquierda del «=»; también acepta f(x).
fn nombre(s: &str, letra: bool) -> Option<String> {
    if let Some((f, _)) = definicion(s, letra) {
        return Some(f);
    }
    let base = s.trim();
    let (n, sub) = base.split_once('_').unwrap_or((base, ""));
    let ok = !n.is_empty()
        && n.chars().all(char::is_alphabetic)
        && sub.chars().all(char::is_alphanumeric)
        && !es_funcion(n)
        && !matches!(n, "pi" | "π" | "e");
    ok.then(|| if letra { base.to_lowercase() } else { base.into() })
}

/// Analiza una línea; si declara una variable o una función la añade al entorno.
pub fn linea(texto: &str, letra: bool, env: &mut Entorno, aj: &Ajustes) -> Value {
    if let Some(base) = sin_anotacion(texto) {
        let mut r = linea(base, letra, env, aj);
        r["texto"] = json!(format!("{}{}", r["texto"].as_str().unwrap_or(base), &texto[base.len()..]));
        return r;
    }
    let antes = env.clone();
    // «ln(» a mano se confunde con «h(»; si nadie ha definido h, es un logaritmo.
    let c: Vec<char> = texto.chars().collect();
    let es_h = |i: usize| c[i] == 'h' && i > 0 && c.get(i + 1) == Some(&'(') && !c[i - 1].is_alphabetic();
    if letra && (0..c.len()).any(es_h) && !env.f.iter().any(|f| f.nombre == "h") {
        let t: String = (0..c.len()).map(|i| if es_h(i) { "ln".into() } else { c[i].to_string() }).collect();
        return linea(&t, letra, env, aj);
    }
    // «log_x(» es casi siempre un «ln(», y nadie integra solo π: es una x. Se avisa por si acaso.
    if letra {
        let t = texto.replace("log_x(", "ln(");
        let t = x_por_pi(&t).unwrap_or(t);
        if t != texto {
            let mut r = linea(&t, letra, env, aj);
            r["dudoso"] = json!(true);
            return r;
        }
    }
    let r = linea_directa(texto, letra, env, aj);
    let tiene = |k: &str, que: &[&str]| r[k].as_array().is_some_and(|e| e.iter().any(|v| v.as_str().is_some_and(|v| que.contains(&v))));
    let raro = tiene("ejes", &["s", "o", "l", "i", "b", "q"]) || tiene("par", &["o", "l", "i"])
        // Una z junto a x e y casi siempre es un 2.
        || tiene("par", &["z"])
        || tiene("par", &["s", "b"]) && texto.contains(['S', 'B']);
    if letra && (r["tipo"] == "error" || raro) {
        // Letras que a mano se confunden con cifras. Solo se prueban si lo leído no tiene sentido.
        let dudoso = por_palabras(texto, |c| match c {
            'S' | 's' => '5', 'O' | 'o' => '0', 'l' | 'I' | 'i' | '|' => '1', 'Z' | 'z' => '2', 'B' => '8', 'q' => '9', 'b' if r["tipo"] == "error" || r["clase"] == "ec" => '6',
            c => c,
        });
        if dudoso != texto {
            let mut env2 = antes;
            let mut r2 = linea_directa(&dudoso, letra, &mut env2, aj);
            if r2["tipo"] != "error" {
                *env = env2;
                r2["dudoso"] = json!(true);
                r2["texto"] = json!(dudoso);
                return r2;
            }
        }
    }
    r
}

/// «∫_0^(1)2pi dx» sin ninguna x dentro: el π es una x mal leída.
fn x_por_pi(s: &str) -> Option<String> {
    let sin = s.strip_suffix('=').unwrap_or(s);
    let (_, _, f) = partir_integral(sin)?;
    if !sin.ends_with("dx") || f.contains('x') || !f.contains("pi") || variable(&f) != Some('x') {
        return None;
    }
    let fin = sin.len() - 2;
    Some(format!("{}{}{}", &s[..fin - f.len()], f.replace("pi", "x"), &s[fin..]))
}

const PARAMETROS: usize = 6;

/// Reparte las letras sin valor entre ejes y parámetros (los que llevan deslizador).
fn repartir(libres: &BTreeSet<String>, n: &str, eje: Option<&str>) -> Result<(Vec<String>, Vec<String>), String> {
    let largas: Vec<_> = libres.iter().filter(|v| v.chars().count() > 1 && !v.contains('_')).map(|v| format!("«{v}»")).collect();
    if !largas.is_empty() {
        return Err(format!("Sin declarar todavía: {}", largas.join(", ")));
    }
    let hay = |v: &str| v != n && libres.contains(v);
    let ejes: Vec<String> = match eje {
        Some(e) => vec![e.into()],
        None if hay("x") && hay("y") => vec!["x".into(), "y".into()],
        None => match ["x", "y", "z", "t", "θ", "r", "u", "s"].into_iter().find(|v| hay(v)) {
            Some(v) => vec![v.into()],
            None if n == "z" && libres.len() == 2 => libres.iter().cloned().collect(),
            None if n == "y" => vec!["x".into()],
            None => libres.iter().take(1).cloned().collect(),
        },
    };
    let par: Vec<String> = libres.iter().filter(|v| !ejes.contains(v)).cloned().collect();
    if par.len() > PARAMETROS {
        return Err(format!("Hay demasiadas letras sin valor: {}", par.join(", ")));
    }
    Ok((ejes, par))
}

/// Lo que la página necesita para dibujar y volver a pedir una gráfica.
fn dibujable(clase: &str, expr: &str, texto: &str, n: &str, ejes: Vec<String>, par: Vec<String>, letra: bool, env: &Entorno) -> Value {
    let vars: serde_json::Map<_, _> = env.v.iter().filter(|(k, _)| !ejes.contains(k)).map(|(k, c)| (k.clone(), json!(c.v))).collect();
    let funs: Vec<_> = env.f.iter().map(|f| json!([f.nombre, f.par, f.texto])).collect();
    json!({"tipo": "grafica", "clase": clase, "dim": if clase == "fun" { ejes.len() + 1 } else { 2 }, "expr": expr, "ejes": ejes,
        "par": par, "nombre": n, "vars": vars, "funs": funs, "letra": letra, "texto": texto})
}

fn sin_valor(e: &Exp, env: &Entorno) -> BTreeSet<String> {
    let mut l = BTreeSet::new();
    libres(e, env, &mut l);
    l
}

/// «<=» y parecidos, como un solo signo.
fn normal(s: &str) -> String {
    s.replace("<=", "≤").replace("=<", "≤").replace(">=", "≥").replace("=>", "≥")
}

/// La ecuación sin la nota final que dice qué se hace a los dos lados: «2x=8 (÷2)», «x-4=6 (+4)».
/// «(-4)» no se toca, porque «6(-4)» también es una multiplicación.
fn sin_anotacion(texto: &str) -> Option<&str> {
    let t = texto.trim_end().strip_suffix(')')?;
    let mut nivel = 1;
    let (k, _) = t.char_indices().rev().find(|(_, c)| {
        nivel += match c { ')' => 1, '(' => -1, _ => 0 };
        nivel == 0
    })?;
    let base = t[..k].trim_end();
    let (izq, der) = base.rsplit_once(['=', '<', '>', '≤', '≥'])?;
    let nota = match t[k + 1..].trim_start().chars().next()? {
        '÷' | '*' | '/' | '×' | '·' | ':' => true,
        // «f(+4)» es una función; «6(+4)» no lo escribe nadie para multiplicar.
        '+' => der.ends_with(|c: char| c.is_ascii_digit() || ")xy".contains(c)),
        _ => false,
    };
    (nota && !izq.trim().is_empty() && !der.trim().is_empty()).then_some(base)
}

fn linea_directa(texto: &str, letra: bool, env: &mut Entorno, aj: &Ajustes) -> Value {
    let error = |m: String| json!({"tipo": "error", "mensaje": m, "texto": texto});
    let nada = || json!({"tipo": "nada", "texto": texto});
    let limpia = normal(texto);
    if hay_comparador(&limpia) {
        return region(&limpia, texto, letra, env, aj).unwrap_or_else(error);
    }
    let partes: Vec<&str> = partir_fuera(&limpia, &['=']).0.into_iter().map(str::trim).collect();
    let ult = partes.len() - 1;
    if partes[0].is_empty() || ult == 0 && !partes[0].starts_with('∫') {
        return nada();
    }
    if ult == 0 || partes[ult].is_empty() {
        let expr = partes[ult.saturating_sub(1)];
        let e = match leer(expr, &Ctx { env, aj, letra }) {
            Ok(e) => e,
            Err(m) => return error(m),
        };
        if con_vector(&e) {
            return match vectorial(&e, env, aj.grados).and_then(|v| v.iter().map(texto_cant).collect::<Result<Vec<_>, _>>()) {
                Ok(v) => json!({"tipo": "resultado", "componentes": if v.len() > 1 { json!(v) } else { Value::Null }, "resultado": if v.len() > 1 { format!("({})", v.join("; ")) } else { v.concat() }, "texto": texto}),
                Err(m) => error(m),
            };
        }
        // Una derivada sin valores se responde con su fórmula, y se puede dibujar.
        if deriva(&e) {
            let mut libre = env.clone();
            let c: Vec<char> = expr.chars().collect();
            for (.., x) in (0..c.len()).filter_map(|i| operador(&c, i)) {
                libre.v.remove(&x.to_string());
            }
            let l = sin_valor(&e, &libre);
            if !l.is_empty() {
                let mut r = repartir(&l, "", None).ok().filter(|r| r.0.len() == 1)
                    .map_or_else(|| json!({"texto": texto}), |(ejes, par)| dibujable("fun", expr, texto, "y", ejes, par, letra, &libre));
                r["tipo"] = json!("resultado");
                r["calculo"] = json!(true);
                r["resultado"] = json!(calculo::texto(&calculo::simple(&e)));
                return r;
            }
        }
        // Una cuenta con letras sin valor se responde operada: 3y-y es 2y.
        let l = sin_valor(&e, env);
        if ult > 0 && !l.is_empty() && !matches!(e, Exp::Int(..)) && l.iter().all(|n| n.chars().count() == 1 || n.contains('_')) {
            if let Some(t) = calculo::algebra(&e, expr, env, aj.grados) {
                return json!({"tipo": "resultado", "algebra": true, "ejes": l, "resultado": t, "texto": texto});
            }
        }
        // Una integral sola también se dibuja, con su área.
        let mut area = match &e {
            Exp::Int(_, _, _, x) => repartir(&sin_valor(&e, env), "", x.split('#').next())
                .map(|(ejes, par)| dibujable("int", expr, texto, "y", ejes, par, letra, env)).ok(),
            _ => None,
        };
        // Con deslizadores y sin gráfica todavía, el resultado es el de sus valores iniciales, 1.
        if let Some(a) = area.as_mut().filter(|_| ult > 0) {
            let mut uno = env.clone();
            let par = a["par"].as_array().into_iter().flatten().filter_map(Value::as_str);
            uno.v.extend(par.map(|p| (p.to_string(), Cant::num(1.0))));
            if let Ok(c) = valor(&e, &uno, aj.grados) {
                a["inicial"] = if c.v.is_infinite() { json!(if c.v > 0.0 { "∞" } else { "-∞" }) } else { json!(c.v) };
            }
        }
        if let Some(a) = area.as_ref().filter(|a| ult == 0 || a["par"].as_array().is_some_and(|p| !p.is_empty())) {
            return a.clone();
        }
        let escrito = |c: &Cant| match c.v {
            v if v.is_infinite() && expr.contains('∞') => Ok(if v > 0.0 { "∞ (diverge)" } else { "-∞ (diverge)" }.to_string()),
            _ => texto_cant(c),
        };
        return match valor(&e, env, aj.grados).and_then(|c| Ok((escrito(&c)?, c))) {
            Ok((t, c)) => {
                let exacto = if c.d == SIN && c.u.is_none() { calculo::exacto(&e, expr, c.v, env, aj.grados) } else { None };
                if ult >= 2 {
                    if let Some(n) = nombre(partes[ult - 2], letra) {
                        env.v.insert(n, c);
                    }
                }
                let mut r = area.unwrap_or_else(|| json!({"texto": texto}));
                r["tipo"] = json!("resultado");
                r["calculo"] = json!(deriva(&e) || integra(&e));
                r["resultado"] = json!(t);
                r["exacto"] = json!(exacto);
                r
            }
            Err(m) => error(m),
        };
    }
    if partes.len() > 2 {
        return nada();
    }
    let (mut izq, mut der) = (partes[0], partes[1]);
    // x² = y se lee como y = x²
    if nombre(izq, letra).is_none_or(|n| env.v.contains_key(&n)) && nombre(der, letra).is_some_and(|n| !env.v.contains_key(&n)) {
        std::mem::swap(&mut izq, &mut der);
    }
    let def = definicion(izq, letra);
    // Dentro de f(x), la x es la suya aunque antes se haya escrito x = 5.
    let tapada = def.as_ref().and_then(|d| env.v.remove_entry(&d.1));
    let r = igualdad(izq, der, def.as_ref(), &limpia, texto, letra, env, aj);
    env.v.extend(tapada);
    r.unwrap_or_else(error)
}

#[allow(clippy::too_many_arguments)]
fn igualdad(izq: &str, der: &str, def: Option<&(String, String)>, limpia: &str, texto: &str, letra: bool, env: &mut Entorno, aj: &Ajustes) -> Result<Value, String> {
    let d = leer(der, &Ctx { env, aj, letra })?;
    let mut l = sin_valor(&d, env);
    let Some(n) = nombre(izq, letra) else {
        let i = leer(izq, &Ctx { env, aj, letra })?;
        l.extend(sin_valor(&i, env));
        // Igualdad ya completa, como 2+3=5: no hay nada que añadir.
        if l.is_empty() {
            return Ok(json!({"tipo": "nada", "texto": texto}));
        }
        // x²+y²=4 es una curva aunque no se despeje.
        if l.contains("x") && l.contains("y") {
            return region(limpia, texto, letra, env, aj);
        }
        return despejar(&i, &d, &l, texto, env, aj);
    };
    if let Some((f, x)) = def {
        env.f.retain(|q| q.nombre != *f);
        env.f.push(Funcion { nombre: f.clone(), par: x.clone(), exp: d, texto: der.into() });
        env.v.remove(f);
        let (ejes, par) = repartir(&l, f, Some(x))?;
        return Ok(dibujable("fun", der, texto, f, ejes, par, letra, env));
    }
    // x = cos(x): la incógnita está a los dos lados.
    if l.len() == 1 && l.contains(&n) {
        return despejar(&Exp::Var(n), &d, &l, texto, env, aj);
    }
    l.remove(&n);
    if l.is_empty() {
        let c = valor(&d, env, aj.grados)?;
        let r = json!({"tipo": "variable", "nombre": n, "valor": texto_cant(&c)?, "numero": c.visible(), "simple": der.parse::<f64>().is_ok(), "texto": texto});
        env.v.insert(n, c);
        return Ok(r);
    }
    let (ejes, par) = repartir(&l, &n, None)?;
    let g = dibujable("fun", der, texto, &n, ejes, par, letra, env);
    // Guardada para «y'» y «dy/dx», sin que «y(» deje de ser una multiplicación.
    if let [x] = g["ejes"].as_array().map_or(&[][..], |e| e) {
        let nombre = format!("{n}'");
        env.f.retain(|q| q.nombre != nombre);
        env.f.push(Funcion { nombre, par: x.as_str().unwrap_or("x").into(), exp: d, texto: der.into() });
    }
    Ok(g)
}

fn deriva(e: &Exp) -> bool {
    matches!(e, Exp::Fun(n, _) if n == "@") || hijos(e).into_iter().any(deriva)
}

fn integra(e: &Exp) -> bool {
    matches!(e, Exp::Int(..)) || hijos(e).into_iter().any(integra)
}

/// Una ecuación con una sola incógnita se resuelve.
fn despejar(izq: &Exp, der: &Exp, l: &BTreeSet<String>, texto: &str, env: &Entorno, aj: &Ajustes) -> Result<Value, String> {
    match l.first() {
        Some(x) if l.len() == 1 && (x.chars().count() == 1 || x.contains('_')) => {
            let (r, exacto) = calculo::resolver(izq, der, x, env, aj.grados)?;
            Ok(json!({"tipo": "resultado", "clase": "ec", "ejes": [x], "resultado": r, "exacto": exacto, "texto": texto}))
        }
        _ => Err("Deja sola una variable a un lado del «=»".into()),
    }
}

/// Desigualdades y curvas sin despejar: una zona del plano.
fn region(limpia: &str, texto: &str, letra: bool, env: &Entorno, aj: &Ajustes) -> Result<Value, String> {
    let mut plano = env.clone();
    plano.v.remove("x");
    plano.v.remove("y");
    let mut l = BTreeSet::new();
    for Comp(a, _, b) in comparaciones(limpia, &Ctx { env: &plano, aj, letra })? {
        libres(&a, &plano, &mut l);
        libres(&b, &plano, &mut l);
    }
    if !l.contains("x") && !l.contains("y") {
        return Ok(json!({"tipo": "nada", "texto": texto}));
    }
    let par: BTreeSet<String> = l.into_iter().filter(|v| v != "x" && v != "y").collect();
    let (_, par) = repartir(&par, "", Some("x"))?;
    Ok(dibujable("reg", limpia, texto, "y", vec!["x".into(), "y".into()], par, letra, &plano))
}

/// «y > x, y < 4»: todas se tienen que cumplir. Una coma entre cifras es decimal.
fn comparaciones(s: &str, cx: &Ctx) -> Result<Vec<Comp>, String> {
    let con = |p: &str| p.contains(['<', '>', '≤', '≥', '≠', '=']);
    let mut trozos: Vec<String> = vec![];
    for p in partir_fuera(s, &[',', ';']).0 {
        match trozos.last_mut() {
            Some(u) if !con(p) || !con(u) => *u = format!("{u},{p}"),
            _ => trozos.push(p.into()),
        }
    }
    let mut v = vec![];
    for t in trozos {
        v.extend(cx.condicion(&t)?);
    }
    if v.iter().any(|c| c.1 == '≠') {
        return Err("«≠» solo se puede usar dentro de una llave".into());
    }
    Ok(v)
}

/// Cuenta en vertical: números apilados sobre una raya, de arriba abajo.
pub fn vertical(filas: &[String], aj: &Ajustes) -> Result<String, String> {
    let env = Entorno::default();
    let cx = Ctx { env: &env, aj, letra: true };
    let mut total: Option<Exp> = None;
    for f in filas {
        let f = f.trim();
        let op = f.chars().next().filter(|c| "+-*/÷×x".contains(*c));
        let resto = op.map_or(f, |c| &f[c.len_utf8()..]);
        let e = Exp::Val(valor(&leer(resto, &cx)?, &env, false)?);
        total = Some(match total {
            None if op == Some('-') => Exp::Neg(Box::new(e)),
            None => e,
            Some(t) => Exp::Bin(
                match op.unwrap_or('+') { '÷' => '/', '×' | 'x' => '*', c => c },
                Box::new(t),
                Box::new(e),
            ),
        });
    }
    texto_cant(&valor(&total.ok_or("No hay números")?, &env, false)?)
}

/// Una ecuación lista para evaluarse muchas veces, para las gráficas.
pub struct Hoja {
    exp: Exp,
    /// Diferencia de cada desigualdad, positiva dentro, y su signo.
    conds: Vec<(Exp, char)>,
    limites: Option<(Exp, Exp, Exp)>,
    env: Entorno,
    grados: bool,
}

impl Hoja {
    pub fn nueva(v: &Value, aj: &Ajustes) -> Result<Self, String> {
        let letra = v["letra"] == true;
        let expr = v["expr"].as_str().ok_or("Falta la ecuación")?;
        let mut env = Entorno {
            v: v["vars"].as_object().into_iter().flatten().filter_map(|(k, v)| Some((k.clone(), Cant::num(v.as_f64()?)))).collect(),
            f: vec![],
        };
        for f in v["funs"].as_array().into_iter().flatten() {
            let (Some(n), Some(p), Some(t)) = (f[0].as_str(), f[1].as_str(), f[2].as_str()) else { continue };
            let tapada = env.v.remove_entry(p);
            let exp = leer(t, &Ctx { env: &env, aj, letra });
            env.v.extend(tapada);
            // Si la ecuación la necesita, ya se quejará al leerla.
            let Ok(exp) = exp else { continue };
            env.f.push(Funcion { nombre: n.into(), par: p.into(), exp, texto: String::new() });
        }
        let cx = Ctx { env: &env, aj, letra };
        let (mut conds, mut limites, mut exp) = (vec![], None, Exp::Val(Cant::num(0.0)));
        if v["clase"] == "reg" {
            for Comp(a, o, b) in comparaciones(expr, &cx)? {
                let (a, b) = if matches!(o, '<' | '≤') { (b, a) } else { (a, b) };
                conds.push((Exp::Bin('-', Box::new(a), Box::new(b)), o));
            }
        } else {
            exp = leer(expr, &cx)?;
        }
        if v["clase"] == "int" {
            let entera = exp.clone();
            let Exp::Int(a, b, mut f, x) = exp else { return Err("No es una integral".into()) };
            cambiar(&mut f, &x, &Exp::Var(x.split('#').next().unwrap_or("x").into()))?;
            limites = Some((*a, *b, entera));
            exp = *f;
        }
        Ok(Hoja { exp, conds, limites, env, grados: aj.grados })
    }

    fn poner(&mut self, n: &str, v: f64) {
        match self.env.v.get_mut(n) {
            Some(c) => *c = Cant::num(v),
            None => {
                self.env.v.insert(n.into(), Cant::num(v));
            }
        }
    }

    pub fn en(&mut self, puntos: &[(&str, f64)]) -> Option<f64> {
        for (n, v) in puntos {
            self.poner(n, *v);
        }
        valor(&self.exp, &self.env, self.grados).ok().map(|c| c.v).filter(|v| v.is_finite())
    }

    pub fn condiciones(&self) -> Vec<char> {
        self.conds.iter().map(|c| c.1).collect()
    }

    pub fn lado(&mut self, k: usize, x: f64, y: f64) -> Option<f64> {
        self.poner("x", x);
        self.poner("y", y);
        valor(&self.conds[k].0, &self.env, self.grados).ok().map(|c| c.v).filter(|v| v.is_finite())
    }

    /// Desde, hasta y valor de la integral.
    pub fn integral(&self) -> Result<(f64, f64, f64), String> {
        let (a, b, todo) = self.limites.as_ref().ok_or("No es una integral")?;
        let v = |e: &Exp| valor(e, &self.env, self.grados).map(|c| c.v);
        Ok((v(a)?, v(b)?, v(todo)?))
    }

    /// Valores del eje donde alguna condición «x < 2» cambia de trozo.
    pub fn quiebres(&self, eje: &str) -> Vec<f64> {
        fn ir(e: &Exp, eje: &str, h: &Hoja, o: &mut Vec<f64>) {
            if let Exp::Partes(v) = e {
                for Comp(a, _, b) in v.iter().flat_map(|p| &p.1) {
                    for (x, otro) in [(a, b), (b, a)] {
                        let suelto = matches!(x, Exp::Var(n) if n == eje) && !contiene(otro, eje);
                        if let Some(c) = suelto.then(|| valor(otro, &h.env, h.grados).ok()).flatten() {
                            o.push(c.v);
                        }
                    }
                }
            }
            hijos(e).into_iter().for_each(|a| ir(a, eje, h, o));
        }
        let mut o = vec![];
        ir(&self.exp, eje, self, &mut o);
        o.sort_by(f64::total_cmp);
        o.dedup();
        o
    }
}

fn contiene(e: &Exp, n: &str) -> bool {
    matches!(e, Exp::Var(v) if v == n) || hijos(e).into_iter().any(|a| contiene(a, n))
}

#[cfg(test)]
mod pruebas {
    use super::*;

    fn aj() -> Ajustes {
        Ajustes { grados: false, monedas: [("EUR".to_string(), 0.5)].into() }
    }
    fn hoja(ls: &[&str], letra: bool) -> Value {
        let mut env = Entorno::default();
        let mut u = Value::Null;
        for l in ls {
            let t = if letra { latex_a_texto(l) } else { l.to_string() };
            u = linea(&t, letra, &mut env, &aj());
        }
        u
    }
    fn res(l: &str) -> String {
        let r = hoja(&[l], false);
        r["resultado"].as_str().map_or_else(|| r.to_string(), Into::into)
    }

    #[test]
    fn forma_exacta() {
        let r = |t: &str| linea(t, false, &mut Entorno::default(), &Ajustes { grados: false, monedas: Default::default() })["exacto"].as_str().unwrap_or("-").to_string();
        let mut mal = false;
        for (t, e) in [
            ("2pi+3pi=", "5π"), ("1+π+π=", "2π+1"), ("2π+1=", "-"), ("π/2+π/3=", "5π/6"), ("1/3+1/6=", "1/2"), ("4/6=", "2/3"), ("1-5/3=", "-2/3"), ("(2/3)^(-2)=", "9/4"),
            ("π*π=", "π^2"), ("1/π+1/π=", "2/π"), ("1/(2π)+1/π=", "3/(2π)"), ("sin(π/6)=", "1/2"), ("atan(1)=", "π/4"), ("∫_2^(4)(x^(2)-3x)dx=", "2/3"), ("∫_0^(1)4/(1+x^2)dx=", "π"),
            ("3x=1", "x = 1/3"), ("6x^2-5x+1=0", "x₁ = 1/3,  x₂ = 1/2"),
            // Con e, raíces y logaritmos.
            ("∫_0^((pi)/(2))cos(x)e^(sin(x))dx=", "e-1"), ("∫_0^1 x*e^(x^2)dx=", "(e-1)/2"), ("∫_0^1 x*e^x dx=", "-"), ("∫_0^2 x*e^x dx=", "e^2+1"), ("∫_1^2 ln(x)dx=", "2ln(2)-1"), ("∫_1^e ln(x)/x dx=", "1/2"),
            ("∫_0^1 1/(x+1)dx=", "ln(2)"), ("∫_1^2 1/(x+1)dx=", "ln(3/2)"), ("∫_0^1 e^x/(e^x+1)dx=", "ln(e+1)-ln(2)"), ("∫_0^π e^x dx=", "e^(π)-1"), ("∫_0^1 sin(x)dx=", "1-cos(1)"), ("∫_0^1 e^(-x)dx=", "1-1/e"),
            ("∫_0^(π/4)tan(x)dx=", "ln(2)/2"), ("∫_0^(π/3)sin(x)^2dx=", "π/6-√(3)/8"), ("∫_0^1 sqrt(x+1)dx=", "(4√(2)-2)/3"), ("∫_0^1 x*sin(x)dx=", "sin(1)-cos(1)"), ("∫_0^2 1/(1+x^2)dx=", "arctan(2)"), ("∫_0^1 e^(x/2)dx=", "2√(e)-2"),
            ("sqrt(8)=", "2√(2)"), ("1/sqrt(2)=", "√(2)/2"), ("sqrt(2)*sqrt(6)=", "2√(3)"), ("sin(π/3)=", "√(3)/2"), ("tan(π/6)=", "√(3)/3"), ("sin(45°)=", "√(2)/2"), ("cos(5π/6)=", "-√(3)/2"), ("ln(8)-ln(2)=", "2ln(2)"), ("e^2*e=", "e^3"), ("ln(e^3)+1/2=", "7/2"),
            ("x^2=2", "x₁ = -√(2),  x₂ = √(2)"), ("x^2-x-1=0", "x₁ = (1-√(5))/2,  x₂ = (1+√(5))/2"), ("x^2+2x-2=0", "x₁ = -1-√(3),  x₂ = √(3)-1"),
            // Sin primitiva sencilla, o con un salto en medio, no se inventa nada.
            ("∫_0^1 e^(x^2)dx=", "-"), ("∫_0^1 sin(x^2)dx=", "-"), ("sqrt(2)+0.0001234567=", "-"), ("1.718281828=", "-"),
            // Lo que ya está dicho, lo entero y lo que no es exacto se queda en decimal.
            ("1/3=", "-"), ("2π=", "-"), ("2+3=", "-"), ("sqrt(2)=", "-"), ("e+1=", "-"), ("3cos(1)*2=", "-"), ("ln(5)=", "-"), ("2^(1/3)=", "-"), ("5 m/3=", "-"), ("200+10%=", "-"), ("(1/3)^40=", "-"), ("0.3333333*2=", "-"),
        ] {
            if r(t) != e { println!("MAL {t}: {} y no {e}", r(t)); mal = true }
        }
        assert!(!mal);
    }

    #[test]
    fn forma_exacta_en_grados() {
        let r = |t: &str| linea(t, false, &mut Entorno::default(), &Ajustes { grados: true, monedas: Default::default() })["exacto"].as_str().unwrap_or("-").to_string();
        let mut mal = false;
        for (t, e) in [("sin(60)=", "√(3)/2"), ("tan(30)=", "√(3)/3"), ("sin(45°)=", "√(2)/2"), ("sin(π/3)=", "-"), ("atan(1)=", "-"), ("∫_0^((pi)/(2))cos(x)e^(sin(x))dx=", "-"), ("∫_0^1 e^x dx=", "e-1"), ("∫_0^1 1/(1+x^2)dx=", "π/4")] {
            if r(t) != e { println!("MAL {t}: {} y no {e}", r(t)); mal = true }
        }
        assert!(!mal);
    }

    #[test]
    fn algebra() {
        for (t, e) in [
            ("3y-y=", "2y"), ("2x+3x-x=", "4x"), ("2(x+3)-x=", "x+6"), ("(x+1)^2=", "x^2+2x+1"), ("(a+b)(a-b)=", "a^2-b^2"), ("(a+b)^2=", "a^2+2ab+b^2"), ("x*x^2=", "x^3"),
            ("x/2+x/3=", "5x/6"), ("6x^2/(2x)=", "3x"), ("1/x+1/x=", "2/x"), ("1/(2x)+1/x=", "3/(2x)"), ("3y-3y=", "0"), ("y-3y=", "-2y"), ("0.5x+0.2x=", "0.7x"), ("πr+πr=", "2πr"), ("5+x-2=", "x+3"),
            ("sin(x)+sin(x)=", "2sin(x)"), ("sqrt(x)*sqrt(x)=", "x"),
        ] {
            let r = linea(t, false, &mut Entorno::default(), &Ajustes { grados: false, monedas: Default::default() });
            assert_eq!(r["resultado"].as_str(), Some(e), "{t} {r}");
        }
        // Con valor se calcula, y lo que ya está operado no se repite.
        let (mut env, aj) = (Entorno::default(), Ajustes { grados: false, monedas: Default::default() });
        for t in ["x+1=", "2+x=", "x*3=", "hola+hola="] {
            assert_eq!(linea(t, false, &mut env, &aj)["tipo"], "error", "{t}");
        }
        linea("y=4", false, &mut env, &aj);
        assert_eq!(linea("3y-y=", false, &mut env, &aj)["resultado"], "8");
        assert_eq!(linea("y*x+x=", false, &mut env, &aj)["resultado"], "5x");
    }

    #[test]
    fn aritmetica() {
        for (a, b) in [
            ("12+35=", "47"), ("2+3*4=", "14"), ("(2+3)*4=", "20"), ("-2^2=", "-4"), ("2^3^2=", "512"), ("2^-1=", "0.5"),
            ("10/4=", "2.5"), ("0.1+0.2=", "0.3"), ("5!=", "120"), ("200+10%=", "220"), ("50%*80=", "40"), ("1,500+1=", "1501"),
            ("7,5*2=", "15"), ("sqrt(16)=", "4"), ("√9=", "3"), ("|3-5|=", "2"), ("sin(pi)=", "0"), ("sin(30°)=", "0.5"),
            ("log(1000)=", "3"), ("log_2 8=", "3"), ("ln(e)=", "1"), ("2(3+1)=", "8"), ("1/3=", "0.3333333333"),
            ("sin^-1(1)=", "1.570796327"), ("2pi=", "6.283185307"), ("10^20=", "1×10^20"),
        ] {
            assert_eq!(res(a), b, "{a}");
        }
    }

    #[test]
    fn combinatoria() {
        for (t, v) in [
            ("C(5,2)=", "10"), ("5C2=", "10"), ("5 C 2 =", "10"), ("C(5; 2)=", "10"), ("C(52, 5)=", "2598960"), ("C(5,0)=", "1"), ("C(2,5)=", "0"), ("^5C_2=", "10"), ("C_5^2=", "10"), ("C^5_2=", "10"),
            ("5!/(2!*3!)=", "10"), ("3C(5,2)+1=", "31"), ("10C3*0.5^10=", "0.1171875"), ("C(5,2)^2=", "100"), ("5C2^2=", "100"), ("C(3+2,4/2)=", "10"), ("C(C(4,2),2)=", "15"), ("(2+3)C2=", "10"), ("4C2*5C2=", "60"),
            ("sin(1,5)=", "0.9974949866"), ("20 °C en °F=", "68 °F"), ("C(60,30)=", "1.18264582×10^17"), ("x*C(5,2)+x=", "11x"),
        ] {
            assert_eq!(res(t), v, "{t}");
        }
        for (t, v) in [
            ("\\binom { 5 } { 2 } =", "10"), ("\\binom { 5 } { 2 } \\binom { 3 } { 1 } =", "30"), ("5 C 2 =", "10"), ("5 c 2 =", "10"), ("C ( 5 , 2 ) =", "10"), ("c ( 5 , 2 ) =", "10"), ("^ { 5 } C _ { 2 } =", "10"), ("{ } _ { 5 } C _ { 2 } =", "10"),
            ("C _ { 5 } ^ { 2 } =", "10"), ("C _ { 2 } ^ { 5 } =", "10"), ("C ^ { 5 } _ { 2 } =", "10"), ("C _ { 5 , 2 } =", "10"), ("3 \\times ^ { 5 } C _ { 2 } =", "30"), ("\\frac { 5 ! } { 2 ! 3 ! } =", "10"),
            ("\\binom { 1 0 } { 3 } ( 0 . 5 ) ^ { 1 0 } =", "0.1171875"),
        ] {
            assert_eq!(hoja(&[t], true)["resultado"], v, "{t}");
        }
        // Una C con valor sigue siendo esa letra.
        assert_eq!(hoja(&["C = 3", "2C="], false)["resultado"], "6");
        assert_eq!(hoja(&["C_2 = 3", "5C_2="], false)["resultado"], "15");
        assert_eq!(hoja(&["c = 3", "5 c ^ { 2 } ="], true)["resultado"], "45");
        assert_eq!(hoja(&["n = 5", "k = 2", "nCk="], false)["resultado"], "10");
        assert_eq!(hoja(&["n = 5", "k = 2", "C(n,k)="], false)["resultado"], "10");
        for t in ["C(5.5,2)=", "C(-1,2)=", "5C2.5=", "C(5,2,1)="] {
            assert_eq!(hoja(&[t], false)["tipo"], "error", "{t}");
        }
        for t in ["C", "C=", "C(=", "C(,)=", "C_=", "C^=", "C_5^=", ")C2=", "^C_2=", "()C2=", "5C", "°C2=", "C(C(C(=", "cC(1,2)="] {
            hoja(&[t], false);
            hoja(&[t], true);
        }
    }

    #[test]
    fn vectores() {
        for (t, v) in [
            ("(5;2)=", "(5; 2)"), ("(5;2)+(1;3)=", "(6; 5)"), ("(5;2)-(1;3)=", "(4; -1)"), ("3(6;2)=", "(18; 6)"), ("-(6;2)/4=", "(-1.5; -0.5)"), ("(5;2)*(4;1)=", "22"), ("(5;2)(4;1)=", "22"),
            ("|(3;4)|=", "5"), ("(1;2;3)*(4;5;6)+1=", "33"), ("(1;2)*((3;4)+(1;1))=", "14"),
        ] {
            assert_eq!(res(t), v, "{t}");
        }
        for t in ["(5;2)+1=", "(5;2)+(1;2;3)=", "1/(5;2)=", "(5;2)^2=", "(5;2)!=", "sin((5;2))=", "(5;x)=", "y=(5;2)x", "v=(5;2)", "(;2)=", "(5;)="] {
            assert_eq!(hoja(&[t], false)["tipo"], if t.starts_with("y=") { "grafica" } else { "error" }, "{t}");
        }
        assert_eq!(en_vector("3C(6,2)+C(-1,2)="), "3(6;2)+(-1;2)=");
    }

    #[test]
    fn unidades() {
        for (a, b) in [
            ("50 m in feet=", "164.0419948 ft"), ("5 km + 300 m=", "5.3 km"), ("100 km / 2 h=", "50 km/h"),
            ("3 m * 2 m=", "6 m²"), ("20 °C en °F=", "68 °F"), ("-5°C in K=", "268.15 K"), ("10 kg * 9.8 m/s^2 in N=", "98 N"),
            ("90 km/h in m/s=", "25 m/s"), ("5 in in cm=", "12.7 cm"), ("$20 in EUR=", "10.00 EUR"), ("2 h + 30 min=", "2.5 h"),
        ] {
            assert_eq!(res(a), b, "{a}");
        }
        assert_eq!(hoja(&["5 m + 2 s ="], false)["tipo"], "error");
    }

    #[test]
    fn letra_a_mano() {
        for (a, b) in [
            ("1 2 + 3 5 =", "47"), ("3 \\times ( 4 - 1 ) =", "9"), ("2 5 0 \\div 4 =", "62.5"), ("5 0 m i n f e e t =", "164.0419948 ft"),
            ("\\frac { 1 } { 2 } + \\frac { 1 } { 4 } =", "0.75"), ("\\sqrt { 1 6 } =", "4"), ("\\sqrt [ 3 ] { 2 7 } =", "3"),
            ("\\operatorname { s i n } ( 3 0 ^ { \\circ } ) =", "0.5"), ("S + 2 =", "7"), ("2 ^ { 3 } =", "8"), ("3 y - y =", "2y"), ("\\frac { x } { 2 } + \\frac { x } { 3 } =", "5x/6"),
        ] {
            assert_eq!(hoja(&[a], true)["resultado"], b, "{a}");
        }
        assert_eq!(hoja(&["S + 2 ="], true)["dudoso"], true);
        assert_eq!(hoja(&["X = S", "x + 1 ="], true)["resultado"], "6");
    }

    #[test]
    fn variables_y_graficas() {
        assert_eq!(hoja(&["precio = 120", "precio * 3 ="], false)["resultado"], "360");
        assert_eq!(hoja(&["a = 2", "b = 3", "ab ="], false)["resultado"], "6");
        assert_eq!(hoja(&["x + 1 =", "x = 5"], false)["tipo"], "variable");
        assert_eq!(hoja(&["x + 1 ="], false)["tipo"], "error");
        assert_eq!(hoja(&["total = precio * 3"], false)["tipo"], "error");
        assert_eq!(hoja(&["2+3=5"], false)["tipo"], "nada");
        let g = hoja(&["a = 2", "y = a x^2"], false);
        assert_eq!((&g["tipo"], &g["dim"]), (&json!("grafica"), &json!(2)));
        assert_eq!(Hoja::nueva(&g, &aj()).unwrap().en(&[("x", 3.0)]), Some(18.0));
        assert_eq!(hoja(&["x^2 = y"], false)["expr"], "x^2");
        assert_eq!(hoja(&["z = x + y"], false)["dim"], 3);
        assert_eq!(hoja(&["f(x) = sin x"], false)["tipo"], "grafica");
    }

    #[test]
    fn letras_con_deslizador() {
        for (t, ejes, par) in [
            ("y=e^(ax)-4", json!(["x"]), json!(["a"])), ("y=mx+b", json!(["x"]), json!(["b", "m"])), ("f(x)=a sin(bx)", json!(["x"]), json!(["a", "b"])),
            ("x=a y^2", json!(["y"]), json!(["a"])), ("z=a x^2+y", json!(["x", "y"]), json!(["a"])), ("y=t^2", json!(["t"]), json!([])), ("y > ax", json!(["x", "y"]), json!(["a"])),
        ] {
            let g = hoja(&[t], false);
            assert_eq!((&g["ejes"], &g["par"]), (&ejes, &par), "{t} {g}");
        }
        assert_eq!(hoja(&["y = a \\operatorname { s i n } ( b x )"], true)["par"], json!(["a", "b"]));
    }

    /// Valor en x de la última línea.
    fn en(ls: &[&str], x: f64) -> Option<f64> {
        let g = hoja(ls, false);
        Hoja::nueva(&g, &aj()).unwrap_or_else(|e| panic!("{e}: {g}")).en(&[("x", x)])
    }

    #[test]
    fn compuestas() {
        let fg = ["f(x)=x^2+1", "g(x)=3x"];
        assert_eq!(hoja(&[fg[0], fg[1], "f(g(2))="], false)["resultado"], "37");
        assert_eq!(hoja(&[fg[0], fg[1], "(f∘g)(2)="], false)["resultado"], "37");
        assert_eq!(en(&[fg[0], fg[1], "y=g(f(x))"], 2.0), Some(15.0));
        assert_eq!(en(&[fg[0], fg[1], "h(x)=f(x)-g(x)", "y=h(x+1)"], 1.0), Some(-1.0));
        // La x declarada antes no se cuela en la función.
        assert_eq!(hoja(&["x=5", "f(x)=x^2", "f(3)="], false)["resultado"], "9");
        assert_eq!(hoja(&["y=f(x)+1"], false)["mensaje"], "Define antes f(x)");
        assert_eq!(hoja(&["f(x)=a x", "y=f(x)+1"], false)["par"], json!(["a"]));
    }

    #[test]
    fn a_trozos() {
        let f = "f(x)={2x-1, x>=2; 4x+5, x<2}";
        assert_eq!((en(&[f], 2.0), en(&[f], 1.0)), (Some(3.0), Some(9.0)));
        assert_eq!(hoja(&[f, "f(2)+f(0)="], false)["resultado"], "8");
        let g = "y={1,5 si 0<x<=1; x en otro caso}";
        assert_eq!((en(&[g], 1.0), en(&[g], 0.0)), (Some(1.5), Some(0.0)));
        assert_eq!(en(&["y={x, x>0"], -1.0), None);
        let h = Hoja::nueva(&hoja(&["y={x, x<a; 2, x>=3}"], false), &aj()).unwrap();
        assert_eq!(h.quiebres("x"), [3.0]);
    }

    #[test]
    fn integrales() {
        for (t, v) in [
            ("∫_0^2 x^2 dx=", "2.666666667"), ("∫_(0)^(pi) sin(x)dx=", "2"), ("2∫_0^1 xdx + 1=", "2"), ("∫_1^e 1/x dx=", "1"),
            ("∫_0^1 ∫_0^2 x y dy dx=", "1"), ("∫_0^1 1/sqrt(x) dx=", "2"), ("∫_0^3 dx=", "3"),
        ] {
            assert_eq!(res(t), v, "{t}");
        }
        assert_eq!(hoja(&["\\int _ { 0 } ^ { 2 } x ^ { 2 } d x ="], true)["resultado"], "2.666666667");
        assert_eq!(hoja(&["∫_(-1)^1 1/x dx="], false)["tipo"], "error");
        assert_eq!(hoja(&["∫_0^1 1/x dx="], false)["tipo"], "error");
        assert_eq!(hoja(&["∫ x dx ="], false)["mensaje"], "La integral necesita sus dos límites");
        let g = hoja(&["∫_0^a x dx"], false);
        assert_eq!((&g["clase"], &g["par"], &g["ejes"]), (&json!("int"), &json!(["a"]), &json!(["x"])));
        // Con una letra libre no hay resultado fijo, pero sí el de a = 1.
        let g = hoja(&["∫_a^3 2x dx="], false);
        assert_eq!((&g["tipo"], g["inicial"].as_f64().map(|v| (v * 1e9).round())), (&json!("grafica"), Some(8e9)));
        assert_eq!(en(&["y=∫_0^x 2t dt"], 3.0).map(|v| (v * 1e9).round()), Some(9e9));
    }

    #[test]
    fn desigualdades() {
        for t in ["y>x^2", "y <= 2x+1", "x^2+y^2=4", "1<x<3", "y>x, y<4", "x^2+y^2 ≤ r^2"] {
            assert_eq!(hoja(&[t], false)["clase"], "reg", "{t}");
        }
        assert_eq!(hoja(&["3<5"], false)["tipo"], "nada");
        assert_eq!(hoja(&["x+2=5"], false)["resultado"], "x = 3");
    }

    #[test]
    fn valor_absoluto() {
        for (t, v) in [("|-3|+2=", "5"), ("2|-3|=", "6"), ("|-2||-3|=", "6"), ("||-3|-5|=", "2"), ("(2|-3|)|-1|=", "6"), ("|(1-3)(2)|=", "4"), ("∫_0^(2pi)|cos(3x)|dx=", "4")] {
            assert_eq!(res(t), v, "{t}");
        }
        assert_eq!(hoja(&["y=2|x|-1"], false)["tipo"], "grafica");
        assert_eq!(hoja(&["|3="], false)["mensaje"], "Falta cerrar el valor absoluto");
    }

    #[test]
    fn piezas_de_integral() {
        let p = |a: &str, b: &str, f: &str| Some((a.to_string(), b.to_string(), f.to_string()));
        assert_eq!(partir_integral("∫_3^(5)2xdx"), p("3", "5", "2x"));
        assert_eq!(partir_integral("∫^(2)_(-1)X^(2)dx"), p("-1", "2", "x^(2)"));
        assert_eq!(partir_integral("∫_3^(5)2**x"), p("3", "5", "2x"));
        for s in ["∫", "∫_", "∫_dx", "∫_3dx", "∫_(3dx", "∫_3^(5)dx", "∫^(5)xdx", "xdx"] {
            assert_eq!(partir_integral(s), None, "{s}");
        }
        assert_eq!(repasar_parentesis("(z_x^(2)-3)^(2)", "2x^(2)-3x"), "(2x^(2)-3x)^(2)");
        assert_eq!(repasar_parentesis("ln[2+x^(2)]", "2+x^(2)"), "ln(2+x^(2))");
        assert_eq!(repasar_parentesis("sin(x)(x+1)", "2x^(2)-3x"), "sin(x)(x+1)");
        assert_eq!(repasar_parentesis("2x", "x+1"), "2x");
        assert_eq!((variable("ln(2+x^(2))"), variable("e^(t)"), variable("3"), variable("ax")), (Some('x'), Some('t'), Some('x'), None));
    }

    #[test]
    fn letra_dudosa() {
        assert_eq!(arreglar("y=e^(a+)-4"), "y=e^(ax)-4");
        assert_eq!(arreglar("y=e^(at)-4"), "y=e^(ax)-4");
        assert_eq!(arreglar("z=x^(+)y"), "z=x^(+)y");
        assert_eq!(arreglar("y=tan(t)"), "y=tan(x)");
        assert_eq!(arreglar("∫_2^(3)2*dt="), "∫_2^(3)2xdx=");
        assert_eq!(arreglar("((i)/(4))sin(x)"), "((1)/(4))sin(x)");
        assert_eq!(arreglar("((i)/(4))+i"), "((i)/(4))+i");
        assert_eq!(arreglar("2*d="), "2*d=");
        assert_eq!(arreglar("f(t)=t^(2)"), "f(t)=t^(2)");
        assert_eq!(condicion_a_mano("X≥Z").as_deref(), Some("x≥2"));
        let r = hoja(&["y = x ^ { 2 } - z x"], true);
        assert_eq!((&r["texto"], &r["dudoso"]), (&json!("y=x^(2)-2x"), &json!(true)));
    }

    #[test]
    fn cuenta_vertical() {
        let f = |v: &[&str]| vertical(&v.iter().map(|s| s.to_string()).collect::<Vec<_>>(), &aj());
        assert_eq!(f(&["12", "35", "+3"]).unwrap(), "50");
        assert_eq!(f(&["100", "-30", "×2"]).unwrap(), "140");
    }

    #[test]
    fn no_se_rompe_con_basura() {
        for s in ["=", "((((=", "+=", "x=", "sin=", "3..4=", "^2=", "°=", "$=", "in=", "5 in in=", "|=", "log_=", "€€=", "{", "y={", "y={;}", "∫", "∫_", "∫_^", "∫_0^", "∫_0^1dx", "∫_0^1 x", "<", "x<", "y≥", "f()=", "f(x)=", "(f∘", "≤≥<>", "y=∫_(0", "f(x)=f(x)", "'", "f'", "f'(", "y'=", "d/dx", "d/dx=", "d/dx(", "((d)/(dx", "d/dx d/dx d/dx x=", "∞", "∞=", "∫_∞^∞ x dx=", "x=x", "x^x=0", "sqrt[", "√[](", "(,)", "d^", "x!=6"] {
            hoja(&[s], false);
            hoja(&[s], true);
        }
        hoja(&[&format!("{}1=", "(".repeat(5000))], false);
        hoja(&[&format!("{}1=", "-".repeat(5000))], false);
    }

    #[test]
    fn sin_errores_callados() {
        for (t, v) in [
            ("3 1/2=", "3.5"), ("-3 1/2=", "-3.5"), ("2*1 1/4=", "2.5"), ("3(1/2)=", "1.5"), ("sqrt[3](27)=", "3"), ("√[3](8)+1=", "3"), ("∛(27)=", "3"),
            ("1.5e3=", "1500"), ("sin(1,5)=", "0.9974949866"), ("2^(1,5)=", "2.828427125"), ("(1,000)+1=", "1001"), ("2x_1=", ""), ("x²3=", ""),
        ] {
            if !v.is_empty() {
                assert_eq!(res(t), v, "{t}");
            }
        }
        for t in ["(1,2)+(3,4)=", "2(1,5)=", "(1,2,3)=", "5 3=", "2 3/2=", "log(8,2)="] {
            assert_eq!(hoja(&[t], false)["tipo"], "error", "{t}");
        }
        assert_eq!(hoja(&["3 \\frac { 1 } { 2 } ="], true)["resultado"], "3.5");
        assert_eq!(hoja(&["2 \\frac { 3 } { 2 } ="], true)["resultado"], "3");
        assert_eq!(hoja(&["\\frac { 1 , 5 } { 3 } ="], true)["resultado"], "0.5");
        for (t, v) in [("\\int_{3}^{5}2\\pi dx=", "16"), ("\\int_{3}^{5}\\log_{x}(x)dx=", "2.751352696")] {
            let r = hoja(&[t], true);
            assert_eq!((&r["resultado"], &r["dudoso"]), (&json!(v), &json!(true)), "{t}");
        }
        assert_eq!(hoja(&["\\int_{0}^{1}\\pi x dx="], true)["dudoso"], Value::Null);
    }

    #[test]
    fn hasta_el_infinito() {
        for (t, v) in [
            ("∫_0^∞ (2-3e^(-x)) dx=", "∞ (diverge)"), ("∫_0^∞ e^(-x) dx=", "1"), ("∫_(-∞)^∞ e^(-x^2) dx=", "1.772453851"), ("∫_1^∞ 1/x^2 dx=", "1"),
            ("∫_1^∞ 1/x dx=", "∞ (diverge)"), ("∫_1^∞ x^2 dx=", "∞ (diverge)"), ("∫_0^∞ e^x dx=", "∞ (diverge)"), ("∫_(-∞)^0 e^x dx=", "1"),
            ("∫_∞^0 e^(-x) dx=", "-1"), ("∫_0^∞ x^6 e^(-x) dx=", "720"), ("∫_0^∞ e^(-(x-50)^2) dx=", "1.772453851"), ("∫_(-∞)^0 x dx=", "-∞ (diverge)"),
            ("∫_1^∞ 1/√(x) dx=", "∞ (diverge)"), ("1/∞=", "0"),
        ] {
            assert_eq!(res(t), v, "{t}");
        }
        for t in ["∫_0^∞ sin(x) dx=", "∫_(-∞)^∞ x dx=", "∫_0^∞ 1/x dx=", "∫_1^∞ x^(-1.01) dx=", "∫_0^∞ e^x/(1+e^x) cos(x) dx=", "∞-∞="] {
            assert_eq!(hoja(&[t], false)["tipo"], "error", "{t}");
        }
        assert_eq!(hoja(&["\\int _ { 0 } ^ { \\infty } e ^ { - x } d x ="], true)["resultado"], "1");
    }

    #[test]
    fn derivadas() {
        for (t, v) in [
            ("d/dx(x^2)=", "2x"), ("d/dx (x^2-5x+6)=", "2x-5"), ("d/dx(x^3/3)=", "x^2"), ("d/dx(x/3)=", "1/3"), ("d/dx x sin(x)=", "sin(x)+x·cos(x)"),
            ("d/dx((x^2+1)^3)=", "6x·(x^2+1)^2"), ("d/dx ln(x)=", "1/x"), ("d/dx √(x)=", "1/(2√(x))"), ("d/dx e^(2x)=", "2e^(2x)"), ("d/dx 2^x=", "ln(2)·2^x"),
            ("d^2/dx^2(x^4)=", "12x^2"), ("d/dt(a t^2)=", "2a·t"), ("d/dx(5)=", "0"), ("d/dx(x^2)*3=", "6x"), ("d/dx cos(x)=", "-sin(x)"), ("d/dx(1/x)=", "-1/x^2"),
            ("d/dx(x^(1/3))=", "1/(3x^(2/3))"), ("d/dx(∫_0^x sin(t)/t dt)=", "sin(x)/x"), ("d/dx(x)/x=", "1/x"),
        ] {
            assert_eq!(res(t), v, "{t}");
        }
        assert_eq!(hoja(&["\\frac { d } { d x } ( x ^ { 3 } ) ="], true)["resultado"], "3x^2");
        assert_eq!(hoja(&["\\frac { d ^ { 2 } } { d x ^ { 2 } } x ^ { 3 } ="], true)["resultado"], "6x");
        let f = "f(x)=x^3-3x";
        for (t, v) in [("f'(x)=", "3x^2-3"), ("f'(2)=", "9"), ("f''(2)=", "12"), ("df/dx=", "3x^2-3"), ("f'(x+1)=", "3(x+1)^2-3"), ("2f'(2)+1=", "19"), ("f'(x)=0", "x₁ = -1,  x₂ = 1")] {
            assert_eq!(hoja(&[f, t], false)["resultado"], v, "{t}");
        }
        assert_eq!(hoja(&["f ( x ) = x ^ { 3 }", "f ^ { \\prime } ( 2 ) ="], true)["resultado"], "12");
        assert_eq!(hoja(&["y=x^2", "dy/dx="], false)["resultado"], "2x");
        assert_eq!(hoja(&["y=x^2", "y'="], false)["resultado"], "2x");
        assert_eq!(hoja(&["x=5", "d/dx(x^2)="], false)["resultado"], "2x");
        assert_eq!(en(&[f, "y=f'(x)"], 2.0), Some(9.0));
        assert_eq!(en(&["f(x)=x", "y=f(x)+1", "f(x)=x^2", "y=3x"], 2.0), Some(6.0));
        // Donde la función no existe o tiene un pico, tampoco hay derivada.
        for (g, t) in [("f(x)=ln(x)", "f'(-1)="), ("f(x)=|x|", "f'(0)="), ("f(x)={x/2,x>=2;4x,x<2}", "f'(2)="), ("f(x)=x!", "f'(x)="), ("g(x)=x", "f'(x)="), ("a=1", "d/dx x^2+3x=")] {
            assert_eq!(hoja(&[g, t], false)["tipo"], "error", "{g} {t}");
        }
        assert_eq!(hoja(&["f(x)={x/2,x>=2;4x,x<2}", "f'(3)="], false)["resultado"], "0.5");
    }

    #[test]
    fn clases_del_panel_resolver() {
        for (t, v) in [("2+2=", false), ("2∫_0^1 x dx=", true), ("d/dx(x^2)=", true), ("∫_0^1 x dx=", true)] {
            assert_eq!(hoja(&[t], false)["calculo"], v, "{t}");
        }
        assert_eq!(hoja(&["2x=4"], false)["clase"], "ec");
    }

    /// Cada fórmula contra la pendiente medida, y su texto se tiene que poder volver a leer.
    #[test]
    fn derivadas_contra_pendiente() {
        for f in [
            "sin(x)", "cos(x^2)", "tan(x)", "sec(x)", "csc(x)", "cot(x)", "asin(x/3)", "acos(x/3)", "atan(2x)", "sinh(x)", "cosh(x)", "tanh(x)", "asinh(x)", "acosh(x+1)",
            "atanh(x/3)", "ln(3x)", "log(x)", "log(x;3)", "log_2(x)", "exp(x^2)", "sqrt(x^2+1)", "cbrt(x)", "|x-3|", "root(4;x)", "x^x", "2^(3x)", "(x+1)/(x-3)", "x^2 e^(-x)/(1+x)",
            "sin(x)^3 cos(x)", "(2x+1)^(-3/2)", "x*(x+1)*(x+2)", "3x/(2(x+1)^2)", "1/(1-1/x)", "∫_1^(x^2) ln(t) dt", "∫_0^1 e^(x t) dt", "x%", "{x^2, x<1; x^3, x≥1}", "-(x-2)^2-x(1-x)", "x/√(x)", "ln(sin(x)^2)", "π x^e",
        ] {
            for grados in [false, true] {
                let aj = Ajustes { grados, ..aj() };
                let env = Entorno::default();
                let cx = Ctx { env: &env, aj: &aj, letra: false };
                let e = leer(f, &cx).unwrap_or_else(|m| panic!("{f}: {m}"));
                let d = calculo::derivada(&e, "x", 1, grados).unwrap();
                let escrita = leer(&calculo::texto(&d), &cx).unwrap_or_else(|m| panic!("{f}: {} {m}", calculo::texto(&d)));
                let v = |e: &Exp, x: f64| {
                    let mut env = Entorno::default();
                    env.v.insert("x".into(), Cant::num(x));
                    valor(e, &env, grados).unwrap().v
                };
                for x in [0.7, 1.3, 2.2] {
                    let h = 1e-5;
                    let (m, a, b) = ((v(&e, x + h) - v(&e, x - h)) / (2.0 * h), v(&d, x), v(&escrita, x));
                    assert!((m - a).abs() < 1e-5 * (1.0 + a.abs()) && (a - b).abs() < 1e-7 * (1.0 + a.abs()), "{f} en {x} ({grados}): {m} {a} {b} {}", calculo::texto(&d));
                }
            }
        }
    }

    #[test]
    fn notas_tras_la_ecuacion() {
        for (t, v) in [("0=2x^2-4x-4 (÷2)", "x₁ = -0.7320508076,  x₂ = 2.732050808"), ("2x=8(÷2)", "x = 4"), ("x/3=5 (*3)", "x = 15"), ("x-4=6(+4)", "x = 10"), ("2x=(3+5)(÷(1+1))", "x = 4"),
            // Esto sí son cuentas.
            ("x=2x-4(-2)", "x = -8"), ("0=2x^2-4x-4(-2)", "no tiene solución real"), ("2x=3(4)", "x = 6")] {
            let r = hoja(&[t], true);
            assert_eq!(r["resultado"], v, "{t}");
            assert!(r["texto"].as_str().unwrap().ends_with(')'), "{t}");
        }
        assert_eq!(hoja(&["f(x)=x^2", "f(+3)="], true)["resultado"], "9");
        assert_eq!(hoja(&["f(x)=x^2", "y=f(+3)"], true)["valor"], "9");
        assert_eq!(hoja(&["y<2x+4 (÷2)"], true)["tipo"], "grafica");
    }

    #[test]
    fn ecuaciones() {
        for (t, v) in [
            ("2x+3=7", "x = 2"), ("x^2-4=0", "x₁ = -2,  x₂ = 2"), ("x^2=2x", "x₁ = 0,  x₂ = 2"), ("x^2+1=0", "no tiene solución real"), ("x^2-2x+1=0", "x = 1"), ("2(x+1)=2x+2", "se cumple siempre"),
            ("x+1=x", "no tiene solución"), ("x^3-6x^2+11x-6=0", "x₁ = 1,  x₂ = 2,  x₃ = 3"), ("(x-1)^2(x+2)=0", "x₁ = -2,  x₂ = 1"), ("x=cos(x)", "x = 0.7390851332"), ("e^x=5", "x = 1.609437912"),
            ("ln(x)=2", "x = 7.389056099"), ("|x-1|=3", "x₁ = -2,  x₂ = 4"), ("√(x)=3", "x = 9"), ("1/x=4", "x = 0.25"), ("1/x=0", "no encontré soluciones"), ("e^x=0", "no encontré soluciones"),
            ("sin(x)=0", "x₁ = -3.141592654,  x₂ = 0,  x₃ = 3.141592654 …"), ("cos(x)=1", "x₁ = -6.283185307,  x₂ = 0,  x₃ = 6.283185307 …"), ("5=2t-1", "t = 3"), ("x^4=16", "x₁ = -2,  x₂ = 2"),
            ("(x^2-1)/(x-1)=0", "x = -1"), ("∫_0^x 2t dt=9", "x₁ = -3,  x₂ = 3"), ("|x|=x", "tiene infinitas soluciones"), ("x^2=0", "x = 0"), ("0.1x+0.2=0.3", "x = 1"), ("(x-1)^5=0", "x = 1"),
        ] {
            assert_eq!(res(t), v, "{t}");
        }
        assert_eq!(hoja(&["a=2", "a x=8"], false)["resultado"], "x = 4");
        assert_eq!(hoja(&["ax+b=0"], false)["tipo"], "error");
        assert_eq!(hoja(&["x=5"], false)["tipo"], "variable");
        assert_eq!(hoja(&["b + 2 = 8"], true)["tipo"], "nada");
    }
}
