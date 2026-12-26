//! Derivadas exactas, su simplificación, ecuaciones de una incógnita e integrales hasta el infinito.
use super::*;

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
        d = simple(&derivar(&d, x, grados)?);
        if texto(&d).len() > 20_000 {
            return Err("La derivada es demasiado larga".into());
        }
    }
    Ok(Exp::Fun("@".into(), vec![d, e.clone()]))
}

fn derivar(e: &Exp, x: &str, grados: bool) -> Result<Exp, String> {
    let d = |e: &Exp| derivar(e, x, grados);
    if !contiene(e, x) {
        return Ok(num(0.0));
    }
    Ok(match e {
        Exp::Val(_) => num(0.0),
        Exp::Var(_) => num(1.0),
        Exp::Neg(a) => Exp::Neg(Box::new(d(a)?)),
        Exp::Porc(a) => Exp::Porc(Box::new(d(a)?)),
        Exp::Fact(_) | Exp::Conv(..) => return Err("No sé derivar esa operación".into()),
        Exp::Bin(o @ ('+' | '-'), a, b) => bin(*o, d(a)?, d(b)?),
        Exp::Bin('*', a, b) => bin('+', por(d(a)?, *b.clone()), por(*a.clone(), d(b)?)),
        Exp::Bin('/', a, b) if !contiene(b, x) => entre(d(a)?, *b.clone()),
        Exp::Bin('/', a, b) => entre(bin('-', por(d(a)?, *b.clone()), por(*a.clone(), d(b)?)), elevar(*b.clone(), 2.0)),
        Exp::Bin(_, a, b) if !contiene(b, x) => {
            let menos = literal(b).map_or_else(|| bin('-', *b.clone(), num(1.0)), |n| num(n - 1.0));
            por(por(*b.clone(), bin('^', *a.clone(), menos)), d(a)?)
        }
        Exp::Bin(_, a, b) if !contiene(a, x) => {
            let ln = if matches!(&**a, Exp::Var(n) if n == "e") { num(1.0) } else { fun("ln", *a.clone()) };
            por(por(ln, e.clone()), d(b)?)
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
            let (u, du) = (v[0].clone(), d(&v[0])?);
            // En grados, el seno de x es el de x·π/180.
            let k = if grados && !con_simbolo(&u) { std::f64::consts::PI / 180.0 } else { 1.0 };
            let q = if grados { 180.0 / std::f64::consts::PI } else { 1.0 };
            let f = |n: &str| fun(n, u.clone());
            let cuad = |s: char, a: f64| bin(s, elevar(u.clone(), 2.0), num(a));
            let uno_menos = || bin('-', num(1.0), elevar(u.clone(), 2.0));
            let fuera = match n.as_str() {
                "sin" | "sen" => por(num(k), f("cos")),
                "cos" => por(num(-k), f("sin")),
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
fn polinomio(e: &Exp, x: &str, env: &Entorno, grados: bool) -> Option<Vec<f64>> {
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

/// Resuelve `izq = der` para `x`. Devuelve lo que se escribe junto a la ecuación.
pub(super) fn resolver(izq: &Exp, der: &Exp, x: &str, env: &Entorno, grados: bool) -> Result<String, String> {
    let g = bin('-', izq.clone(), der.clone());
    if let Some(mut p) = polinomio(&g, x, env, grados) {
        let grande = p.iter().fold(0.0f64, |m, c| m.max(c.abs()));
        while p.len() > 1 && p.last().is_some_and(|c| c.abs() <= 1e-14 * grande) {
            p.pop();
        }
        if p.len() == 1 {
            return Ok(if p[0].abs() <= 1e-14 * grande { "se cumple siempre" } else { "no tiene solución" }.into());
        }
        let r = raices(&p);
        return Ok(if r.is_empty() { "no tiene solución real".into() } else { escribir(x, r, usize::MAX) });
    }
    buscar(&g, x, env, grados)
}

fn escribir(x: &str, mut r: Vec<f64>, tope: usize) -> String {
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
    if let [v] = r[..] {
        return format!("{x} = {}", texto_num(v));
    }
    let sub = |i: usize| (i + 1).to_string().chars().map(|c| "₀₁₂₃₄₅₆₇₈₉".chars().nth(c as usize - 48).unwrap_or(c)).collect::<String>();
    let s: Vec<String> = r.iter().enumerate().map(|(i, v)| format!("{x}{} = {}", sub(i), texto_num(*v))).collect();
    s.join(",  ") + if mas { " …" } else { "" }
}

/// Busca soluciones por cambios de signo y por mínimos que tocan el cero.
// shortcut: solo mira 5000 puntos entre -10000 y 10000; dos raíces muy juntas se pueden escapar.
fn buscar(g: &Exp, x: &str, env: &Entorno, grados: bool) -> Result<String, String> {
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
        return Ok("tiene infinitas soluciones".into());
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
    Ok(if r.is_empty() { "no encontré soluciones".into() } else { escribir(x, r, 3) })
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
