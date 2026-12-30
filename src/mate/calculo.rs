//! Derivadas exactas, su simplificación, ecuaciones de una incógnita e integrales hasta el infinito.
use super::*;
use std::collections::BTreeMap;
use std::f64::consts::PI;

fn num(v: f64) -> Exp {
    Exp::Val(Cant::num(v))
}
fn bin(o: char, a: Exp, b: Exp) -> Exp {
    Exp::Bin(o, Box::new(a), Box::new(b))
}
fn por(a: Exp, b: Exp) -> Exp {
    bin('*', a, b)
}
fn entre(a: Exp, b: Exp) -> Exp {
    bin('/', a, b)
}
fn elevar(a: Exp, n: f64) -> Exp {
    bin('^', a, num(n))
}
fn fun(n: &str, a: Exp) -> Exp {
    Exp::Fun(n.into(), vec![a])
}

/// La derivada junto a la función de la que sale: donde esta no existe, aquella tampoco.
pub(super) fn derivada(e: &Exp, x: &str, veces: u32, grados: bool) -> Result<Exp, String> {
    let mut d = simple(e);
    for _ in 0..veces {
        d = simple(&derivar(&d, x, grados, None)?);
        if texto(&d).len() > 20_000 {
            return Err("La derivada es demasiado larga".into());
        }
    }
    Ok(Exp::Fun("@".into(), vec![d, e.clone()]))
}

/// Un tropiezo típico al derivar o al integrar, hecho a propósito para reconocerlo en lo que escribe el usuario.
#[derive(Clone, Copy, PartialEq)]
pub(super) enum Mal {
    Cadena,
    Producto,
    Cociente,
    SinBajar,
    SinFactor,
    SinDividir,
    Constante,
    Coseno,
    Exponencial,
}

pub(super) fn derivar(e: &Exp, x: &str, grados: bool, mal: Option<Mal>) -> Result<Exp, String> {
    let d = |e: &Exp| derivar(e, x, grados, mal);
    // La derivada de lo de dentro.
    let dentro = |e: &Exp| if mal == Some(Mal::Cadena) { Ok(num(1.0)) } else { d(e) };
    if !contiene(e, x) {
        return Ok(num(0.0));
    }
    Ok(match e {
        Exp::Val(_) => num(0.0),
        Exp::Var(_) => num(1.0),
        Exp::Neg(a) => Exp::Neg(Box::new(d(a)?)),
        Exp::Porc(a) => Exp::Porc(Box::new(d(a)?)),
        Exp::Fact(_) | Exp::Conv(..) => return Err("No sé derivar esa operación".into()),
        Exp::Bin(o @ ('+' | '-'), a, b) => {
            let t = |e: &Exp| if mal == Some(Mal::Constante) && !contiene(e, x) { Ok(e.clone()) } else { d(e) };
            bin(*o, t(a)?, t(b)?)
        }
        Exp::Bin('*', a, b) if mal == Some(Mal::Producto) && contiene(a, x) && contiene(b, x) => por(d(a)?, d(b)?),
        Exp::Bin('*', a, b) => bin('+', por(d(a)?, *b.clone()), por(*a.clone(), d(b)?)),
        Exp::Bin('/', a, b) if !contiene(b, x) => entre(d(a)?, *b.clone()),
        Exp::Bin('/', a, b) if mal == Some(Mal::Cociente) && contiene(a, x) => entre(d(a)?, d(b)?),
        Exp::Bin('/', a, b) => entre(bin('-', por(d(a)?, *b.clone()), por(*a.clone(), d(b)?)), elevar(*b.clone(), 2.0)),
        Exp::Bin(_, a, b) if !contiene(b, x) => {
            let menos = literal(b).map_or_else(|| bin('-', *b.clone(), num(1.0)), |n| num(n - 1.0));
            let menos = if mal == Some(Mal::SinBajar) { *b.clone() } else { menos };
            let delante = if mal == Some(Mal::SinFactor) { num(1.0) } else { *b.clone() };
            por(por(delante, bin('^', *a.clone(), menos)), dentro(a)?)
        }
        Exp::Bin(_, a, b) if !contiene(a, x) && mal == Some(Mal::Exponencial) => por(*b.clone(), bin('^', *a.clone(), bin('-', *b.clone(), num(1.0)))),
        Exp::Bin(_, a, b) if !contiene(a, x) => {
            let ln = if matches!(&**a, Exp::Var(n) if n == "e") { num(1.0) } else { fun("ln", *a.clone()) };
            por(por(ln, e.clone()), dentro(b)?)
        }
        Exp::Bin(_, a, b) => por(e.clone(), bin('+', por(d(b)?, fun("ln", *a.clone())), entre(por(*b.clone(), d(a)?), *a.clone()))),
        // En cada cambio de trozo la derivada queda sin definir: puede haber un salto o un pico.
        Exp::Partes(v) => {
            let mut o: Vec<(Exp, Vec<Comp>)> = v.iter().flat_map(|p| &p.1)
                .map(|Comp(a, _, b)| (num(f64::NAN), vec![Comp(a.clone(), '=', b.clone())])).collect();
            for (f, cs) in v {
                o.push((d(f)?, cs.clone()));
            }
            Exp::Partes(o)
        }
        // Teorema fundamental del cálculo, con límites que también pueden moverse.
        Exp::Int(a, b, f, v) => {
            let borde = |l: &Exp| -> Result<Exp, String> {
                let dl = d(l)?;
                if dl == num(0.0) {
                    return Ok(dl);
                }
                let mut f = *f.clone();
                cambiar(&mut f, v, l)?;
                Ok(por(f, dl))
            };
            let bordes = bin('-', borde(b)?, borde(a)?);
            if !contiene(f, x) {
                return Ok(bordes);
            }
            bin('+', bordes, Exp::Int(a.clone(), b.clone(), Box::new(d(f)?), v.clone()))
        }
        Exp::Fun(n, v) if n == "@" => d(&v[0])?,
        Exp::Fun(n, v) => {
            let (u, du) = (v[0].clone(), dentro(&v[0])?);
            // En grados, el seno de x es el de x·π/180.
            let k = if grados && !con_simbolo(&u) { std::f64::consts::PI / 180.0 } else { 1.0 };
            let q = if grados { 180.0 / std::f64::consts::PI } else { 1.0 };
            let f = |n: &str| fun(n, u.clone());
            let cuad = |s: char, a: f64| bin(s, elevar(u.clone(), 2.0), num(a));
            let uno_menos = || bin('-', num(1.0), elevar(u.clone(), 2.0));
            let fuera = match n.as_str() {
                "sin" | "sen" => por(num(k), f("cos")),
                "cos" => por(num(if mal == Some(Mal::Coseno) { k } else { -k }), f("sin")),
                "tan" | "tg" => por(num(k), elevar(f("sec"), 2.0)),
                "sec" => por(num(k), por(f("sec"), f("tan"))),
                "csc" => por(num(-k), por(f("csc"), f("cot"))),
                "cot" => por(num(-k), elevar(f("csc"), 2.0)),
                "asin" | "arcsin" | "arcsen" => entre(num(q), fun("sqrt", uno_menos())),
                "acos" | "arccos" => entre(num(-q), fun("sqrt", uno_menos())),
                "atan" | "arctan" => entre(num(q), cuad('+', 1.0)),
                "sinh" => f("cosh"),
                "cosh" => f("sinh"),
                "tanh" => entre(num(1.0), elevar(f("cosh"), 2.0)),
                "asinh" => entre(num(1.0), fun("sqrt", cuad('+', 1.0))),
                "acosh" => entre(num(1.0), fun("sqrt", cuad('-', 1.0))),
                "atanh" => entre(num(1.0), uno_menos()),
                "ln" => entre(num(1.0), u.clone()),
                "log" if v.len() > 1 => return d(&entre(fun("ln", u), fun("ln", v[1].clone()))),
                "log" => entre(num(1.0), por(u.clone(), fun("ln", num(10.0)))),
                "exp" => f("exp"),
                "sqrt" => entre(num(1.0), por(num(2.0), f("sqrt"))),
                "cbrt" => entre(num(1.0), por(num(3.0), elevar(f("cbrt"), 2.0))),
                "abs" => entre(u.clone(), f("abs")),
                "root" if v.len() > 1 && !contiene(&u, x) => {
                    let r = bin('^', e.clone(), bin('-', u.clone(), num(1.0)));
                    return Ok(entre(d(&v[1])?, por(u, r)));
                }
                n => match n.strip_prefix("log_") {
                    Some(b) => entre(num(1.0), por(u.clone(), fun("ln", b.parse().map_or_else(|_| Exp::Var(b.into()), num)))),
                    None => return Err(format!("No sé derivar «{n}»")),
                },
            };
            por(fuera, du)
        }
    })
}

/// Una primitiva de las básicas: polinomios, potencias, 1/x, senos, cosenos y exponenciales de ax+b, y sus sumas.
pub(super) fn primitiva(e: &Exp, x: &str, mal: Option<Mal>) -> Option<Exp> {
    let p = |e: &Exp| primitiva(e, x, mal);
    let n = |v: f64| Some(num(v));
    // La «a» de ax+b, que pasa dividiendo.
    let pendiente = |u: &Exp| -> Option<Exp> {
        let a = simple(&derivar(u, x, false, None).ok()?);
        (!contiene(&a, x)).then(|| if mal == Some(Mal::Cadena) { num(1.0) } else { a })
    };
    let potencia = |u: &Exp, k: f64| -> Option<Exp> {
        let a = pendiente(u)?;
        Some(if k == -1.0 {
            entre(fun("ln", fun("abs", u.clone())), a)
        } else {
            let k = k + 1.0;
            entre(elevar(u.clone(), k), if mal == Some(Mal::SinDividir) { a } else { por(num(k), a) })
        })
    };
    // 1/(a²+b²x²), solo con a y b enteros.
    let arco = |u: &Exp| -> Option<Exp> {
        let [c, m, k] = polinomio(u, x, &Entorno::default(), false)?[..] else { return None };
        let (a, b) = (c.sqrt(), k.sqrt());
        (m == 0.0 && a > 0.0 && b > 0.0 && a.fract() == 0.0 && b.fract() == 0.0)
            .then(|| entre(fun("arctan", entre(por(num(b), Exp::Var(x.into())), num(a))), num(a * b)))
    };
    // 1/√(a²-x²)
    let arcoseno = |u: &Exp| -> Option<Exp> {
        let [c, m, k] = polinomio(u, x, &Entorno::default(), false)?[..] else { return None };
        (m == 0.0 && k == -1.0 && c > 0.0 && c.sqrt().fract() == 0.0).then(|| fun("arcsin", entre(Exp::Var(x.into()), num(c.sqrt()))))
    };
    // sec², csc², 1/cos² y 1/sen²
    let cuadrado = |f: &Exp| -> Option<Exp> {
        let Exp::Fun(f, v) = f else { return None };
        let q = |s: &str| fun(s, v[0].clone());
        let g = match f.as_str() {
            "sec" => q("tan"),
            "csc" => Exp::Neg(Box::new(entre(num(1.0), q("tan")))),
            _ => return None,
        };
        Some(entre(g, pendiente(&v[0])?))
    };
    if !contiene(e, x) {
        return Some(por(e.clone(), Exp::Var(x.into())));
    }
    let directa = match e {
        Exp::Var(_) => potencia(e, 1.0),
        Exp::Neg(a) => Some(Exp::Neg(Box::new(p(a)?))),
        Exp::Bin(o @ ('+' | '-'), a, b) => Some(bin(*o, p(a)?, p(b)?)),
        Exp::Bin('*', a, b) if !contiene(a, x) => p(b).map(|b| por(*a.clone(), b)),
        Exp::Bin('*', a, b) if !contiene(b, x) => p(a).map(|a| por(a, *b.clone())),
        Exp::Bin('/', a, b) if !contiene(b, x) => p(a).map(|a| entre(a, *b.clone())),
        Exp::Bin('/', a, b) if !contiene(a, x) => {
            let q = match &**b {
                Exp::Bin('^', u, k) => potencia(u, -literal(k)?).or_else(|| match &**u {
                    Exp::Fun(f, v) if literal(k) == Some(2.0) => cuadrado(&fun(match f.as_str() { "cos" => "sec", "sin" | "sen" => "csc", _ => return None }, v[0].clone())),
                    _ => None,
                }),
                Exp::Fun(f, v) if f == "sqrt" => potencia(&v[0], -0.5).or_else(|| arcoseno(&v[0])),
                Exp::Bin('*', k, u) if !contiene(k, x) => return p(&entre(entre(*a.clone(), *k.clone()), *u.clone())),
                u => potencia(u, -1.0).or_else(|| arco(u)),
            };
            q.map(|q| por(*a.clone(), q))
        }
        Exp::Bin('^', u, k) if !contiene(k, x) => literal(k).and_then(|k| potencia(u, k).or_else(|| cuadrado(u).filter(|_| k == 2.0))),
        Exp::Bin('^', a, u) if !contiene(a, x) => match mal {
            Some(Mal::Exponencial) => Some(entre(bin('^', *a.clone(), bin('+', *u.clone(), num(1.0))), bin('+', *u.clone(), num(1.0)))),
            _ => {
                let ln = if matches!(&**a, Exp::Var(n) if n == "e") { n(1.0) } else { Some(fun("ln", *a.clone())) };
                Some(entre(e.clone(), por(ln?, pendiente(u)?)))
            }
        },
        Exp::Fun(f, v) if f == "sqrt" => potencia(&v[0], 0.5),
        Exp::Fun(f, v) => {
            let s = if mal == Some(Mal::Coseno) { -1.0 } else { 1.0 };
            let g = match f.as_str() {
                "sin" | "sen" => por(num(-s), fun("cos", v[0].clone())),
                "cos" => por(num(s), fun("sin", v[0].clone())),
                "exp" => e.clone(),
                "tan" | "tg" => por(num(-1.0), fun("ln", fun("abs", fun("cos", v[0].clone())))),
                _ => return None,
            };
            Some(entre(g, pendiente(&v[0])?))
        }
        _ => None,
    };
    // x(x+1), (x²+1)²… se desarrollan antes.
    directa.or_else(|| {
        let c = polinomio(e, x, &Entorno::default(), false)?;
        let v = c.iter().enumerate().filter(|(_, c)| **c != 0.0).map(|(i, c)| Some(por(num(*c), potencia(&Exp::Var(x.into()), i as f64)?)));
        v.collect::<Option<Vec<_>>>()?.into_iter().rev().reduce(|a, b| bin('+', a, b))
    })
}

pub(super) fn con_simbolo(e: &Exp) -> bool {
    matches!(e, Exp::Bin('*', _, b) if matches!(&**b, Exp::Val(c) if c.v == std::f64::consts::PI / 180.0))
}

/// El valor de una cuenta hecha solo con números.
fn literal(e: &Exp) -> Option<f64> {
    Some(match e {
        Exp::Val(c) if c.d == SIN => c.v,
        Exp::Neg(a) => -literal(a)?,
        Exp::Bin(o, a, b) => {
            let (a, b) = (literal(a)?, literal(b)?);
            match o { '+' => a + b, '-' => a - b, '*' => a * b, '/' => a / b, _ => a.powf(b) }
        }
        _ => return None,
    }).filter(|v| v.is_finite())
}

/// 0.6666666667 es 2/3; `None` si no es una fracción sencilla.
fn fraccion(v: f64) -> Option<(f64, f64)> {
    (2..=12).map(f64::from).find(|q| v.fract() != 0.0 && (v * q - (v * q).round()).abs() < 1e-12 * (1.0 + v.abs())).map(|q| ((v * q).round(), q))
}

// ---------------------------------------------------------------- Forma exacta

/// Letras, y π, con su exponente. Vacío es un número suelto.
/// Al operar solo números también son «letras» e, «√(2)», «ln(3)», «e^(π)» o «sin(1)».
type Mono = BTreeMap<String, i32>;
/// Fracciones por monomios: 2πr+1/3 es {π·r: 2/1, 1: 1/3}. Vacío es 0.
type Exacta = BTreeMap<Mono, (i128, i128)>;

/// La suma de los términos, ya reducida. `None` si las cifras se disparan.
fn juntar(v: impl IntoIterator<Item = (Mono, i128, i128)>) -> Option<Exacta> {
    let mut o = Exacta::new();
    for (k, n, d) in v {
        let (k, n, d) = radicales(k, n, d)?;
        let (a, b) = o.get(&k).copied().unwrap_or((0, 1));
        let (n, d) = (a.checked_mul(d)?.checked_add(n.checked_mul(b)?)?, b.checked_mul(d)?);
        let (mut x, mut y) = (n.abs(), d.abs());
        while y != 0 {
            (x, y) = (y, x % y);
        }
        if n == 0 {
            o.remove(&k);
        } else if d == 0 || d.abs() / x > 1_000_000_000_000 || n.abs() / x > 1_000_000_000_000_000 {
            return None;
        } else {
            o.insert(k, (n / x * d.signum(), d.abs() / x));
        }
    }
    Some(o)
}

/// √2·√6 es 2√3, 1/√2 es √2/2 y √e·√e es e: así lo que vale lo mismo se escribe igual y se puede juntar.
fn radicales(mut m: Mono, mut n: i128, mut d: i128) -> Option<(Mono, i128, i128)> {
    if let Some(k) = m.remove("√(e)") {
        let k = k + 2 * m.remove("e").unwrap_or(0);
        m.extend([("e".to_string(), k / 2), ("√(e)".to_string(), k % 2)].into_iter().filter(|(_, k)| *k != 0));
    }
    let mut dentro = 1i128;
    for (l, k) in m.clone() {
        let Some(q) = l.strip_prefix("√(").and_then(|l| l.strip_suffix(')')?.parse::<i128>().ok()) else { continue };
        m.remove(&l);
        // √q^k = q^(k/2), y si k es impar queda una √q arriba.
        let entero = q.checked_pow(k.div_euclid(2).unsigned_abs())?;
        if k < 0 { d = d.checked_mul(entero)? } else { n = n.checked_mul(entero)? }
        if k.rem_euclid(2) == 1 {
            dentro = dentro.checked_mul(q)?;
        }
    }
    let (fuera, dentro) = cuadrados(dentro)?;
    if dentro > 1 {
        m.insert(format!("√({dentro})"), 1);
    }
    Some((m, n.checked_mul(fuera)?, d))
}

/// 72 es 6²·2: (6, 2).
fn cuadrados(mut n: i128) -> Option<(i128, i128)> {
    if n > 10_000_000_000 {
        return None;
    }
    let (mut fuera, mut f) = (1, 2);
    while f * f <= n {
        if n % (f * f) == 0 {
            n /= f * f;
            fuera *= f;
        } else {
            f += 1;
        }
    }
    Some((fuera, n))
}

/// La raíz de un número positivo sin letras.
fn raiz(a: &Exacta) -> Option<Exacta> {
    let (n, d) = suelto(a).filter(|f| f.0 >= 0)?;
    juntar([(Mono::from([(format!("√({})", n.checked_mul(d)?), 1)]), (n != 0) as i128, d)])
}

/// Si es una fracción sin letras, la fracción.
fn suelto(a: &Exacta) -> Option<(i128, i128)> {
    if a.is_empty() { return Some((0, 1)) }
    a.get(&Mono::new()).copied().filter(|_| a.len() == 1)
}

/// ln(12) es 2ln(2)+ln(3): por primos, para que ln(12)-ln(3) se reduzca.
fn logaritmo(a: &Exacta) -> Option<Exacta> {
    let (m, (n, d)) = match a.len() {
        1 => a.iter().next()?,
        0 => return None,
        _ => return letra(&format!("ln({})", texto_exacto(a, false))),
    };
    if *n <= 0 || n.max(d) > &1_000_000 {
        return None;
    }
    let mut v = vec![];
    let mut primos = |mut n: i128, a: i128, b: i128| {
        let mut f = 2;
        while n > 1 {
            if f * f > n { f = n }
            while n % f == 0 {
                n /= f;
                v.push((Mono::from([(format!("ln({f})"), 1)]), a, b));
            }
            f += 1;
        }
    };
    primos(*n, 1, 1);
    primos(*d, -1, 1);
    for (l, k) in m {
        match (l.as_str(), l.strip_prefix("√(").and_then(|l| l.strip_suffix(')'))) {
            ("e", _) => v.push((Mono::new(), *k as i128, 1)),
            (_, Some("e")) => v.push((Mono::new(), *k as i128, 2)),
            (_, Some(q)) => v.extend(logaritmo(&racional(q.parse().ok()?, 1)?)?.into_iter().map(|(m, f)| (m, f.0 * *k as i128, f.1 * 2))),
            ("π", _) => v.push((Mono::from([("ln(π)".into(), 1)]), *k as i128, 1)),
            _ => return None,
        }
    }
    juntar(v)
}

/// e elevado a algo exacto: e^(2+ln3) es 3e².
fn exponencial(a: &Exacta) -> Option<Exacta> {
    let mut o = racional(1, 1)?;
    for (m, &(n, d)) in a {
        let ln = m.keys().next().filter(|l| m.len() == 1 && m[*l] == 1 && d == 1).and_then(|l| l.strip_prefix("ln(")?.strip_suffix(')')?.parse::<i128>().ok());
        let (l, k) = match (m.is_empty(), d, ln) {
            (true, 1, _) => ("e".to_string(), n),
            (true, 2, _) => ("√(e)".to_string(), n),
            (_, _, Some(p)) => {
                let q = p.checked_pow(u32::try_from(n.unsigned_abs()).ok()?)?;
                o = multiplicar(&o, &if n > 0 { racional(q, 1)? } else { racional(1, q)? })?;
                continue;
            }
            _ => (format!("e^({})", texto_exacto(&Exacta::from([(m.clone(), (n.abs(), d))]), false)), n.signum()),
        };
        o = multiplicar(&o, &juntar([(Mono::from([(l, i32::try_from(k).ok().filter(|k| k.abs() <= 1000)?)]), 1, 1)])?)?;
    }
    Some(o)
}

/// Seno, coseno y tangente de los ángulos con valor exacto; de los demás números, tal cual.
fn trigonometrica(f: &str, a: &Exacta, v: f64, en_grados: bool) -> Option<Exacta> {
    let pi = Mono::from([("π".to_string(), 1)]);
    let vuelta = if en_grados { suelto(a).and_then(|(n, d)| racional(n, d.checked_mul(180)?)).and_then(|r| suelto(&r)) } else { a.get(&pi).copied().filter(|_| a.len() == 1).or(a.is_empty().then_some((0, 1))) };
    match vuelta {
        // En los múltiplos de π/6 y de π/4 el cuadrado es siempre una fracción sencilla.
        Some((_, 1 | 2 | 3 | 4 | 6)) => multiplicar(&raiz(&reconocer(v * v)?)?, &racional(if v < 0.0 { -1 } else { 1 }, 1)?),
        Some(_) => None,
        None if !a.keys().any(|m| m.contains_key("π")) && matches!(f, "sin" | "cos" | "tan") => letra(&format!("{f}({})", texto_exacto(a, false))),
        None => None,
    }
}

fn racional(n: i128, d: i128) -> Option<Exacta> {
    juntar([(Mono::new(), n, d)])
}

fn letra(x: &str) -> Option<Exacta> {
    juntar([(Mono::from([(x.into(), 1)]), 1, 1)])
}

fn multiplicar(a: &Exacta, b: &Exacta) -> Option<Exacta> {
    if a.len() * b.len() > 1000 {
        return None;
    }
    let v: Option<Vec<_>> = a.iter().flat_map(|(i, x)| b.iter().map(move |(j, y)| {
        let mut m = i.clone();
        for (l, k) in j {
            *m.entry(l.clone()).or_default() += k;
        }
        m.retain(|_, k| *k != 0);
        Some((m, x.0.checked_mul(y.0)?, x.1.checked_mul(y.1)?))
    })).collect();
    juntar(v?)
}

/// Solo se da la vuelta a un término suelto.
fn invertir(a: &Exacta) -> Option<Exacta> {
    let (m, (n, d)) = a.iter().next().filter(|_| a.len() == 1)?;
    juntar([(m.iter().map(|(l, k)| (l.clone(), -k)).collect(), *d, *n)])
}

/// Una fracción, o una fracción de π, a partir de su valor: sin(π/6) es 1/2.
fn reconocer(v: f64) -> Option<Exacta> {
    if v.is_nan() || v.abs() > 1e4 {
        return None;
    }
    let busca = |v: f64| (1..=360).find(|q| (v * *q as f64 - (v * *q as f64).round()).abs() < 1e-11 * *q as f64).map(|q| ((v * q as f64).round() as i128, q));
    let (n, r) = match busca(v) {
        Some((n, d)) => (n, racional(n, d)?),
        None => busca(v / PI).and_then(|(n, d)| Some((n, multiplicar(&racional(n, d)?, &letra("π")?)?)))?,
    };
    (n != 0 || v == 0.0).then_some(r)
}

/// Con `numeros`, también con e, raíces, logaritmos y ángulos conocidos, e integrando por su primitiva.
fn exacta(e: &Exp, env: &Entorno, grados: bool, numeros: bool) -> Option<Exacta> {
    let ex = |e: &Exp| exacta(e, env, grados, numeros);
    let medida = || valor(e, env, grados).ok().filter(|c| c.d == SIN && c.u.is_none()).map(|c| c.v);
    if numeros {
        let r = match e {
            Exp::Var(n) if n == "e" && !env.v.contains_key(n) => letra("e"),
            Exp::Bin('^', a, b) if matches!(&**a, Exp::Var(n) if n == "e" && !env.v.contains_key(n)) => ex(b).and_then(|b| exponencial(&b)),
            Exp::Bin('^', a, b) => ex(b).and_then(|b| suelto(&b)).filter(|b| b.1 == 2 && b.0.abs() <= 64).and_then(|(n, _)| {
                let r = raiz(&ex(a)?)?;
                let r = if n < 0 { invertir(&r)? } else { r };
                (0..n.abs()).try_fold(racional(1, 1)?, |s, _| multiplicar(&s, &r))
            }),
            Exp::Fun(f, v) => match f.as_str() {
                "@" => ex(&v[0]),
                "exp" => ex(&v[0]).and_then(|a| exponencial(&a)),
                "ln" => ex(&v[0]).and_then(|a| logaritmo(&a)),
                "sqrt" => ex(&v[0]).and_then(|a| raiz(&a)),
                "abs" => ex(&v[0]).and_then(|a| if valor(&v[0], env, grados).ok()?.v < 0.0 { multiplicar(&a, &racional(-1, 1)?) } else { Some(a) }),
                "sin" | "sen" | "cos" | "tan" | "tg" | "sec" | "csc" | "cot" => {
                    let f = match f.as_str() { "sen" => "sin", "tg" => "tan", f => f };
                    ex(&v[0]).and_then(|a| trigonometrica(f, &a, medida()?, grados && !con_simbolo(&v[0])))
                }
                "atan" | "arctan" if !grados => medida().and_then(reconocer).or_else(|| letra(&format!("arctan({})", texto_exacto(&ex(&v[0])?, false)))),
                _ => None,
            },
            // La primitiva vale en radianes; en grados, una integral con senos no se simplifica.
            Exp::Int(a, b, f, x) if !(grados && angular(f)) => amplia(f, x, 4).and_then(|p| {
                let en = |l: &Exp| {
                    let mut p = p.clone();
                    cambiar(&mut p, x, l).ok()?;
                    exacta(&p, env, false, true)
                };
                juntar(en(b)?.into_iter().map(|(m, f)| (m, f.0, f.1)).chain(en(a)?.into_iter().map(|(m, f)| (m, -f.0, f.1))))
            }),
            _ => None,
        };
        if r.is_some() {
            return r;
        }
    }
    match e {
        Exp::Val(c) if c.d == SIN && c.v == PI / 180.0 => multiplicar(&racional(1, 180)?, &letra("π")?),
        // 0.25 se guarda tal como se escribió: 25/100.
        Exp::Val(c) if c.d == SIN && c.u.is_none() => {
            let s = c.v.to_string();
            let (a, b) = s.split_once('.').unwrap_or((&s, ""));
            racional(format!("{a}{b}").parse().ok()?, 10i128.checked_pow(b.len() as u32)?)
        }
        Exp::Var(n) if n != "e" && !env.v.contains_key(n) => letra(if n == "pi" { "π" } else { n }),
        Exp::Neg(a) => multiplicar(&ex(a)?, &racional(-1, 1)?),
        Exp::Porc(a) => multiplicar(&ex(a)?, &racional(1, 100)?),
        Exp::Bin('+' | '-', _, b) if matches!(&**b, Exp::Porc(_)) => None,
        Exp::Bin(o @ ('+' | '-'), a, b) => {
            let (a, b, s) = (ex(a)?, ex(b)?, if *o == '-' { -1 } else { 1 });
            juntar(a.into_iter().map(|(k, f)| (k, f.0, f.1)).chain(b.into_iter().map(|(k, f)| (k, s * f.0, f.1))))
        }
        Exp::Bin('*', a, b) => multiplicar(&ex(a)?, &ex(b)?),
        Exp::Bin('/', a, b) => multiplicar(&ex(a)?, &invertir(&ex(b)?)?),
        Exp::Bin(_, a, b) => {
            let (mut a, n) = (ex(a)?, literal(b).filter(|n| n.fract() == 0.0 && n.abs() <= 64.0)? as i32);
            if n < 0 {
                a = invertir(&a)?;
            }
            (0..n.abs()).try_fold(racional(1, 1)?, |s, _| multiplicar(&s, &a))
        }
        _ => medida().and_then(reconocer),
    }
}

/// Si el resultado depende de medir en grados o en radianes.
fn angular(e: &Exp) -> bool {
    let trig = |n: &str| matches!(n.trim_start_matches("arc"), "sin" | "sen" | "cos" | "tan" | "tg" | "sec" | "csc" | "cot" | "asin" | "acos" | "atan");
    matches!(e, Exp::Fun(n, _) if trig(n)) || hijos(e).into_iter().any(angular)
}

/// Una primitiva también por sustitución o por partes. Lo que sale se compara después con el área calculada.
fn amplia(e: &Exp, x: &str, prof: usize) -> Option<Exp> {
    let e = &simple(e);
    if let Some(p) = primitiva(e, x, None) {
        return Some(p);
    }
    if prof == 0 || texto(e).len() > 300 {
        return None;
    }
    let p = |e: &Exp| amplia(e, x, prof - 1);
    match e {
        Exp::Neg(a) => return Some(Exp::Neg(Box::new(amplia(a, x, prof)?))),
        Exp::Bin(o @ ('+' | '-'), a, b) => return Some(bin(*o, amplia(a, x, prof)?, amplia(b, x, prof)?)),
        Exp::Bin('^', a, b) if literal(b) == Some(2.0) => if let Exp::Fun(f, v) = &**a {
            // sen² = (1-cos 2x)/2
            let s = match f.as_str() { "sin" | "sen" => '-', "cos" => '+', _ => ' ' };
            if s != ' ' {
                return p(&entre(bin(s, num(1.0), fun("cos", por(num(2.0), v[0].clone()))), num(2.0)));
            }
        },
        _ => {}
    }
    // Sustitución: si al dividir entre u' solo queda u.
    let mut us = vec![];
    fn partes(e: &Exp, x: &str, o: &mut Vec<Exp>) {
        for h in hijos(e) {
            partes(h, x, o);
        }
        if contiene(e, x) && !matches!(e, Exp::Var(_)) && !o.contains(e) {
            o.push(e.clone());
        }
    }
    partes(e, x, &mut us);
    let nueva = format!("u#{prof}");
    for u in &us {
        let Ok(du) = derivar(u, x, false, None) else { continue };
        let mut q = simple(&entre(e.clone(), simple(&du)));
        reemplazar(&mut q, u, &Exp::Var(nueva.clone()));
        if !contiene(&q, x) {
            if let Some(mut r) = amplia(&q, &nueva, prof - 1) {
                cambiar(&mut r, &nueva, u).ok()?;
                return Some(r);
            }
        }
    }
    // Por partes: el logaritmo o el polinomio se deriva y lo demás se integra.
    let mut fs = vec![];
    fn factores(e: &Exp, arriba: bool, o: &mut Vec<Exp>) {
        match e {
            Exp::Bin('*', a, b) => { factores(a, arriba, o); factores(b, arriba, o) }
            Exp::Bin('/', a, b) => { factores(a, arriba, o); factores(b, !arriba, o) }
            e => o.push(if arriba { e.clone() } else { entre(num(1.0), e.clone()) }),
        }
    }
    factores(e, true, &mut fs);
    let log = |f: &Exp| matches!(f, Exp::Fun(n, _) if matches!(n.as_str(), "ln" | "atan" | "arctan"));
    let (u, dv): (Vec<Exp>, Vec<Exp>) = if fs.iter().any(log) { fs.into_iter().partition(log) } else { fs.into_iter().partition(|f| polinomio(f, x, &Entorno::default(), false).is_some()) };
    let junta = |v: Vec<Exp>| v.into_iter().reduce(por).unwrap_or_else(|| num(1.0));
    let (u, v) = (junta(u), p(&junta(dv))?);
    if !contiene(&u, x) {
        return None;
    }
    let resto = p(&por(derivar(&u, x, false, None).ok()?, v.clone()))?;
    Some(bin('-', por(u, v), resto))
}

fn reemplazar(e: &mut Exp, viejo: &Exp, nuevo: &Exp) {
    if e == viejo {
        *e = nuevo.clone();
        return;
    }
    match e {
        Exp::Neg(a) | Exp::Fact(a) | Exp::Porc(a) => reemplazar(a, viejo, nuevo),
        Exp::Bin(_, a, b) => { reemplazar(a, viejo, nuevo); reemplazar(b, viejo, nuevo) }
        Exp::Fun(_, v) => v.iter_mut().for_each(|a| reemplazar(a, viejo, nuevo)),
        _ => {}
    }
}

/// ln(3)-ln(2) se escribe ln(3/2).
fn juntar_logaritmos(r: Exacta) -> Exacta {
    let primo = |m: &Mono| m.iter().next().filter(|(_, k)| m.len() == 1 && **k == 1).and_then(|(l, _)| l.strip_prefix("ln(")?.strip_suffix(')')?.parse::<i128>().ok());
    let (l, mut o): (Exacta, Exacta) = r.clone().into_iter().partition(|(m, _)| primo(m).is_some());
    let junto = || {
        let mcd = |mut a: i128, mut b: i128| { while b != 0 { (a, b) = (b, a % b) } a };
        let d = l.values().try_fold(1i128, |s, f| s.checked_mul(f.1 / mcd(s, f.1)))?;
        let g = l.values().fold(0, |s, f| mcd(s, f.0.abs() * (d / f.1)));
        let (mut a, mut b) = (1i128, 1i128);
        for (m, f) in &l {
            let k = f.0 * (d / f.1) / g;
            let q = primo(m)?.checked_pow(u32::try_from(k.unsigned_abs()).ok()?)?;
            if k > 0 { a = a.checked_mul(q)? } else { b = b.checked_mul(q)? }
        }
        let s = if a < b { (a, b) = (b, a); -g } else { g };
        (a <= 1000 && b <= 1000).then(|| (Mono::from([(if b == 1 { format!("ln({a})") } else { format!("ln({a}/{b})") }, 1)]), (s, d)))
    };
    match if l.len() > 1 { junto() } else { None } {
        Some((m, (s, d))) => {
            if let Some(q) = juntar([(m, s, d)]) { o.extend(q) }
            o
        }
        None => r,
    }
}

/// Un número exacto ya escrito, con un solo denominador si es el de todos: (e-1)/2.
fn texto_numero(r: Exacta) -> String {
    let r = juntar_logaritmos(r);
    let d = r.values().next().map_or(1, |f| f.1);
    if r.len() > 1 && d > 1 && r.values().all(|f| f.1 == d) && r.keys().any(|m| m.keys().any(|l| l != "π")) {
        return format!("({})/{d}", texto_exacto(&r.into_iter().map(|(m, f)| (m, (f.0, 1))).collect(), false));
    }
    texto_exacto(&r, false)
}

/// Con `decimal`, los números van con coma y no como fracción: 0.7x y no 7x/10.
fn texto_exacto(e: &Exacta, decimal: bool) -> String {
    // De mayor a menor grado, y dentro del grado por orden de letras: x²+xy+y²+x+1.
    let mut v: Vec<_> = e.iter().collect();
    v.sort_by_cached_key(|(m, _)| {
        let l = m.iter().filter(|(l, _)| *l != "π" && !l.starts_with('√'));
        (-l.clone().map(|(_, k)| k).sum::<i32>(), l.map(|(l, k)| l.repeat(k.unsigned_abs() as usize)).collect::<String>(), -m.get("π").unwrap_or(&0))
    });
    // Entre números, mejor «1-√2» que «-√2+1».
    if v.first().is_some_and(|(_, f)| f.0 < 0) && e.keys().all(|m| m.keys().all(|l| l == "π" || l == "e" || l.contains('('))) {
        if let Some(i) = v.iter().position(|(_, f)| f.0 > 0) {
            v[..=i].rotate_right(1);
        }
    }
    let mut s = String::new();
    for (m, (n, d)) in v {
        let letras = |signo: i32| {
            let mut o = String::new();
            // π va delante de las letras: 2πr.
            for (l, k) in m.iter().filter(|(l, _)| *l == "π").chain(m.iter().filter(|(l, _)| *l != "π")).filter(|(_, k)| *k * signo > 0) {
                let larga = |t: &str| t.chars().count() > 1 && !t.contains('_');
                o += if !o.is_empty() && !l.starts_with('√') && (larga(l) || larga(&o) && m.keys().any(|l| larga(l))) { "·" } else { "" };
                o += l;
                if k.abs() > 1 {
                    o += &format!("^{}", k.abs());
                }
            }
            o
        };
        let (arriba, abajo) = (letras(1), letras(-1));
        let (n1, d1) = if decimal { (texto_num(n.unsigned_abs() as f64 / *d as f64), 1) } else { (n.abs().to_string(), *d) };
        s += if *n < 0 { "-" } else if s.is_empty() { "" } else { "+" };
        s += &if n1 == "1" && !arriba.is_empty() { arriba } else { n1 + &arriba };
        s += &match (d1, abajo.is_empty()) {
            (1, true) => String::new(),
            (1, _) if abajo.chars().count() == 1 => format!("/{abajo}"),
            (1, _) => format!("/({abajo})"),
            (d, true) => format!("/{d}"),
            (d, _) => format!("/({d}{abajo})"),
        };
    }
    if s.is_empty() { "0".into() } else { s }
}

/// Sin lo que cambia al pasar una cuenta a limpio, para saber si `t` dice algo nuevo.
fn pelado(t: &str) -> String {
    t.replace("pi", "π").replace("sqrt", "√").replace(['(', ')', ' ', '*', '·'], "")
}

/// El resultado `v` en forma exacta (fracción, π, e, raíces, logaritmos), si dice algo que el decimal o la propia cuenta no digan.
pub(super) fn exacto(e: &Exp, expr: &str, v: f64, env: &Entorno, grados: bool) -> Option<String> {
    let r = exacta(e, env, grados, true).or_else(|| reconocer(v))?;
    if r.values().any(|f| f.1 >= 10_000) {
        return None;
    }
    let t = texto_numero(r);
    // Fuera de una integral, volver a escribir sin(1) no aporta nada.
    let repite = !integra(e) && ["sin(", "cos(", "tan("].iter().any(|f| t.contains(f));
    if repite || t.trim_start_matches('-').chars().all(|c| c.is_ascii_digit()) || signos(&t) == signos(expr) {
        return None;
    }
    // Lo que se va a enseñar se vuelve a leer y a calcular: si no da lo mismo que la cuenta, no se ofrece.
    let n = cuanto(&t, &Ajustes { grados: grados && !integra(e), monedas: Default::default() }).ok()?;
    ((n - v).abs() <= 1e-9 * (1.0 + v.abs())).then_some(t)
}

/// Los signos de una cuenta, en cualquier orden: cambiar solo el orden, «2+x» por «x+2», no es un resultado.
fn signos(t: &str) -> Vec<char> {
    let mut c: Vec<char> = pelado(t).replace('+', "").chars().collect();
    c.sort_unstable();
    c
}

/// Una cuenta con letras sin valor, ya operada: 3y-y es 2y. `None` si no hay nada que juntar.
pub(super) fn algebra(e: &Exp, expr: &str, env: &Entorno, grados: bool) -> Option<String> {
    let t = match exacta(e, env, grados, false) {
        Some(r) if r.len() <= 12 => texto_exacto(&r, expr.contains('.')),
        Some(_) => return None,
        None => texto(&simple(e)),
    };
    (signos(&t) != signos(expr)).then_some(t)
}

// ---------------------------------------------------------------- Simplificar

/// Un producto: numerador, denominador y factores elevados a un número.
#[derive(Clone)]
struct Prod(f64, f64, Vec<(Exp, f64)>);

impl Prod {
    fn poner(&mut self, e: Exp, n: f64) {
        match self.2.iter_mut().find(|f| f.0 == e) {
            Some(f) => f.1 += n,
            None => self.2.push((e, n)),
        }
    }

    /// Mete `e` elevado a `n`, que es entero salvo en los factores que ya no se abren.
    fn meter(&mut self, e: &Exp, n: f64) {
        if let Some(v) = literal(e).filter(|v| *v != 0.0 || n > 0.0) {
            // 1/3 se guarda como fracción; 0.333 no diría nada.
            if let (Exp::Bin('/', a, b), Some(_)) = (e, Some(v)) {
                self.meter(a, n);
                return self.meter(b, -n);
            }
            let (a, b) = fraccion(v).unwrap_or((v, 1.0));
            if n > 0.0 { self.0 *= a.powf(n); self.1 *= b.powf(n) } else { self.1 *= a.powf(-n); self.0 *= b.powf(-n) }
            return;
        }
        match e {
            Exp::Neg(a) => {
                self.0 *= if n % 2.0 == 0.0 { 1.0 } else { -1.0 };
                self.meter(a, n);
            }
            Exp::Fun(f, v) if f == "@" => self.meter(&v[0], n),
            Exp::Bin('*', a, b) => {
                self.meter(a, n);
                self.meter(b, n);
            }
            Exp::Bin('/', a, b) => {
                self.meter(a, n);
                self.meter(b, -n);
            }
            Exp::Bin('^', a, b) => match literal(&simple(b)) {
                Some(k) => self.potencia(a, n * k),
                None => self.poner(bin('^', simple(a), simple(b)), n),
            },
            Exp::Fun(f, v) if f == "sqrt" => self.potencia(&v[0], n * 0.5),
            Exp::Bin(..) => match simple(e) {
                // Una suma que al juntar términos se queda en uno solo.
                s @ Exp::Bin('+' | '-', ..) => self.poner(s, n),
                s => self.meter(&s, n),
            },
            e => self.poner(simple(e), n),
        }
    }

    fn potencia(&mut self, a: &Exp, n: f64) {
        if n == 0.0 {
        } else if n.fract() == 0.0 {
            self.meter(a, n);
        } else {
            self.poner(simple(a), n);
        }
    }

    fn cerrar(mut self) -> Self {
        self.2.retain(|f| f.1 != 0.0);
        if self.1 < 0.0 {
            (self.0, self.1) = (-self.0, -self.1);
        }
        let entero = |v: f64| v.fract() == 0.0 && v.abs() < 1e15;
        if entero(self.0) && entero(self.1) {
            let (mut a, mut b) = (self.0.abs(), self.1);
            while b != 0.0 {
                (a, b) = (b, a % b);
            }
            if a > 0.0 {
                self.0 /= a;
                self.1 /= a;
            }
        } else {
            self.0 /= self.1;
            self.1 = 1.0;
        }
        // Primero las letras, luego los paréntesis y las funciones.
        self.2.sort_by_key(|f| match &f.0 {
            Exp::Var(n) => (0, n.clone()),
            Exp::Bin('+' | '-', ..) => (1, String::new()),
            _ => (2, String::new()),
        });
        self
    }

    /// Sin contar el signo, que lo pone la suma.
    fn arbol(self) -> Exp {
        let (mut arriba, mut abajo) = (vec![], vec![]);
        for (e, n) in self.2 {
            let p = n.abs();
            let q = if p == 1.0 { e } else if p == 0.5 { fun("sqrt", e) } else { elevar(e, p) };
            if n > 0.0 { arriba.push(q) } else { abajo.push(q) }
        }
        let junta = |k: f64, v: Vec<Exp>| {
            let k = (k != 1.0 || v.is_empty()).then(|| num(k));
            k.into_iter().chain(v).reduce(por).unwrap_or_else(|| num(1.0))
        };
        let hay = self.1 != 1.0 || !abajo.is_empty();
        let a = junta(self.0.abs(), arriba);
        if hay { entre(a, junta(self.1, abajo)) } else { a }
    }
}

fn sumar(e: &Exp, signo: f64, o: &mut Vec<Prod>) {
    match e {
        Exp::Bin(s @ ('+' | '-'), a, b) => {
            sumar(a, signo, o);
            sumar(b, if *s == '+' { signo } else { -signo }, o);
        }
        Exp::Neg(a) => sumar(a, -signo, o),
        Exp::Fun(f, v) if f == "@" => sumar(&v[0], signo, o),
        e => {
            let mut p = Prod(signo, 1.0, vec![]);
            p.meter(e, 1.0);
            let p = p.cerrar();
            // Si lo que queda es una suma suelta, sus términos se juntan con los demás.
            if let (true, [(s @ Exp::Bin('+' | '-', ..), 1.0)]) = (p.0.abs() == 1.0 && p.1 == 1.0, p.2.as_slice()) {
                return sumar(&s.clone(), p.0, o);
            }
            let iguales = |q: &Prod| q.2.len() == p.2.len() && p.2.iter().all(|f| q.2.contains(f));
            match o.iter_mut().find(|q| iguales(q)) {
                Some(q) => *q = Prod(q.0 * p.1 + p.0 * q.1, q.1 * p.1, p.2).cerrar(),
                None => o.push(p),
            }
        }
    }
}

/// Junta términos y factores: «2·x^1·1 + 0» queda en «2x».
pub(super) fn simple(e: &Exp) -> Exp {
    match e {
        Exp::Val(_) | Exp::Var(_) => e.clone(),
        Exp::Fun(n, v) if n == "@" => simple(&v[0]),
        Exp::Fun(n, v) if n != "sqrt" => Exp::Fun(n.clone(), v.iter().map(simple).collect()),
        Exp::Fact(a) => Exp::Fact(Box::new(simple(a))),
        Exp::Porc(a) => Exp::Porc(Box::new(simple(a))),
        Exp::Conv(..) => e.clone(),
        Exp::Partes(v) => Exp::Partes(v.iter().map(|(x, c)| (simple(x), c.clone())).collect()),
        Exp::Int(a, b, f, x) => Exp::Int(Box::new(simple(a)), Box::new(simple(b)), Box::new(simple(f)), x.clone()),
        _ => {
            let mut v = vec![];
            sumar(e, 1.0, &mut v);
            v.retain(|p| p.0 != 0.0);
            // Mejor «2x-3» que «-3+2x».
            if v.first().is_some_and(|p| p.0 < 0.0) {
                if let Some(i) = v.iter().position(|p| p.0 > 0.0) {
                    v.swap(0, i);
                }
            }
            let mut o: Option<Exp> = None;
            for p in v {
                let (neg, a) = (p.0 < 0.0, p.arbol());
                o = Some(match o {
                    None if neg => Exp::Neg(Box::new(a)),
                    None => a,
                    Some(s) => bin(if neg { '-' } else { '+' }, s, a),
                });
            }
            o.unwrap_or_else(|| num(0.0))
        }
    }
}

// ---------------------------------------------------------------- Escribir

/// Una expresión como texto, que también se puede volver a leer.
pub(super) fn texto(e: &Exp) -> String {
    poner(e, 0)
}

/// `nivel`: 1 dentro de un producto, 2 tras un «/» y 3 como base de una potencia.
fn poner(e: &Exp, nivel: u8) -> String {
    let (propio, s) = match e {
        Exp::Val(c) => (if c.v < 0.0 { 0 } else { 3 }, texto_cant(c).unwrap_or_else(|_| "∞".into())),
        Exp::Var(n) => (3, n.split('#').next().unwrap_or(n).replace("pi", "π")),
        Exp::Neg(a) => (0, format!("-{}", poner(a, 1))),
        Exp::Bin(o @ ('+' | '-'), a, b) => (0, format!("{}{o}{}", poner(a, 0), poner(b, (*o == '-') as u8))),
        Exp::Bin('*', a, b) => {
            let (a, b) = (poner(a, 1), poner(b, 2));
            // «2x» y «2(x+1)», pero «x·y» y «2·3^x».
            let pegado = a.chars().all(|c| c.is_ascii_digit() || c == '.') && !b.starts_with(|c: char| c.is_ascii_digit());
            (1, format!("{a}{}{b}", if pegado { "" } else { "·" }))
        }
        Exp::Bin('/', a, b) => (1, format!("{}/{}", poner(a, 1), poner(b, 2))),
        Exp::Bin(_, a, b) => {
            // x^0.666… es x^(2/3)
            let n = literal(b).and_then(fraccion).map(|(p, q)| format!("{p}/{q}"));
            let b = n.unwrap_or_else(|| poner(b, 0));
            let corto = b.chars().all(|c| c.is_ascii_digit()) || b.chars().count() == 1;
            (2, format!("{}^{}", poner(a, 3), if corto { b } else { format!("({b})") }))
        }
        Exp::Fun(n, v) => (3, match n.as_str() {
            "@" => return poner(&v[0], nivel),
            "abs" => format!("|{}|", poner(&v[0], 0)),
            "sqrt" => format!("√({})", poner(&v[0], 0)),
            "binom" => format!("C({})", v.iter().map(texto).collect::<Vec<_>>().join(", ")),
            n => format!("{n}({})", v.iter().map(texto).collect::<Vec<_>>().join(";")),
        }),
        Exp::Fact(a) => (2, format!("{}!", poner(a, 3))),
        Exp::Porc(a) => (2, format!("{}%", poner(a, 3))),
        Exp::Conv(a, b) => (0, format!("{} en {}", texto(a), texto(b))),
        Exp::Partes(v) => (3, {
            let t: Vec<String> = v.iter().filter(|p| !matches!(&p.0, Exp::Val(c) if c.v.is_nan())).map(|(x, cs)| {
                std::iter::once(texto(x)).chain(cs.iter().map(|Comp(a, o, b)| format!("{}{o}{}", texto(a), texto(b)))).collect::<Vec<_>>().join(", ")
            }).collect();
            format!("{{{}}}", t.join("; "))
        }),
        Exp::Int(a, b, f, x) => (0, format!("∫_({})^({}) {} d{}", texto(a), texto(b), poner(f, 1), x.split('#').next().unwrap_or(x))),
    };
    if propio < nivel { format!("({s})") } else { s }
}

// ---------------------------------------------------------------- Ecuaciones

/// Coeficientes de un polinomio en `x`, del término suelto al de mayor grado.
pub(super) fn polinomio(e: &Exp, x: &str, env: &Entorno, grados: bool) -> Option<Vec<f64>> {
    const TOPE: usize = 13;
    let p = |e: &Exp| polinomio(e, x, env, grados);
    let mult = |a: &[f64], b: &[f64]| {
        let mut o = vec![0.0; a.len() + b.len() - 1];
        for (i, u) in a.iter().enumerate() {
            for (j, v) in b.iter().enumerate() {
                o[i + j] += u * v;
            }
        }
        (o.len() <= TOPE).then_some(o)
    };
    if !contiene(e, x) {
        return valor(e, env, grados).ok().filter(|c| c.d == SIN && c.v.is_finite()).map(|c| vec![c.v]);
    }
    match e {
        Exp::Var(_) => Some(vec![0.0, 1.0]),
        Exp::Neg(a) => Some(p(a)?.iter().map(|v| -v).collect()),
        Exp::Bin(o @ ('+' | '-'), a, b) => {
            let (mut a, b) = (p(a)?, p(b)?);
            a.resize(a.len().max(b.len()), 0.0);
            for (u, v) in a.iter_mut().zip(b) {
                *u += if *o == '+' { v } else { -v };
            }
            Some(a)
        }
        Exp::Bin('*', a, b) => mult(&p(a)?, &p(b)?),
        Exp::Bin('/', a, b) if !contiene(b, x) => {
            let k = p(b)?[0];
            (k != 0.0).then_some(p(a)?.iter().map(|v| v / k).collect())
        }
        Exp::Bin('^', a, b) if !contiene(b, x) => {
            let n = p(b)?[0];
            let a = p(a)?;
            (n.fract() == 0.0 && (0.0..TOPE as f64).contains(&n)).then_some(())?;
            (0..n as usize).try_fold(vec![1.0], |s, _| mult(&s, &a))
        }
        Exp::Fun(n, v) if n == "@" => p(&v[1]).and_then(|_| p(&v[0])),
        _ => None,
    }
}

/// Parte por la mitad un tramo donde la función cambia de signo.
fn bisecar(f: &mut dyn FnMut(f64) -> f64, mut a: f64, mut b: f64) -> f64 {
    let sa = f(a) > 0.0;
    for _ in 0..200 {
        let m = (a + b) / 2.0;
        if m == a || m == b {
            break;
        }
        if (f(m) > 0.0) == sa { a = m } else { b = m }
    }
    if f(a).abs() <= f(b).abs() { a } else { b }
}

/// Todas las raíces reales: entre dos extremos seguidos de un polinomio hay una como mucho.
fn raices(p: &[f64]) -> Vec<f64> {
    let n = p.len() - 1;
    let mut f = |x: f64| p.iter().rev().fold(0.0, |s, c| s * x + c);
    match n {
        0 => return vec![],
        1 => return vec![-p[0] / p[1]],
        2 => {
            let (a, b, c) = (p[2], p[1], p[0]);
            let d = b * b - 4.0 * a * c;
            // El redondeo no debe borrar una raíz doble ni partirla en dos.
            if d.abs() <= 1e-14 * (b * b + (4.0 * a * c).abs()) {
                return vec![-b / (2.0 * a)];
            }
            if d < 0.0 {
                return vec![];
            }
            let q = -(b + d.sqrt().copysign(b)) / 2.0;
            return vec![q / a, c / q];
        }
        _ => {}
    }
    let d: Vec<f64> = (1..=n).map(|i| p[i] * i as f64).collect();
    let tope = 1.0 + p[..n].iter().map(|c| (c / p[n]).abs()).fold(0.0, f64::max);
    let mut cortes = raices(&d);
    cortes.sort_by(f64::total_cmp);
    cortes.insert(0, -tope);
    cortes.push(tope);
    let mut o: Vec<f64> = vec![];
    let cero = |x: f64| 1e-12 * p.iter().rev().fold(0.0, |s, c| s * x.abs() + c.abs());
    for (i, w) in cortes.windows(2).enumerate() {
        let (a, b) = (f(w[0]), f(w[1]));
        if i > 0 && a.abs() <= cero(w[0]) {
            o.push(w[0]);
        } else if a * b < 0.0 && b.abs() > cero(w[1]) {
            o.push(bisecar(&mut f, w[0], w[1]));
        }
    }
    o
}

/// Las soluciones reales si la ecuación es un polinomio. Sin la letra, `None`.
pub(super) fn raices_de(izq: &Exp, der: &Exp, x: &str, env: &Entorno) -> Option<Vec<f64>> {
    let mut p = polinomio(&bin('-', izq.clone(), der.clone()), x, env, false)?;
    recortar(&mut p);
    (p.len() > 1 || p[0] != 0.0).then(|| raices(&p))
}

/// Quita los términos que se anulan salvo por el redondeo. Devuelve el mayor coeficiente.
fn recortar(p: &mut Vec<f64>) -> f64 {
    let grande = p.iter().fold(0.0f64, |m, c| m.max(c.abs()));
    while p.len() > 1 && p.last().is_some_and(|c| c.abs() <= 1e-14 * grande) {
        p.pop();
    }
    grande
}

/// Resuelve `izq = der` para `x`. Devuelve lo que se escribe junto a la ecuación, y también con fracciones si las hay.
pub(super) fn resolver(izq: &Exp, der: &Exp, x: &str, env: &Entorno, grados: bool) -> Result<(String, Option<String>), String> {
    let g = bin('-', izq.clone(), der.clone());
    if let Some(mut p) = polinomio(&g, x, env, grados) {
        let grande = recortar(&mut p);
        if p.len() == 1 {
            return Ok((if p[0].abs() <= 1e-14 * grande { "se cumple siempre" } else { "no tiene solución" }.into(), None));
        }
        let r = raices(&p);
        return Ok(if r.is_empty() { ("no tiene solución real".into(), None) } else { escribir(x, r, usize::MAX, &p) });
    }
    buscar(&g, x, env, grados)
}

/// La raíz `v` de ax²+bx+c con su radical: (1+√5)/2.
fn con_radical(p: &[f64], v: f64) -> Option<Exacta> {
    let [c, b, a] = p else { return None };
    let q = |v: f64| reconocer(v).filter(|r| suelto(r).is_some());
    let (a, b, c) = (q(*a)?, q(*b)?, q(*c)?);
    let por = |n: i128, a: &Exacta| multiplicar(&racional(n, 1)?, a);
    let suma = |a: Exacta, b: Exacta| juntar(a.into_iter().chain(b).map(|(m, f)| (m, f.0, f.1)));
    let r = raiz(&suma(multiplicar(&b, &b)?, por(-4, &multiplicar(&a, &c)?)?)?)?;
    let s = if (v * 2.0 * p[2] + p[1]) < 0.0 { -1 } else { 1 };
    multiplicar(&suma(por(-1, &b)?, por(s, &r)?)?, &invertir(&por(2, &a)?)?)
}

/// `p` es el polinomio del que salen las raíces, si se conoce.
pub(super) fn escribir(x: &str, mut r: Vec<f64>, tope: usize, p: &[f64]) -> (String, Option<String>) {
    for v in &mut r {
        if v.abs() < 1e-12 {
            *v = 0.0;
        }
    }
    r.sort_by(f64::total_cmp);
    r.dedup_by(|a, b| (*a - *b).abs() <= 1e-9 * (1.0 + b.abs()));
    let mas = r.len() > tope;
    if mas {
        r.sort_by(|a, b| a.abs().total_cmp(&b.abs()));
        r.truncate(tope);
        r.sort_by(f64::total_cmp);
    }
    let sub = |i: usize| (i + 1).to_string().chars().map(|c| "₀₁₂₃₄₅₆₇₈₉".chars().nth(c as usize - 48).unwrap_or(c)).collect::<String>();
    let junta = |t: &dyn Fn(f64) -> String| {
        let s: Vec<String> = r.iter().enumerate().map(|(i, v)| format!("{x}{} = {}", if r.len() == 1 { String::new() } else { sub(i) }, t(*v))).collect();
        s.join(",  ") + if mas { " …" } else { "" }
    };
    let exacto = junta(&|v| reconocer(v).map(|e| texto_exacto(&e, false)).or_else(|| Some(texto_numero(con_radical(p, v)?))).filter(|t| t.contains(['/', 'π', '√'])).unwrap_or_else(|| texto_num(v)));
    (junta(&texto_num), Some(exacto).filter(|t| t.contains(['/', 'π', '√'])))
}

/// Busca soluciones por cambios de signo y por mínimos que tocan el cero.
// shortcut: solo mira 5000 puntos entre -10000 y 10000; dos raíces muy juntas se pueden escapar.
fn buscar(g: &Exp, x: &str, env: &Entorno, grados: bool) -> Result<(String, Option<String>), String> {
    let mut env = env.clone();
    let mut fallo = None;
    let mut en = |e: &Exp, v: f64| {
        env.v.insert(x.into(), Cant::num(v));
        valor(e, &env, grados).map(|c| c.v).unwrap_or_else(|m| {
            fallo = Some(m);
            f64::NAN
        })
    };
    let n = if integra(g) { 100 } else { 2000 };
    let mut xs: Vec<f64> = (-n..=n).map(|i| 20.0 * i as f64 / n as f64).collect();
    let lejos = n / 4;
    for i in 1..=lejos {
        let v = 20.0 * 500f64.powf(i as f64 / lejos as f64);
        xs.push(v);
        xs.insert(0, -v);
    }
    let ys: Vec<f64> = xs.iter().map(|&v| en(g, v)).collect();
    if ys.iter().all(|y| y.is_nan()) {
        return Err(fallo.unwrap_or_else(|| "No pude resolver esa ecuación".into()));
    }
    // Varios ceros seguidos cerca del origen no son soluciones sueltas.
    if (1..xs.len() - 1).any(|i| xs[i].abs() < 5.0 && ys[i - 1..=i + 1].iter().all(|y| *y == 0.0)) {
        return Ok(("tiene infinitas soluciones".into(), None));
    }
    let dg = derivada(g, x, 1, grados).ok();
    let mut r = vec![];
    for i in 0..xs.len() - 1 {
        let (a, b) = (ys[i], ys[i + 1]);
        if a == 0.0 {
            if i > 0 && ys[i - 1] != 0.0 && b != 0.0 {
                r.push(xs[i]);
            }
        } else if a * b < 0.0 {
            let v = bisecar(&mut |v| en(g, v), xs[i], xs[i + 1]);
            // En un polo o un salto también cambia el signo, pero no se llega a cero.
            if en(g, v).abs() <= 1e-6 * a.abs().max(b.abs()) {
                r.push(v);
            }
        } else if let (Some(d), true) = (&dg, i > 0) {
            let c = ys[i - 1];
            if c * a > 0.0 && a * b > 0.0 && a.abs() <= c.abs() && a.abs() <= b.abs() && en(d, xs[i - 1]) * en(d, xs[i + 1]) < 0.0 {
                let v = bisecar(&mut |v| en(d, v), xs[i - 1], xs[i + 1]);
                if en(g, v).abs() < 1e-12 {
                    r.push(v);
                }
            }
        }
    }
    Ok(if r.is_empty() { ("no encontré soluciones".into(), None) } else { escribir(x, r, 3, &[]) })
}

// ---------------------------------------------------------------- Integrales hasta el infinito

/// Desde `a` hasta +∞. Devuelve ±∞ si el área crece sin parar.
fn cola(f: &mut dyn FnMut(f64) -> Result<f64, String>, a: f64) -> Result<f64, String> {
    // Los primeros 100, por tramos, para no saltarse un pico estrecho.
    let mut cerca = 0.0;
    for i in 0..20 {
        cerca += integrar(f, a + 5.0 * i as f64, a + 5.0 * (i + 1) as f64)?;
    }
    let b = a + 100.0;
    // x = b + (1-s)/s lleva el resto a un tramo de 0 a 1.
    if let Ok(v) = integrar(&mut |s| Ok(f(b + (1.0 - s) / s)? / (s * s)), 0.0, 1.0) {
        return Ok(cerca + v);
    }
    // Si no converge, puede que cada vez se aleje más de cero…
    let ys: Vec<f64> = (0..64).map(|i| f(b + 5.0 * i as f64).unwrap_or(f64::NAN)).collect();
    if ys[0] != 0.0 && ys.windows(2).all(|w| w[1] / w[0] >= 1.0) {
        return Ok(f64::INFINITY.copysign(ys[0]));
    }
    // …o que, como 1/x, sume lo mismo cada vez que se dobla la distancia.
    let c = 1e6 * (1.0 + b.abs());
    let t = [integrar(f, c, 2.0 * c), integrar(f, 2.0 * c, 4.0 * c), integrar(f, 4.0 * c, 8.0 * c)];
    if let [Ok(p), Ok(q), Ok(r)] = t {
        let igual = (0..64).all(|i| f(c * (1.0 + i as f64 / 9.0)).is_ok_and(|y| y * r > 0.0));
        if igual && q / p > 0.9999 && r / q > 0.9999 {
            return Ok(f64::INFINITY.copysign(r));
        }
    }
    Err("No pude calcular esa integral hasta el infinito".into())
}

pub(super) fn impropia(f: &mut dyn FnMut(f64) -> Result<f64, String>, a: f64, b: f64) -> Result<f64, String> {
    if a > b {
        return Ok(-impropia(f, b, a)?);
    }
    if a == b {
        return Err("Los dos límites son el mismo infinito".into());
    }
    let suma = match (a.is_finite(), b.is_finite()) {
        (true, _) => cola(f, a)?,
        (_, true) => cola(&mut |x| f(-x), -b)?,
        _ => cola(f, 0.0)? + cola(&mut |x| f(-x), 0.0)?,
    };
    if suma.is_nan() { Err("La integral no tiene un valor: un lado va a ∞ y el otro a -∞".into()) } else { Ok(suma) }
}
