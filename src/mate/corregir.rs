//! Modo corrección: compara lo que el usuario escribió tras un «=», o en el renglón siguiente, con lo que da.
//! Ante la duda calla: es peor corregir algo bien hecho que dejar pasar un fallo.
use super::calculo::{self, Mal};
use super::*;

#[derive(Debug, PartialEq)]
pub enum Juicio {
    /// No se puede asegurar nada.
    NoSe,
    /// Parece mal, pero a mano no se lee con seguridad.
    Duda,
    /// Bien, o entendido y sin terminar.
    Bien,
    /// Una integral que se entiende, pero sin nada escrito que se pueda comprobar.
    Sigue,
    /// Qué falla y, si se sabe, lo que debía salir.
    Fallo(String, Option<String>),
    /// Correcto, con un consejo.
    Nota(String),
}

/// Lo que el renglón de abajo necesita de este.
#[derive(Clone, Default)]
pub struct Paso {
    ec: Option<Ecuacion>,
    /// Lo último escrito, para un renglón que empieza por «=».
    ultima: Option<String>,
}

#[derive(Clone)]
struct Ecuacion {
    lados: [String; 2],
    x: String,
    raices: Vec<f64>,
    /// Ya se escribió «x = …» debajo.
    resuelta: bool,
}

/// Un lado de una igualdad, sin usar el valor que las letras tengan en la pizarra.
struct Lado {
    s: String,
    e: Exp,
    l: BTreeSet<String>,
}

struct Mesa<'a> {
    env: Entorno,
    aj: &'a Ajustes,
    letra: bool,
}

pub fn corregir(texto: &str, letra: bool, env: &Entorno, aj: &Ajustes, arriba: Option<&Paso>) -> (Juicio, Paso) {
    // Una letra puede tener un valor de otro ejercicio: aquí es solo una letra.
    let m = Mesa { env: Entorno { v: HashMap::new(), f: env.f.clone() }, aj, letra };
    let mut texto = normal(sin_anotacion(texto).unwrap_or(texto).trim_end_matches(['.', ' ']));
    // «∫_x^(2)dx»: con la propia x de límite y nada dentro, es ∫x²dx con la x leída muy abajo.
    if let Some(r) = texto.strip_prefix("∫_") {
        let x = r.chars().next().unwrap_or(' ');
        let resto = r.trim_start_matches(x);
        if x.is_alphabetic() && resto.starts_with("^(") && resto.split_once(')').is_some_and(|(_, d)| d.trim_start().starts_with(&format!("d{x}"))) {
            texto = format!("∫{r}");
        }
    }
    // Tampoco hay integrales con un solo límite: «∫_x dx» es ∫x dx, y «∫_π·cos(x)dx» lleva una mancha.
    if let Some(r) = texto.strip_prefix("∫_").filter(|r| letra && (!r.contains('^') || r.find('^') > r.find('d'))) {
        if r.starts_with(['x', 'X']) && r[1..].trim_start().starts_with('d') {
            texto = format!("∫{}", r.to_string().replacen('X', "x", 1));
        } else if let Some(r) = ["pi·", "π·", "pi*", "π*"].iter().find_map(|p| r.strip_prefix(p)) {
            texto = format!("∫{r}");
        }
    }
    // Sin una raíz dentro nunca sale un arcoseno: a mano, es un arcotangente mal leído.
    if letra && texto.starts_with('∫') && !texto.contains('√') {
        for mal in ["arcsin(", "ardan(", "arctar(", "arcton("] {
            texto = texto.replace(mal, "arctan(");
        }
    }
    let nada = || (Juicio::NoSe, Paso::default());
    if texto.trim().is_empty() || hay_comparador(&texto) {
        return nada();
    }
    let mut partes: Vec<String> = partir_fuera(&texto, &['=']).0.into_iter().map(|p| p.trim().to_string()).collect();
    let sigue = partes[0].is_empty();
    if sigue {
        let Some(u) = arriba.and_then(|p| p.ultima.clone()) else { return nada() };
        partes[0] = u;
    }
    while partes.len() > 1 && partes.last().is_some_and(String::is_empty) {
        partes.pop();
    }
    if partes.iter().any(String::is_empty) {
        return nada();
    }
    let ec = if sigue { None } else { m.ecuacion(&partes) };
    let previa = arriba.and_then(|p| p.ec.as_ref()).filter(|_| !sigue);
    let mut paso = Paso { ultima: partes.last().cloned(), ec: None };
    // «y = 2x+1 = …»: el nombre no es parte de la cuenta.
    let con_nombre = !sigue && partes.len() > 1 && nombre(&partes[0], letra).is_some();
    let cuenta = &partes[con_nombre as usize..];
    let integral = cuenta[0].starts_with('∫') && !cuenta[0].trim_start_matches(['∫', ' ']).starts_with(['_', '^']);
    // Nadie empieza una cuenta por «1 = 2-√2»: a mano, ese 1 es una letra mal leída.
    let suelto = letra && !sigue && cuenta.len() > 1 && cuenta[0].chars().all(|c| c.is_ascii_digit() || c == '.');
    let mut j = if integral { m.indefinida(cuenta) } else if suelto { Juicio::NoSe } else { m.cadena(cuenta, sigue || partes.len() > 2) };
    // A mano se deriva siempre en radianes, aunque la pizarra mida en grados: sin(x)' es cos(x), sin π/180.
    if aj.grados && matches!(j, Juicio::Fallo(..)) {
        let r = Mesa { env: m.env.clone(), aj: &Ajustes { grados: false, monedas: aj.monedas.clone() }, letra };
        if r.lado(&cuenta[0]).is_some_and(|l| deriva(&l.e)) {
            j = r.cadena(cuenta, sigue || partes.len() > 2);
        }
    }
    if let Some((mut nueva, cierra)) = ec {
        if j == Juicio::NoSe {
            j = previa.map_or(Juicio::NoSe, |p| m.sale_de(p, &nueva, cierra));
        }
        paso.ec = match previa.filter(|p| cierra && p.x == nueva.x) {
            Some(p) => Some(Ecuacion { resuelta: true, ..p.clone() }),
            None if cierra => None,
            None => {
                nueva.resuelta = false;
                Some(nueva)
            }
        };
    }
    (j, paso)
}

impl Mesa<'_> {
    fn lado(&self, s: &str) -> Option<Lado> {
        let e = leer(s, &Ctx { env: &self.env, aj: self.aj, letra: self.letra }).ok()?;
        fn raro(e: &Exp) -> bool {
            matches!(e, Exp::Partes(_) | Exp::Conv(..)) || matches!(e, Exp::Fun(n, _) if n == "vec") || hijos(e).into_iter().any(raro)
        }
        (!raro(&e)).then(|| Lado { s: s.into(), l: sin_valor(&e, &self.env), e })
    }

    fn en(&self, e: &Exp, l: &BTreeSet<String>, k: usize, grados: bool) -> Option<Cant> {
        let mut env = self.env.clone();
        // Solo positivos: con negativos, √(x²) y x no son lo mismo y nadie lo escribe.
        env.v.extend(l.iter().enumerate().map(|(i, n)| (n.clone(), Cant::num(0.217 + 0.4131 * k as f64 + 0.2713 * i as f64 * (1 + k % 3) as f64))));
        valor(e, &env, grados).ok().filter(|c| !c.v.is_nan())
    }

    /// Si dos lados valen lo mismo; `None` si no se puede saber.
    fn iguales(&self, a: &Lado, b: &Lado) -> Option<bool> {
        let vs = [self.con(a, b, self.aj.grados), self.con(a, b, !self.aj.grados)];
        // Quien escribe sin(30) = 0.5 no tiene por qué haber cambiado el ajuste a grados.
        if vs.contains(&Some(true)) { Some(true) } else { vs[0] }
    }

    fn con(&self, a: &Lado, b: &Lado, grados: bool) -> Option<bool> {
        if a.l.is_empty() && b.l.is_empty() {
            let (p, q) = (valor(&a.e, &self.env, grados).ok()?, valor(&b.e, &self.env, grados).ok()?);
            // El cambio de moneda varía de un día a otro.
            if p.d != q.d || p.d == DINERO || p.v.is_nan() || q.v.is_nan() {
                return None;
            }
            if p.v.is_infinite() || q.v.is_infinite() {
                return Some(p.v == q.v);
            }
            let u = q.u.clone().or(p.u.clone());
            let ver = |v: f64| u.as_ref().map_or(v, |u| (v - u.cero) / u.factor);
            return Some(cerca(ver(p.v), &a.s, ver(q.v), &b.s));
        }
        let l: BTreeSet<String> = a.l.union(&b.l).cloned().collect();
        let v: Vec<(f64, f64)> = (0..9).filter_map(|k| Some((self.en(&a.e, &l, k, grados)?, self.en(&b.e, &l, k, grados)?)))
            .filter(|(p, q)| p.d == SIN && q.d == SIN && p.v.is_finite() && q.v.is_finite()).map(|(p, q)| (p.v, q.v)).collect();
        if v.len() < 3 {
            return None;
        }
        let r = roce(&b.s).max(roce(&a.s)).min(0.2);
        let mal = v.iter().filter(|(p, q)| (p - q).abs() > 1e-7 * (1.0 + p.abs()) && (p - q).abs() >= r * p.abs()).count();
        if mal == 0 {
            return Some(true);
        }
        let fijo = v.iter().all(|x| (x.0 - v[0].0).abs() < 1e-9 * (1.0 + v[0].0.abs()));
        // «f'(x) = 0» es una ecuación por resolver, y «2x+1 = 5» también.
        if b.l.is_empty() && !fijo && !(explicita(&a.s) && v[0].1 != 0.0) || a.l.is_empty() && !deriva(&a.e) {
            return None;
        }
        (mal * 2 > v.len()).then_some(false)
    }

    /// «a = b = c»: cada trozo tiene que valer lo mismo que alguno de los anteriores.
    fn cadena(&self, partes: &[String], larga: bool) -> Juicio {
        let mut bien: Vec<Lado> = vec![];
        let mut mal: Option<Lado> = None;
        let mut visto = false;
        for p in partes {
            let Some(b) = self.lado(p) else { continue };
            if bien.is_empty() {
                bien.push(b);
                continue;
            }
            let a = &bien[0];
            // Con letras y sin derivar, «a = b» es una ecuación, salvo que se vea que quería desarrollar.
            if !larga && !(a.l.is_empty() && b.l.is_empty()) && !deriva(&a.e) && !integra(&a.e) {
                return self.desarrollo(a, &b);
            }
            let r: Vec<_> = bien.iter().map(|a| self.iguales(a, &b)).collect();
            if r.contains(&Some(true)) {
                // Si al final sale lo que era, lo de en medio está mal leído o ya se corrigió.
                mal = None;
                visto = true;
                bien.push(b);
            } else if r.contains(&Some(false)) && mal.is_none() {
                mal = Some(b);
            }
        }
        match mal {
            Some(b) => self.explicar(bien.iter().find(|a| self.iguales(a, &b) == Some(false)).unwrap_or(&bien[0]), &b),
            None if visto => Juicio::Bien,
            None => Juicio::NoSe,
        }
    }

    fn explicar(&self, a: &Lado, b: &Lado) -> Juicio {
        let fallo = |m: &str, v: Option<String>| Juicio::Fallo(m.into(), v);
        if a.l.is_empty() && b.l.is_empty() {
            let (Ok(v), Ok(w)) = (valor(&a.e, &self.env, self.aj.grados), valor(&b.e, &self.env, self.aj.grados)) else { return Juicio::NoSe };
            let exacto = if v.d == SIN && !b.s.contains('.') { calculo::exacto(&a.e, "", v.v, &self.env, self.aj.grados) } else { None };
            let sale = exacto.or_else(|| texto_cant(&v).ok());
            return if v.v != 0.0 && cerca(-v.v, &a.s, w.v, &b.s) {
                fallo("El signo está al revés.", sale)
            } else if self.de_corrido(&a.s).is_some_and(|t| cerca(t, &a.s, w.v, &b.s)) {
                fallo("Primero van las multiplicaciones y divisiones, y después las sumas y restas.", sale)
            } else if integra(&a.e) {
                fallo("La integral no da eso.", sale)
            } else {
                fallo("Revisa esta cuenta.", sale)
            };
        }
        let sale = Some(calculo::texto(&calculo::simple(&a.e)));
        let es = |e: &Exp| self.iguales(&self.de(e.clone(), &a.l), b) == Some(true);
        if let Exp::Fun(n, v) = &a.e {
            if n == "@" {
                let x = if contiene(&v[1], "x") || a.l.is_empty() { "x" } else { a.l.first().map_or("x", |x| x) };
                let f = calculo::simple(&v[1]);
                // Los tropiezos de siempre: se deriva mal a propósito y se mira cuál da lo escrito.
                if calculo::derivar(&f, x, false, None).is_ok_and(|d| calculo::simple(&d) == v[0]) {
                    for (mal, m) in [
                        (Mal::Cadena, "Falta multiplicar por la derivada de lo de dentro (regla de la cadena)."),
                        (Mal::Producto, "La derivada de un producto es $f'·g + f·g'$."),
                        (Mal::Cociente, "La derivada de un cociente es $(f'·g − f·g')/g²$."),
                        (Mal::SinBajar, "Al derivar una potencia, el exponente baja en 1."),
                        (Mal::SinFactor, "Al derivar una potencia, el exponente pasa delante multiplicando."),
                        (Mal::Constante, "La derivada de un número solo es 0."),
                        (Mal::Coseno, "La derivada del coseno es menos seno."),
                        (Mal::Exponencial, "$e^x$ no se deriva como una potencia: su derivada es ella misma."),
                    ] {
                        if calculo::derivar(&f, x, false, Some(mal)).is_ok_and(|d| es(&d)) {
                            return fallo(m, sale);
                        }
                    }
                }
            }
        }
        if let Some(m) = self.retoque(&calculo::simple(&a.e), b, &a.l) {
            return Juicio::Fallo(m, sale);
        }
        if deriva(&a.e) {
            return fallo("La derivada no da eso.", sale);
        }
        Juicio::Fallo("Esto no es igual a lo anterior.".into(), calculo::algebra(&a.e, &a.s, &self.env, false).or(sale))
    }

    fn de(&self, e: Exp, l: &BTreeSet<String>) -> Lado {
        Lado { s: String::new(), e, l: l.clone() }
    }

    /// Un término olvidado o un signo cambiado dentro de `e` que da justo lo escrito.
    fn retoque(&self, e: &Exp, b: &Lado, l: &BTreeSet<String>) -> Option<String> {
        if self.iguales(&self.de(Exp::Neg(Box::new(e.clone())), l), b) == Some(true) {
            return Some("El signo está al revés.".into());
        }
        variantes(e).into_iter().find(|v| self.iguales(&self.de(v.0.clone(), l), b) == Some(true)).map(|v| v.1)
    }

    /// Una cuenta de solo números hecha de izquierda a derecha, sin mirar qué va primero.
    fn de_corrido(&self, s: &str) -> Option<f64> {
        let t = Ctx { env: &self.env, aj: self.aj, letra: self.letra }.simbolos(s).ok()?;
        let Some(Tok::Num(v)) = t.first() else { return None };
        t[1..].chunks(2).try_fold(*v, |v, p| match p {
            [Tok::Op('+'), Tok::Num(n)] => Some(v + n),
            [Tok::Op('-'), Tok::Num(n)] => Some(v - n),
            [Tok::Op('*'), Tok::Num(n)] => Some(v * n),
            [Tok::Op('/' | '÷'), Tok::Num(n)] => Some(v / n),
            _ => None,
        })
    }

    /// «(x+1)^2 = x^2+1» y «3(x+2) = 3x+2»: nadie plantea esas ecuaciones, son desarrollos mal hechos.
    fn desarrollo(&self, a: &Lado, b: &Lado) -> Juicio {
        let suma = |e: &Exp| matches!(e, Exp::Bin('+' | '-', ..));
        if a.l != b.l || !suma(&b.e) || b.s.contains('(') && !b.s.contains("^(") {
            return Juicio::NoSe;
        }
        let sale = calculo::algebra(&a.e, &a.s, &self.env, false);
        match &a.e {
            Exp::Bin('^', p, n) if suma(p) && matches!(&**n, Exp::Val(c) if c.v == 2.0) => {
                let Exp::Bin(_, u, v) = &**p else { return Juicio::NoSe };
                let cuad = |e: &Exp| Exp::Bin('^', Box::new(e.clone()), n.clone());
                let mal = ['+', '-'].iter().any(|o| self.iguales(&self.de(Exp::Bin(*o, Box::new(cuad(u)), Box::new(cuad(v))), &a.l), b) == Some(true));
                if mal { Juicio::Fallo("Falta el doble producto: $(a+b)² = a²+2ab+b²$.".into(), sale) } else { Juicio::NoSe }
            }
            Exp::Bin('*', p, q) if suma(p) != suma(q) => {
                let (k, Exp::Bin(o, u, v)) = (if suma(p) { (q, &**p) } else { (p, &**q) }) else { return Juicio::NoSe };
                let por = |e: &Exp| Box::new(Exp::Bin('*', k.clone(), Box::new(e.clone())));
                let mal = [Exp::Bin(*o, por(u), v.clone()), Exp::Bin(*o, u.clone(), por(v))];
                // Solo si como ecuación no tendría solución.
                let sin_solucion = a.l.len() == 1 && a.l.first().and_then(|x| calculo::raices_de(&a.e, &b.e, x, &self.env)).is_some_and(|r| r.is_empty());
                if sin_solucion && mal.iter().any(|e| self.iguales(&self.de(e.clone(), &a.l), b) == Some(true)) {
                    Juicio::Fallo("Lo de fuera multiplica a todos los términos del paréntesis.".into(), sale)
                } else {
                    Juicio::NoSe
                }
            }
            _ => Juicio::NoSe,
        }
    }

    /// «∫ f dx = F + C»: se deriva lo escrito y se mira si vuelve a salir f. Así vale cualquier forma de F.
    fn indefinida(&self, partes: &[String]) -> Juicio {
        let mut c: Vec<char> = partes[0].trim_start_matches(['∫', ' ']).chars().filter(|c| !c.is_whitespace()).collect();
        // «∫ dx/(16+x²)»: con la dx en el numerador, se lleva al final.
        if !matches!(c[..], [.., 'd', v] if v.is_alphabetic()) {
            let hay: Vec<usize> = (0..c.len().saturating_sub(2)).filter(|&i| c[i] == 'd' && c[i + 1].is_alphabetic() && c[i + 2] == ')').collect();
            let [i] = hay[..] else { return Juicio::NoSe };
            let v = c[i + 1];
            let uno = i == 0 || c[i - 1] == '(';
            c.splice(i..i + 2, uno.then_some('1'));
            c.extend(['d', v]);
        }
        let [cuerpo @ .., 'd', v] = &c[..] else { return Juicio::NoSe };
        let (x, cuerpo) = (v.to_lowercase().to_string(), cuerpo.iter().collect::<String>());
        let Some(f) = self.lado(if cuerpo.is_empty() { "1" } else { &cuerpo }).filter(|f| !integra(&f.e) && x.chars().all(char::is_alphabetic)) else { return Juicio::NoSe };
        let mut mal: Option<Lado> = None;
        let mut ultima = None;
        for p in &partes[1..] {
            // Un paso intermedio con más integrales no se comprueba.
            let Some(g) = self.lado(p).filter(|g| !p.contains('∫') && !integra(&g.e)) else { continue };
            // Aquí siempre en radianes.
            let Ok(d) = calculo::derivada(&g.e, &x, 1, false) else { continue };
            let l = f.l.union(&g.l).cloned().collect::<BTreeSet<_>>();
            let d = Lado { s: g.s.clone(), e: d, l };
            match self.con(&Lado { s: f.s.clone(), e: f.e.clone(), l: d.l.clone() }, &d, false) {
                Some(true) => {
                    mal = None;
                    ultima = Some(g);
                }
                Some(false) if mal.is_none() => mal = Some(d),
                _ => {}
            }
        }
        if let Some(d) = mal {
            let l = &d.l;
            let buena = calculo::primitiva(&f.e, &x, None).filter(|p| calculo::derivada(p, &x, 1, false).is_ok_and(|d| self.con(&f, &self.de(d, l), false) == Some(true)));
            let sale = buena.as_ref().map(|p| format!("{}+C", calculo::texto(&calculo::simple(p))));
            let da = |e: &Exp| {
                // Dos primitivas que solo difieren en una constante son la misma.
                calculo::derivada(e, &x, 1, false).is_ok_and(|q| self.con(&self.de(q, l), &d, false) == Some(true))
            };
            // Va primero: la derivada del seno también es el coseno.
            if calculo::primitiva(&f.e, &x, Some(Mal::Coseno)).is_some_and(|p| da(&p)) {
                return Juicio::Fallo("Revisa el signo: la integral del seno es menos coseno, y la del coseno es seno.".into(), sale);
            }
            if calculo::derivada(&f.e, &x, 1, false).is_ok_and(|q| da(&q)) {
                return Juicio::Fallo("Eso es la derivada, y aquí toca integrar.".into(), sale);
            }
            for (que, m) in [
                (Mal::SinDividir, "Al integrar una potencia, se divide entre el exponente nuevo."),
                (Mal::Cadena, "Falta dividir entre lo que multiplica a la x de dentro."),
                (Mal::Exponencial, "$e^x$ no se integra como una potencia: su integral es ella misma."),
            ] {
                if calculo::primitiva(&f.e, &x, Some(que)).is_some_and(|p| da(&p)) {
                    return Juicio::Fallo(m.into(), sale);
                }
            }
            let vuelta = calculo::texto(&calculo::simple(&d.e));
            return Juicio::Fallo(format!("Al derivar tu resultado sale ${vuelta}$, no lo que integrabas."), sale);
        }
        match ultima {
            Some(g) if g.l.iter().all(|n| *n == x || f.l.contains(n)) => Juicio::Nota("Falta la constante: $+ C$.".into()),
            Some(_) => Juicio::Bien,
            None => Juicio::Sigue,
        }
    }

    /// Una ecuación de una sola letra que es un polinomio, y si ya es «x = número».
    fn ecuacion(&self, partes: &[String]) -> Option<(Ecuacion, bool)> {
        let v = partes.iter().map(|p| self.lado(p)).collect::<Option<Vec<_>>>()?;
        let (a, b) = (v.first()?, v.last().filter(|_| v.len() > 1)?);
        let l: BTreeSet<_> = a.l.union(&b.l).cloned().collect();
        let x = l.first().filter(|x| l.len() == 1 && x.chars().count() == 1)?.clone();
        // «2x = 7-3 = 4» también vale; con letras en medio ya no se sabe qué es.
        if v.len() > 2 && v[1..].iter().any(|p| !p.l.is_empty()) {
            return None;
        }
        let raices = calculo::raices_de(&a.e, &b.e, &x, &self.env)?;
        let sola = |p: &Lado, q: &Lado| matches!(&p.e, Exp::Var(n) if *n == x) && q.l.is_empty();
        Some((Ecuacion { lados: [a.s.clone(), b.s.clone()], raices, resuelta: false, x: x.clone() }, sola(a, b) || sola(b, a)))
    }

    /// Si una ecuación, o su solución, sale de la de arriba.
    fn sale_de(&self, p: &Ecuacion, q: &Ecuacion, cierra: bool) -> Juicio {
        if p.x != q.x || p.raices.is_empty() || q.raices.is_empty() || p.resuelta && !cierra {
            return Juicio::NoSe;
        }
        let s = q.lados.concat();
        let en = |r: &f64, v: &[f64]| v.iter().any(|w| cerca(*r, "", *w, &s));
        // Con menos soluciones o con más, un paso puede ser correcto.
        if q.raices.iter().all(|w| p.raices.iter().any(|r| cerca(*r, "", *w, &s))) || p.raices.iter().all(|r| en(r, &q.raices)) {
            return Juicio::Bien;
        }
        if !cierra && !self.emparentadas(p, q) {
            return Juicio::NoSe;
        }
        let (sale, exacto) = calculo::escribir(&p.x, p.raices.clone(), usize::MAX, &[]);
        let sale = Some(exacto.filter(|_| !s.contains('.')).unwrap_or(sale));
        // ax + b = c
        if let (Some(k), [w]) = (self.lineal(p), &q.raices[..]) {
            let [a, b, c] = k;
            let es = |v: f64| cerca(v, "", *w, &s);
            if b != 0.0 && es((c + b) / a) {
                return Juicio::Fallo("Al pasar un término al otro lado, cambia de signo.".into(), sale);
            }
            if a != 1.0 && (es((c - b) * a) || es(c - b - a)) {
                return Juicio::Fallo("Lo que multiplica a la letra pasa al otro lado dividiendo.".into(), sale);
            }
        }
        Juicio::Fallo(if cierra { "No cumple la ecuación de arriba." } else { "Este paso no sale del de arriba." }.into(), sale)
    }

    fn lineal(&self, p: &Ecuacion) -> Option<[f64; 3]> {
        let (a, b) = (self.lado(&p.lados[0])?, self.lado(&p.lados[1])?);
        let (a, b) = if a.l.is_empty() { (b, a) } else { (a, b) };
        let c = valor(&b.e, &self.env, false).ok().filter(|_| b.l.is_empty())?.v;
        match calculo::polinomio(&a.e, &p.x, &self.env, false)?[..] {
            [k, m] if m != 0.0 => Some([m, k, c]),
            _ => None,
        }
    }

    /// Dos ecuaciones seguidas pueden ser dos ejercicios: solo es un paso si se ve de dónde sale.
    fn emparentadas(&self, p: &Ecuacion, q: &Ecuacion) -> bool {
        let terminos = |s: &str| partir_fuera(s, &['+', '-']).0.iter().filter(|t| !t.trim().is_empty()).count();
        let x = p.x.as_str();
        let con_x = |e: &Ecuacion| e.lados.iter().filter(|s| s.to_lowercase().contains(x)).count();
        let cuentas = |e: &Ecuacion| {
            let mut v: Vec<String> = e.lados.iter().flat_map(|s| partir_fuera(s, &['+', '-']).0).map(|t| t.trim().to_string()).filter(|t| !t.is_empty()).collect();
            v.sort();
            v
        };
        let mismo = p.lados.iter().find_map(|s| q.lados.iter().position(|t| t == s).map(|k| (s, &q.lados[1 - k])));
        if let Some((igual, otro)) = mismo {
            let antes = p.lados.iter().find(|s| *s != igual).unwrap_or(igual);
            // Un lado con la letra que no cambia, o un paréntesis que se abre.
            return igual.to_lowercase().contains(x) || antes.contains(")") && antes.contains(x) && !otro.replace("^(", "").contains('(');
        }
        if cuentas(p) == cuentas(q) {
            return con_x(p) == 2 && con_x(q) == 1;
        }
        let n = |e: &Ecuacion| e.lados.iter().map(|s| terminos(s)).sum::<usize>();
        let k = |e: &Ecuacion| self.lineal(e).map(|k| k[0]);
        n(q) < n(p) && k(p).is_some() && k(p) == k(q)
    }
}

/// «d/dx(…)» escrito tal cual, y no «f'(x)».
fn explicita(s: &str) -> bool {
    let c: Vec<char> = s.chars().collect();
    (0..c.len()).any(|i| operador(&c, i).is_some_and(|o| o.2.is_none()))
}

/// Los números con decimales de un texto: su valor y cuántos decimales llevan.
fn decimales(s: &str) -> Vec<(f64, usize)> {
    s.split(|c: char| !c.is_ascii_digit() && c != '.' && c != ',').filter_map(|t| {
        let t = t.trim_matches(['.', ',']);
        let n = t.rsplit(['.', ',']).next().filter(|_| t.contains(['.', ',']))?.len();
        Some((numero(t).ok()?, n))
    }).collect()
}

/// Lo que puede errar, en proporción, una cuenta hecha con números redondeados.
fn roce(s: &str) -> f64 {
    decimales(s).into_iter().filter(|d| d.0 != 0.0).map(|(v, n)| 10f64.powi(-(n as i32)) / v.abs()).fold(0.0, f64::max)
}

/// Si `w` es `v`, o lo que queda al redondearlo con los decimales escritos.
fn cerca(v: f64, sv: &str, w: f64, sw: &str) -> bool {
    let dif = (v - w).abs();
    if dif <= 1e-9 * (1.0 + v.abs()) {
        return true;
    }
    let redondo = |v: f64, sw: &str| {
        let d = decimales(sw);
        let Some(n) = d.iter().map(|d| d.1).max() else { return false };
        let k = 10f64.powi(n as i32);
        // Si cabe exacto en esos decimales, no hay nada que redondear.
        if ((v * k).round() - v * k).abs() < 1e-6 {
            return false;
        }
        let solo = sw.chars().all(|c| c.is_ascii_digit() || ".,- ".contains(c));
        dif < 1.0 / k * (1.0 + 1e-9) || !solo && dif < roce(sw).min(0.2) * v.abs()
    };
    // 3.33·3 = 10
    let entero = !decimales(sv).is_empty() && w.fract() == 0.0 && v.round() == w && dif < 0.005 * v.abs();
    redondo(v, sw) || redondo(w, sv) || entero
}

/// La misma expresión sin un término o con un signo cambiado, y qué decir de cada una.
fn variantes(e: &Exp) -> Vec<(Exp, String)> {
    let mut o = vec![];
    match e {
        Exp::Bin(s, a, b) => {
            if let '+' | '-' = s {
                let t = calculo::texto(b);
                let otro = if *s == '+' { '-' } else { '+' };
                o.push((*a.clone(), format!("Te falta el término ${s}{t}$.")));
                o.push((if *s == '-' { Exp::Neg(b.clone()) } else { *b.clone() }, format!("Te falta el término ${}$.", calculo::texto(a))));
                o.push((Exp::Bin(otro, a.clone(), b.clone()), format!("El signo de ${t}$ está al revés.")));
            }
            o.extend(variantes(a).into_iter().map(|(x, m)| (Exp::Bin(*s, Box::new(x), b.clone()), m)));
            o.extend(variantes(b).into_iter().map(|(x, m)| (Exp::Bin(*s, a.clone(), Box::new(x)), m)));
        }
        Exp::Neg(a) => o.extend(variantes(a).into_iter().map(|(x, m)| (Exp::Neg(Box::new(x)), m))),
        Exp::Fun(n, v) if v.len() == 1 => o.extend(variantes(&v[0]).into_iter().map(|(x, m)| (Exp::Fun(n.clone(), vec![x]), m))),
        _ => {}
    }
    o
}

#[cfg(test)]
mod pruebas {
    use super::*;

    /// Lo que se dice del último renglón, con los anteriores justo encima.
    fn juicio(ls: &[&str]) -> Juicio {
        juicio_en(ls, false)
    }
    fn juicio_en(ls: &[&str], grados: bool) -> Juicio {
        let aj = Ajustes { grados, monedas: HashMap::new() };
        let (mut env, mut paso, mut j) = (Entorno::default(), Paso::default(), Juicio::NoSe);
        for l in ls {
            linea(l, false, &mut env, &aj);
            (j, paso) = corregir(l, false, &env, &aj, Some(&paso));
        }
        j
    }
    fn mal(ls: &[&str], m: &str, sale: &str) {
        for grados in [false, true] {
            match juicio_en(ls, grados) {
                Juicio::Fallo(a, b) => assert_eq!((a.as_str(), b.as_deref()), (m, Some(sale)), "{ls:?} en grados {grados}"),
                j => panic!("{ls:?} en grados {grados}: {j:?}"),
            }
        }
    }

    #[test]
    fn lo_correcto_no_se_toca() {
        for t in [
            "2+3=5", "48-48*0+48=96", "1/3+1/3=2/3", "1/3=0.33", "2/3=0.66", "2/3=0.667", "√(2)=1.41", "√(2)+1=1.41+1=2.41", "√(2)+1=1.41+1=2.4142", "10/3=3.33",
            "3.33*3=10", "0.1+0.2=0.3", "sin(30)=0.5", "sin(π/6)=1/2", "2π=6.28", "5 m + 3 m = 8 m", "100 cm = 1 m", "5!/(2!*3!)=10", "x=4/2=2", "2^10=1024", "r=√(36+9)=√(45)=√(9.5)=3√(5)",
            "d/dx(x^2)=2x", "d/dx(x^2+3x)=3+2x", "d/dx(sin(3x^2+1))=cos(3x^2+1)*6x", "d/dx(sin(3x^2+1))=6x cos(1+3x^2)", "d/dx((x+1)^2)=2(x+1)", "d/dx((x+1)^2)=2x+2", "d/dx(x^3/3)=x^2",
            "d/dx(ln(x))=1/x", "d/dx(√(x))=1/(2√(x))", "d/dx(√(x))=(1/2)x^(-1/2)", "d/dx(x/(x+1))=1/(x+1)^2", "d/dx(5)=0", "d/dx(3x)=3", "d/dx(tan(x))=1/cos(x)^2", "d/dx(tan(x))=1+tan(x)^2",
            "∫2x dx=x^2+C", "∫2x dx=x^2+5+C", "∫(x+1)dx=(x+1)^2/2+C", "∫(x+1)dx=x^2/2+x+C", "∫1/x dx=ln(x)+C", "∫1/x dx=ln|x|+C", "∫sin(x)dx=-cos(x)+C", "∫2sin(x)cos(x)dx=sin(x)^2+C",
            "∫2sin(x)cos(x)dx=-cos(x)^2+C", "∫e^(2x)dx=e^(2x)/2+C", "∫a x dx=a x^2/2+K", "∫x^2 dx=0.33x^3+C", "∫(x+1)dx=∫x dx+∫1dx=x^2/2+x+C", "∫_0^2 x^2 dx=8/3", "∫_0^2 x^2 dx=2.67",
            "∫_0^∞ e^(-x)dx=1", "∫((dx)/(16+x^(2)))=∫((dx)/(4^(2)+x^(2)))=((1)/(4))arctan(((x)/(4)))+C", "∫((2xdx)/(x^2+1))=ln(x^2+1)+C", "∫1/√(9-x^2)dx=arcsin(x/3)+C", "∫1/cos(x)^2 dx=tan(x)+C", "∫sec(x)^2 dx=tan(x)+C", "∫tan(x)dx=-ln|cos(x)|+C", "∫tan(x)dx=ln|sec(x)|+C", "∫3^x dx=3^x/ln(3)+C", "f(x)=(x+1)^2=x^2+2x+1",
        ] {
            for grados in [false, true] {
                let j = juicio_en(&[t], grados);
                assert!(matches!(j, Juicio::Bien | Juicio::NoSe | Juicio::Sigue), "{t} en grados {grados}: {j:?}");
            }
        }
        let aj = Ajustes { grados: false, monedas: HashMap::new() };
        assert_eq!(corregir("1=2-√(2)", true, &Entorno::default(), &aj, None).0, Juicio::NoSe);
        for t in ["∫_xdx=((x^(2))/(3))+C", "∫_Xdx=((x^(2))/(3))+C", "∫_π·cos(x)dx=-sin(x)+C", "∫((dx)/(16+x^(2)))=((1)/(4))arcsin(((x)/(2)))+C"] {
            assert!(matches!(corregir(t, true, &Entorno::default(), &aj, None).0, Juicio::Fallo(..)), "{t}");
        }
        // Una igualdad que no es una afirmación, dos ejercicios seguidos o algo que falta por escribir.
        for ls in [
            &["2x+3=7"][..], &["(x+1)^2=x^2+5"], &["f(x)=x^3-3x", "f'(x)=0"], &["f(x)=x^3-3x", "f'(x)=9"], &["x=5", "2x+1=12"], &["2+3="], &["d/dx(x^2)="], &["∫2x dx"], &["∫2x dx="],
            &["y=2x+1"], &["x+2=5", "x+3=9"], &["x+2=5", "x-3=5"], &["2x=4", "3x=9", "x=3"], &["3x+12=6", "3x+2=8"], &["2x+3=7", "2x=4", "x=2", "3x=9", "x=3"], &["x^2=4", "x=2", "x=-2"], &["x^2=4", "x=-2"],
            &["(x-2)(x-3)=0", "x-2=0", "x=2"], &["x^2-5x+6=0", "(x-2)(x-3)=0", "x=2", "x=3"], &["3x=1", "x=0.33"], &["3x=2", "x=0.67"], &["2x+3=7", "2x=7-3=4", "x=4/2=2"], &["2x+3=x+7", "2x-x=7-3", "x=4"],
            &["3(x+1)=9", "3x+3=9", "3x=6"], &["2x+y=3", "x=3"], &["(x+1)^2", "=x^2+2x+1"], &["d/dx(x^2)", "=2x"], &["f(x)=x^2", "f(2)=4"], &["f(x)=sin(x)", "f'(x)=cos(x)"], &["y=x^2", "dy/dx=2x"], &["x>2"], &["(1;2)+(3;4)=(4;6)"],
        ] {
            for grados in [false, true] {
                let j = juicio_en(ls, grados);
                assert!(matches!(j, Juicio::Bien | Juicio::NoSe | Juicio::Sigue), "{ls:?} en grados {grados}: {j:?}");
            }
        }
    }

    #[test]
    fn cuentas_mal() {
        mal(&["2+3=6"], "Revisa esta cuenta.", "5");
        mal(&["1/3+1/3=2/6"], "Revisa esta cuenta.", "2/3");
        mal(&["1.5*2=3.1"], "Revisa esta cuenta.", "3");
        mal(&["3-8=5"], "El signo está al revés.", "-5");
        mal(&["2+3*4=20"], "Primero van las multiplicaciones y divisiones, y después las sumas y restas.", "14");
        mal(&["2+2=4=5"], "Revisa esta cuenta.", "4");
        mal(&["∫_0^2 x^2 dx=4"], "La integral no da eso.", "8/3");
        mal(&["f(x)=x^2", "f(3)=6"], "Revisa esta cuenta.", "9");
        mal(&["(x+1)^2=x^2+1"], "Falta el doble producto: $(a+b)² = a²+2ab+b²$.", "x^2+2x+1");
        mal(&["3(x+2)=3x+2"], "Lo de fuera multiplica a todos los términos del paréntesis.", "3x+6");
        mal(&["(x+1)^2", "=x^2+x+1"], "Esto no es igual a lo anterior.", "x^2+2x+1");
    }

    #[test]
    fn derivadas_mal() {
        mal(&["d/dx(x^2)=3x"], "La derivada no da eso.", "2x");
        mal(&["d/dx(x^3)=3x^3"], "Al derivar una potencia, el exponente baja en 1.", "3x^2");
        mal(&["d/dx(x^3)=x^2"], "Al derivar una potencia, el exponente pasa delante multiplicando.", "3x^2");
        mal(&["d/dx(cos(x))=sin(x)"], "La derivada del coseno es menos seno.", "-sin(x)");
        mal(&["d/dx(x^2+5)=2x+5"], "La derivada de un número solo es 0.", "2x");
        mal(&["d/dx(x*sin(x))=cos(x)"], "La derivada de un producto es $f'·g + f·g'$.", "sin(x)+x·cos(x)");
        mal(&["d/dx(e^x)=x*e^(x-1)"], "$e^x$ no se deriva como una potencia: su derivada es ella misma.", "e^x");
        mal(&["g(x)=sin(3x^2+1)", "g'(x)=cos(3x^2+1)"], "Falta multiplicar por la derivada de lo de dentro (regla de la cadena).", "6x·cos(3x^2+1)");
        mal(&["g(x)=sin(3x^2+1)", "g'(x)=cos(3x^2)*6x"], "Te falta el término $+1$.", "6x·cos(3x^2+1)");
        mal(&["f(x)=x^(3)", "f'(x)=x^(2)"], "Al derivar una potencia, el exponente pasa delante multiplicando.", "3x^2");
        mal(&["d/dx(x^2)=2"], "La derivada no da eso.", "2x");
    }

    #[test]
    fn integrales_mal() {
        mal(&["∫x^2 dx=x^3+C"], "Al integrar una potencia, se divide entre el exponente nuevo.", "x^3/3+C");
        mal(&["∫_x^(2)dx=x^(3)+C"], "Al integrar una potencia, se divide entre el exponente nuevo.", "x^3/3+C");
        mal(&["∫x^2 dx=2x+C"], "Eso es la derivada, y aquí toca integrar.", "x^3/3+C");
        mal(&["∫sin(x)dx=cos(x)+C"], "Revisa el signo: la integral del seno es menos coseno, y la del coseno es seno.", "-cos(x)+C");
        mal(&["∫e^(2x)dx=e^(2x)+C"], "Falta dividir entre lo que multiplica a la x de dentro.", "e^(2x)/2+C");
        mal(&["∫(2x+3)dx=x^2+C"], "Al derivar tu resultado sale $2x$, no lo que integrabas.", "x^2+3x+C");
        mal(&["∫((dx)/(16+x^(2)))=∫((dx)/(4^(2)+x^(2)))=((1)/(4))arctan(((x)/(2)))+C"], "Al derivar tu resultado sale $1/(8(x^2/4+1))$, no lo que integrabas.", "arctan(x/4)/4+C");
        mal(&["∫(x^(2)+6x)dx=((x^(3))/(3))+6x^(2)+c."], "Al derivar tu resultado sale $x^2+12x$, no lo que integrabas.", "x^3/3+3x^2+C");
        mal(&["∫1/(9+x^2)dx=arctan(x/3)+C"], "Al derivar tu resultado sale $1/(3(x^2/9+1))$, no lo que integrabas.", "arctan(x/3)/3+C");
        for (t, sale) in [("∫1/√(9-x^2)dx=x+C", "arcsin(x/3)+C"), ("∫1/cos(x)^2 dx=x+C", "tan(x)+C"), ("∫sec(x)^2 dx=x+C", "tan(x)+C"), ("∫tan(x)dx=x+C", "-ln(|cos(x)|)+C"), ("∫1/x dx=x+C", "ln(|x|)+C"), ("∫3^x dx=x+C", "3^x/ln(3)+C")] {
            assert!(matches!(juicio(&[t]), Juicio::Fallo(_, Some(s)) if s == sale), "{t}: {:?}", juicio(&[t]));
        }
        assert_eq!(juicio(&["∫2x dx=x^2"]), Juicio::Nota("Falta la constante: $+ C$.".into()));
    }

    #[test]
    fn pasos_mal() {
        mal(&["2x+3=7", "2x=10"], "Al pasar un término al otro lado, cambia de signo.", "x = 2");
        mal(&["2x=8", "x=16"], "Lo que multiplica a la letra pasa al otro lado dividiendo.", "x = 4");
        mal(&["2x+3=7", "2x=4", "x=3"], "No cumple la ecuación de arriba.", "x = 2");
        mal(&["x^2=9", "x=2"], "No cumple la ecuación de arriba.", "x₁ = -3,  x₂ = 3");
        // Solo se marca el primer fallo; lo que sigue de él está bien hecho.
        assert_eq!(juicio(&["2x+3=7", "2x=10", "x=5"]), Juicio::Bien);
    }
}
