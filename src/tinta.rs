//! Reparte los trazos sueltos en líneas de cálculo.
use crate::letra::Trazo;

#[derive(Clone, Copy, Debug)]
pub struct Caja {
    pub x0: f32,
    pub y0: f32,
    pub x1: f32,
    pub y1: f32,
}

impl Caja {
    pub fn de(t: &Trazo) -> Self {
        let mut c = Caja { x0: f32::MAX, y0: f32::MAX, x1: f32::MIN, y1: f32::MIN };
        for p in t {
            c = c.con(&Caja { x0: p[0], y0: p[1], x1: p[0], y1: p[1] });
        }
        c
    }
    pub fn con(&self, o: &Caja) -> Self {
        Caja { x0: self.x0.min(o.x0), y0: self.y0.min(o.y0), x1: self.x1.max(o.x1), y1: self.y1.max(o.y1) }
    }
    pub fn an(&self) -> f32 {
        self.x1 - self.x0
    }
    pub fn al(&self) -> f32 {
        self.y1 - self.y0
    }
    pub fn cy(&self) -> f32 {
        (self.y0 + self.y1) / 2.0
    }
    pub fn solape_x(&self, o: &Caja) -> f32 {
        self.x1.min(o.x1) - self.x0.max(o.x0)
    }
}

#[derive(Debug)]
pub struct Grupo {
    pub trazos: Vec<usize>,
    pub caja: Caja,
    /// Filas de una cuenta en vertical, sin la raya.
    pub filas: Option<Vec<Vec<usize>>>,
    pub llave: Option<Llave>,
}

/// Función a trozos: lo que va antes de la llave y las filas de dentro.
#[derive(Clone, Debug, PartialEq)]
pub struct Llave {
    pub antes: Vec<usize>,
    pub filas: Vec<Vec<usize>>,
}

fn raiz(p: &mut [usize], mut i: usize) -> usize {
    while p[i] != i {
        p[i] = p[p[i]];
        i = p[i];
    }
    i
}

fn juntar(cajas: &[Caja], ids: &[usize]) -> Caja {
    ids.iter().map(|&i| cajas[i]).reduce(|a, b| a.con(&b)).unwrap_or(Caja { x0: 0.0, y0: 0.0, x1: 0.0, y1: 0.0 })
}

pub fn altura_tipica(cajas: &[Caja]) -> f32 {
    let mut h: Vec<f32> = cajas.iter().map(Caja::al).filter(|h| *h > 6.0).collect();
    if h.is_empty() {
        return 40.0;
    }
    h.sort_by(f32::total_cmp);
    // Puntos, comas, menos e iguales bajan la mediana; por eso el percentil 65.
    h[(h.len() * 65 / 100).min(h.len() - 1)].max(10.0)
}

/// Si `e` es exponente de `o`: pequeño, arriba y a la derecha, pegado a su base.
fn exponente(e: &Caja, o: &Caja, h: f32) -> bool {
    exponente_a(e, o, h, 0.35 * h)
}

/// `hueco`: cuánto aire puede haber entre los dos.
fn exponente_a(e: &Caja, o: &Caja, h: f32, hueco: f32) -> bool {
    e.al() < 1.1 * o.al().max(h) && e.al() > 0.2 * h && e.y1 > o.y0 - hueco && e.cy() < o.y0 && e.x0 > (o.x0 + o.x1) / 2.0 && e.x0 - o.x1 < 0.8 * h
}

pub fn agrupar(trazos: &[Trazo]) -> Vec<Grupo> {
    let cajas: Vec<Caja> = trazos.iter().map(Caja::de).collect();
    let n = cajas.len();
    let h = altura_tipica(&cajas);
    let plano = |c: &Caja| c.al() < 0.25 * c.an() && c.al() < 0.5 * h;
    // Las dos rayas de un «=»; pueden ir separadas si no hay nada en medio.
    let igual = |i: usize, j: usize| {
        let (a, b) = (&cajas[i], &cajas[j]);
        let d = (a.cy() - b.cy()).abs();
        let vacio = || !(0..n).any(|k| k != i && k != j && cajas[k].solape_x(&a.con(b)) > 0.0 && (cajas[k].cy() - a.cy()) * (cajas[k].cy() - b.cy()) < 0.0);
        i != j && plano(a) && plano(b) && a.solape_x(b) > 0.35 * a.an().max(b.an()) && (d < 0.6 * h || d < 0.9 * a.an().max(b.an()) && vacio())
    };
    // Rayas largas que no son ni signo menos ni parte de un igual.
    let rayas: Vec<usize> = (0..n)
        .filter(|&i| {
            let c = &cajas[i];
            plano(c)
                && c.an() > 0.9 * h
                && !(0..n).any(|j| igual(i, j))
        })
        .collect();

    let mut p: Vec<usize> = (0..n).collect();
    for i in 0..n {
        for j in i + 1..n {
            let (a, b) = (&cajas[i], &cajas[j]);
            // Cada línea puede ir a su tamaño: manda la letra de aquí, no la de toda la pizarra.
            let h = h.max((0.8 * a.al().max(b.al())).min(2.0 * h));
            if -a.solape_x(b) > 1.3 * h {
                continue;
            }
            let dentro = |c: &Caja, o: &Caja| c.cy() > o.y0 - 0.3 * h && c.cy() < o.y1 + 0.3 * h;
            // Una raya no pega por sí sola lo que tiene encima o debajo.
            // El palo de un «+» sí va con su raya, por ancha que sea.
            let cruza = |k: &Caja, c: &Caja| k.y0 < c.y0 - 0.1 * h && k.y1 > c.y1 + 0.1 * h;
            let raya_apilada = (rayas.contains(&i) && !cruza(b, a) || rayas.contains(&j) && !cruza(a, b)) && a.solape_x(b) > 0.0;
            if igual(i, j) || !raya_apilada && (dentro(a, b) || dentro(b, a) || exponente(a, b, h) || exponente(b, a, h)) {
                let (x, y) = (raiz(&mut p, i), raiz(&mut p, j));
                p[x] = y;
            }
        }
    }

    // Los límites de una integral, encima y debajo de sus puntas.
    for s in (0..n).filter(|&s| cajas[s].al() > 1.6 * h && es_integral(&trazos[s])) {
        let c = cajas[s];
        for i in (0..n).filter(|&i| i != s && cajas[i].al() < 1.5 * h) {
            let k = &cajas[i];
            let hueco = (c.y0 - k.y1).max(k.y0 - c.y1);
            if hueco > 0.8 * h || k.x0 > c.x1 + 1.2 * h || k.x1 < c.x0 - 0.8 * h {
                continue;
            }
            let g = raiz(&mut p, i);
            let suyo: Vec<usize> = (0..n).filter(|&j| raiz(&mut p, j) == g).collect();
            // Un renglón entero que empieza debajo no es un límite.
            if suyo.contains(&s) || juntar(&cajas, &suyo).an() < 4.0 * h && !suyo.iter().any(|&a| suyo.iter().any(|&b| igual(a, b))) {
                let x = raiz(&mut p, s);
                p[g] = x;
            }
        }
    }

    // Un exponente o unos límites anchos alejan lo que sigue: el hueco se mide entre trozos enteros.
    loop {
        let mut trozos: Vec<(usize, Vec<usize>)> = vec![];
        for i in 0..n {
            let g = raiz(&mut p, i);
            match trozos.iter_mut().find(|t| t.0 == g) {
                Some(t) => t.1.push(i),
                None => trozos.push((g, vec![i])),
            }
        }
        let par = trozos.iter().enumerate().find_map(|(k, (g, a))| {
            trozos[k + 1..].iter().find(|(_, b)| {
                let (ca, cb) = (juntar(&cajas, a), juntar(&cajas, b));
                let mayor = |v: &[usize]| altura_tipica(&v.iter().map(|&i| cajas[i]).collect::<Vec<_>>());
                let h = h.max((0.8 * mayor(a).max(mayor(b))).min(2.0 * h));
                let seguidos = (ca.x0.max(cb.x0) - ca.x1.min(cb.x1)) < 1.3 * h && ca.solape_x(&cb) < 0.3 * ca.an().min(cb.an());
                seguidos && a.iter().any(|&i| b.iter().any(|&j| {
                    let (x, y) = (&cajas[i], &cajas[j]);
                    let mismo = |c: &Caja, o: &Caja| c.cy() > o.y0 && c.cy() < o.y1;
                    -x.solape_x(y) < 4.0 * h && (mismo(x, y) || mismo(y, x))
                }))
            }).map(|b| (*g, b.0))
        });
        let Some((a, b)) = par else { break };
        p[a] = b;
    }

    // De la raya más corta a la más larga, para resolver fracciones anidadas.
    let mut orden = rayas.clone();
    orden.sort_by(|a, b| cajas[*a].an().total_cmp(&cajas[*b].an()));
    let mut verticales = vec![];
    for r in orden {
        let c = cajas[r];
        let mut grupos: Vec<(usize, Vec<usize>)> = vec![];
        for i in (0..n).filter(|&i| i != r) {
            let g = raiz(&mut p, i);
            match grupos.iter_mut().find(|x| x.0 == g) {
                Some(x) => x.1.push(i),
                None => grupos.push((g, vec![i])),
            }
        }
        // Trazos (no grupos) sobre y bajo la raya: el numerador puede estar ya unido a sus vecinos.
        // El palo de un «+» cruza su raya: no está ni encima ni debajo.
        let cruza = |k: &Caja| k.y0 < c.y0 - 0.1 * h && k.y1 > c.y1 + 0.1 * h;
        let toca = |i: usize| cajas[i].solape_x(&c) > 0.5 * cajas[i].an().max(1.0) && !cruza(&cajas[i]);
        let arriba: Vec<usize> = (0..n)
            .filter(|&i| i != r && toca(i) && cajas[i].cy() < c.cy() && c.y0 - cajas[i].y1 < 0.8 * h)
            .collect();
        let abajo: Vec<usize> = (0..n)
            .filter(|&i| i != r && toca(i) && cajas[i].cy() > c.cy() && cajas[i].y0 - c.y1 < 0.8 * h)
            .collect();
        if arriba.is_empty() {
            continue;
        }
        if !abajo.is_empty() && juntar(&cajas, &abajo).an() < c.an() * 1.15 {
            for i in arriba.into_iter().chain(abajo) {
                let (x, y) = (raiz(&mut p, i), raiz(&mut p, r));
                p[x] = y;
            }
            continue;
        }
        // Cuenta en vertical: al menos dos filas apiladas sobre la raya y nada debajo.
        let mut filas: Vec<Vec<usize>> = vec![];
        let mut techo = c.y0;
        let mut quedan: Vec<_> = grupos
            .into_iter()
            .map(|g| (juntar(&cajas, &g.1), g.1))
            .filter(|(k, _)| k.y1 < c.y1 + 0.3 * h && k.x0 > c.x0 - 1.5 * h && k.x1 < c.x1 + 0.8 * h && k.al() > 0.4 * h)
            .collect();
        quedan.sort_by(|a, b| b.0.y1.total_cmp(&a.0.y1));
        for (k, ids) in quedan {
            if techo - k.y1 > 1.1 * h {
                break;
            }
            techo = k.y0;
            filas.push(ids);
        }
        if filas.len() >= 2 {
            filas.reverse();
            let ids: Vec<usize> = filas.iter().flatten().copied().chain([r]).collect();
            for &i in &ids {
                let (x, y) = (raiz(&mut p, i), raiz(&mut p, r));
                p[x] = y;
            }
            verticales.push((r, filas));
        }
    }

    let llaves = llaves(trazos, &cajas, h, &rayas);
    for (signo, _, filas) in &llaves {
        for &i in filas.iter().flatten().chain(signo) {
            let (x, y) = (raiz(&mut p, i), raiz(&mut p, signo[0]));
            p[x] = y;
        }
    }

    let mut salida: Vec<Grupo> = vec![];
    let mut raices: Vec<usize> = vec![];
    for i in 0..n {
        let g = raiz(&mut p, i);
        match raices.iter().position(|&x| x == g) {
            Some(k) => {
                salida[k].trazos.push(i);
                salida[k].caja = salida[k].caja.con(&cajas[i]);
            }
            None => {
                raices.push(g);
                salida.push(Grupo { trazos: vec![i], caja: cajas[i], filas: None, llave: None });
            }
        }
    }
    for (r, filas) in verticales {
        let g = raiz(&mut p, r);
        if let Some(k) = raices.iter().position(|&x| x == g) {
            salida[k].filas = Some(filas);
        }
    }
    for (signo, c, filas) in llaves {
        let g = raiz(&mut p, signo[0]);
        if let Some(k) = raices.iter().position(|&x| x == g) {
            let fuera = |i: &usize| !signo.contains(i) && !filas.iter().flatten().any(|f| f == i);
            let antes = salida[k].trazos.iter().copied().filter(|i| fuera(i) && cajas[*i].x1 < c.x1).collect();
            salida[k].llave = Some(Llave { antes, filas });
        }
    }
    unir_por_igual(trazos, h, &mut salida);
    salida
}

/// Lo que sigue a un «=» en su renglón es su respuesta, aunque se deje un hueco grande:
/// suelta, «4²-2=» parecería sin terminar y el 6 se perdería.
fn unir_por_igual(trazos: &[Trazo], h: f32, grupos: &mut Vec<Grupo>) {
    let sueltos = |g: &Grupo| g.filas.is_none() && g.llave.is_none();
    let suyos = |g: &Grupo| g.trazos.iter().map(|&i| trazos[i].clone()).collect::<Vec<_>>();
    loop {
        let par = (0..grupos.len()).find_map(|a| {
            let ga = &grupos[a];
            // El vecino más cercano por la derecha que está a la altura de este.
            let (b, gb) = grupos.iter().enumerate().filter(|(b, g)| {
                let hueco = g.caja.x0 - ga.caja.x1;
                *b != a && hueco > -0.3 * h && hueco < 3.0 * h && g.caja.x1 > ga.caja.x1 && g.caja.y0 < ga.caja.y1 && g.caja.y1 > ga.caja.y0
            }).min_by(|x, y| x.1.caja.x0.total_cmp(&y.1.caja.x0))?;
            if !sueltos(ga) || !sueltos(gb) {
                return None;
            }
            let (ta, tb) = (suyos(ga), suyos(gb));
            let frente = |e: &Caja, c: &Caja| e.cy() > c.y0 - 0.3 * h && e.cy() < c.y1 + 0.3 * h;
            let cajas = |t: &[Trazo]| iguales(&t.iter().map(Caja::de).collect::<Vec<_>>());
            let (ia, ib) = (cajas(&ta), cajas(&tb));
            let acaba = acaba_en_igual(&ta).is_some() && ib.is_empty() && ia.iter().max_by(|p, q| p.x0.total_cmp(&q.x0)).is_some_and(|e| frente(e, &gb.caja));
            let empieza = ib.iter().any(|e| e.x0 <= gb.caja.x0 + 1.0 && frente(e, &ga.caja));
            // «x³/3   + 6x²»: tras la respuesta, otro término.
            let sigue = !ia.is_empty() && ib.is_empty() && (signo_en_punta(&ta, true) || gb.caja.x0 - ga.caja.x1 < 2.0 * h && signo_en_punta(&tb, false));
            (acaba || empieza || sigue).then_some((a, b))
        });
        let Some((a, b)) = par else { return };
        let g = grupos.remove(b);
        let a = &mut grupos[a - (b < a) as usize];
        a.trazos.extend(g.trazos);
        a.trazos.sort_unstable();
        a.caja = a.caja.con(&g.caja);
    }
}

/// Si en una punta (la derecha si `fin`) hay un «+» o un «-», que no es ni de un «=» ni de una fracción.
fn signo_en_punta(trazos: &[Trazo], fin: bool) -> bool {
    let cajas: Vec<Caja> = trazos.iter().map(Caja::de).collect();
    let todo = juntar(&cajas, &(0..cajas.len()).collect::<Vec<_>>());
    trazos.len() > 1 && cajas.iter().enumerate().any(|(i, c)| {
        let punta = if fin { c.x1 > todo.x1 - 2.0 } else { c.x0 < todo.x0 + 2.0 };
        punta && c.al() < 0.3 * c.an() && !cajas.iter().enumerate().any(|(j, o)| j != i && o.solape_x(c) > 0.3 * c.an().min(o.an().max(1.0)) && (o.y1 < c.y0 || o.y0 > c.y1))
    })
}

/// Busca llaves «{» de uno o dos trazos con al menos dos filas a su derecha.
fn llaves(trazos: &[Trazo], cajas: &[Caja], h: f32, rayas: &[usize]) -> Vec<(Vec<usize>, Caja, Vec<Vec<usize>>)> {
    let altos: Vec<usize> = (0..cajas.len()).filter(|&i| cajas[i].al() > 1.2 * h && cajas[i].an() < 0.7 * cajas[i].al()).collect();
    let mut signos: Vec<(Vec<usize>, Caja)> = altos.iter().map(|&i| (vec![i], cajas[i])).collect();
    for &a in &altos {
        for &b in &altos {
            let (x, y) = (&cajas[a], &cajas[b]);
            // La mitad de arriba y la de abajo, dibujadas por separado.
            if x.cy() < y.cy() && (-0.8 * h..0.35 * h).contains(&(y.y0 - x.y1)) && (x.x0 - y.x0).abs() < h {
                signos.push((vec![a, b], x.con(y)));
            }
        }
    }
    // Primero las más altas: una llave de dos trazos gana a cada una de sus mitades.
    signos.sort_by(|a, b| b.1.al().total_cmp(&a.1.al()));
    let mut o: Vec<(Vec<usize>, Caja, Vec<Vec<usize>>)> = vec![];
    for (signo, c) in signos {
        if c.al() < 2.0 * h || signo.iter().any(|i| o.iter().any(|l| l.0.contains(i) || l.2.iter().flatten().any(|f| f == i))) {
            continue;
        }
        // «{» tiene una punta a media altura que sale a la izquierda; «∫» baja sin volver a la derecha.
        let puntos = || signo.iter().flat_map(|&i| &trazos[i]).map(|p| (p[0], (p[1] - c.y0) / c.al()));
        let punta = puntos().filter(|p| (0.35..0.65).contains(&p.1)).min_by(|a, b| a.0.total_cmp(&b.0));
        let sale = |de: f32, a: f32| punta.is_some_and(|q| puntos().any(|p| p.1 > de && p.1 < a && p.0 > q.0 + 0.05 * c.al()));
        if !punta.is_some_and(|q| sale(0.1, q.1) && sale(q.1, 0.85)) {
            continue;
        }
        // Una «C» o un paréntesis se curvan poco a poco; el palo de la llave baja recto y la punta sale de golpe.
        let borde = |de: f32, a: f32| puntos().filter(|p| (de..a).contains(&p.1)).map(|p| p.0).fold(f32::MAX, f32::min);
        if signo.len() == 1 && punta.is_some_and(|q| borde(0.2, 0.3).max(borde(0.7, 0.8)) - q.0 < 0.25 * c.an()) {
            continue;
        }
        let mut dentro: Vec<usize> = (0..cajas.len())
            .filter(|i| !signo.contains(i) && cajas[*i].x0 > (c.x0 + c.x1) / 2.0 && cajas[*i].cy() > c.y0 - 0.4 * h && cajas[*i].cy() < c.y1 + 0.4 * h)
            .collect();
        dentro.sort_by(|a, b| cajas[*a].x0.total_cmp(&cajas[*b].x0));
        // Las condiciones suelen ir separadas; más allá de un hueco grande ya es otra cosa.
        let mut fin = c.x1;
        let n = dentro.iter().take_while(|&&i| {
            let cerca = cajas[i].x0 - fin < 4.0 * h;
            fin = fin.max(if cerca { cajas[i].x1 } else { fin });
            cerca
        }).count();
        dentro.truncate(n);
        // Una raya con algo encima y debajo es una fracción, no dos filas.
        // shortcut: por eso no se leen llaves con fracciones dentro; haría falta agruparlas antes de separar filas.
        let fraccion = dentro.iter().filter(|i| rayas.contains(i)).any(|&r| {
            let toca = |arriba: bool| dentro.iter().any(|&i| i != r && cajas[i].solape_x(&cajas[r]) > 0.5 * cajas[i].an() && (cajas[i].cy() < cajas[r].cy()) == arriba && (cajas[i].cy() - cajas[r].cy()).abs() < 1.2 * h);
            toca(true) && toca(false)
        });
        if fraccion {
            continue;
        }
        let filas = en_filas(cajas, h, &dentro);
        if filas.len() >= 2 {
            o.push((signo, c, filas));
        }
    }
    o
}

/// Un paréntesis alto partido en dos lecturas: lo de dentro y el resto, con una «a» en su sitio.
pub struct Parentesis {
    pub dentro: Vec<Trazo>,
    pub resto: Vec<Trazo>,
    /// Lo que sigue, si el paréntesis abre la línea y no lleva exponente.
    pub detras: Option<Vec<Trazo>>,
}

/// Cambia cada pareja de barras de valor absoluto por corchetes limpios, que el modelo sí distingue.
pub fn barras(trazos: &[Trazo]) -> Option<Vec<Trazo>> {
    let cajas: Vec<Caja> = trazos.iter().map(Caja::de).collect();
    // Si falta un paréntesis, la raya recta es ese paréntesis.
    if trazos.iter().filter_map(abombado).sum::<f32>() != 0.0 {
        return None;
    }
    let mut v: Vec<usize> = (0..trazos.len()).filter(|&i| cajas[i].an() < 0.15 * cajas[i].al() && abombado(&trazos[i]).is_none()).collect();
    v.sort_by(|a, b| cajas[*a].x0.total_cmp(&cajas[*b].x0));
    let mut o = trazos.to_vec();
    let mut hay = false;
    let mut k = 0;
    while k + 1 < v.len() {
        let (a, b) = (cajas[v[k]], cajas[v[k + 1]]);
        let dentro: Vec<Caja> = (0..trazos.len()).filter(|&i| cajas[i].x0 > a.x1 && cajas[i].x1 < b.x0 && cajas[i].al() > 0.15 * a.al() && abombado(&trazos[i]).is_none()).map(|i| cajas[i]).collect();
        let medio = |f: fn(&Caja) -> f32| {
            let mut m: Vec<f32> = dentro.iter().map(f).collect();
            m.sort_by(f32::total_cmp);
            m.get(m.len() / 2).copied()
        };
        // Un «1» o una «l» se apoyan en el renglón; una barra sobresale por arriba y por abajo.
        let sobresale = |c: &Caja| medio(|c| c.y0).is_some_and(|y| c.y0 < y - 0.08 * c.al()) && medio(|c| c.y1).is_some_and(|y| c.y1 > y + 0.08 * c.al());
        if a.al().max(b.al()) < 1.6 * a.al().min(b.al()) && sobresale(&a) && sobresale(&b) {
            for (i, c, x, s) in [(v[k], a, a.x0, 1.0), (v[k + 1], b, b.x1, -1.0)] {
                let ala = x + s * 0.12 * c.al();
                o[i] = vec![[ala, c.y0], [x, c.y0], [x, c.y1], [ala, c.y1]];
            }
            hay = true;
            k += 1;
        }
        k += 1;
    }
    hay.then_some(o)
}

/// Hacia dónde se abomba un trazo alto que baja sin volver: -1 es «(», 1 es «)».
fn abombado(t: &Trazo) -> Option<f32> {
    let c = Caja::de(t);
    let (a, b) = (t.first()?, t.last()?);
    // Un paréntesis baja de una vez; una «d» sube y baja.
    let recorrido: f32 = t.windows(2).map(|p| (p[1][1] - p[0][1]).abs()).sum();
    if c.an() > 0.75 * c.al() || (a[1] - b[1]).abs() < 0.85 * c.al() || recorrido > 1.3 * c.al() || es_integral(t) {
        return None;
    }
    let desvio = |p: &[f32; 2]| (p[0] - a[0] - (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1])) / c.al();
    let (min, max) = t.iter().map(desvio).fold((0.0f32, 0.0f32), |(m, n), d| (m.min(d), n.max(d)));
    // Una «∫» se abomba a los dos lados; un «1» o una barra, a ninguno.
    match (-min > 0.1, max > 0.1) {
        (true, false) => Some(-1.0),
        (false, true) => Some(1.0),
        _ => None,
    }
}

/// «∫»: un trazo alto con la punta de arriba a la derecha, la de abajo a la izquierda y panza a los dos lados.
/// «∞» o «-∞»: un ocho tumbado de un solo trazo, que da dos vueltas en sentidos opuestos.
pub fn infinito(trazos: &[Trazo]) -> Option<&'static str> {
    let ocho = |t: &Trazo| {
        let c = Caja::de(t);
        let mut p = vec![*t.first()?];
        for q in t {
            let u = p[p.len() - 1];
            if (q[0] - u[0]).hypot(q[1] - u[1]) > 0.08 * c.an().max(c.al()) {
                p.push(*q);
            }
        }
        let rumbo: Vec<f32> = p.windows(2).map(|w| (w[1][1] - w[0][1]).atan2(w[1][0] - w[0][0])).collect();
        let pi = std::f32::consts::PI;
        let giro: Vec<f32> = rumbo.windows(2).map(|w| (w[1] - w[0] + pi).rem_euclid(2.0 * pi) - pi).collect();
        let (neto, total) = giro.iter().fold((0.0, 0.0), |s, g| (s.0 + g, s.1 + g.abs()));
        (c.an() > 1.1 * c.al() && neto.abs() < 0.7 * pi && total > 2.4 * pi).then_some(c)
    };
    match trazos {
        [t] => ocho(t).map(|_| "∞"),
        [a, b] => {
            let (raya, otro) = if Caja::de(a).x0 < Caja::de(b).x0 { (a, b) } else { (b, a) };
            let (r, o) = (Caja::de(raya), ocho(otro)?);
            (r.an() > 3.0 * r.al() && r.x1 < o.x0 + 0.3 * o.an()).then_some("-∞")
        }
        _ => None,
    }
}

fn es_integral(t: &Trazo) -> bool {
    let c = Caja::de(t);
    let (Some(a), Some(b)) = (t.first(), t.last()) else { return false };
    let (a, b) = if a[1] < b[1] { (a, b) } else { (b, a) };
    // Un «3» o un «5» grandes también son una ese, pero van y vienen más.
    let vaiven: f32 = t.windows(2).map(|p| (p[1][0] - p[0][0]).abs()).sum();
    if vaiven > 2.0 * c.an() && c.an() > 0.25 * c.al() || c.an() > 0.8 * c.al() || b[1] - a[1] < 0.7 * c.al() || a[0] - b[0] < 0.08 * c.al() {
        return false;
    }
    let desvio = |p: &[f32; 2]| (p[0] - a[0] - (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1])) / c.al();
    let (min, max) = t.iter().map(desvio).fold((0.0f32, 0.0f32), |(m, n), d| (m.min(d), n.max(d)));
    min < -0.03 && max > 0.03
}

/// Una integral partida en sus piezas.
pub struct Integral {
    pub signo: Trazo,
    pub abajo: Vec<Trazo>,
    pub arriba: Vec<Trazo>,
    pub cuerpo: Vec<Trazo>,
}

/// «x=» delante de unos trazos: un signo suelto se lee mucho mejor con algo de contexto.
pub fn con_prefijo(trazos: &[Trazo]) -> Vec<Trazo> {
    let cajas: Vec<Caja> = trazos.iter().map(Caja::de).collect();
    let c = juntar(&cajas, &(0..trazos.len()).collect::<Vec<_>>());
    let h = altura_tipica(&cajas);
    let en = |v: [[f32; 2]; 2]| v.iter().map(|p| [c.x0 + (p[0] - 1.9) * h, c.y1 + (p[1] - 1.0) * h]).collect::<Trazo>();
    let mut o = vec![en([[0.0, 0.4], [0.5, 1.0]]), en([[0.5, 0.4], [0.0, 1.0]]), en([[0.95, 0.5], [1.5, 0.5]]), en([[0.95, 0.75], [1.5, 0.75]])];
    o.extend_from_slice(trazos);
    o
}

/// «dx» limpio detrás de una función, en lugar del que escribió el usuario.
pub fn con_dx(trazos: &[Trazo]) -> Vec<Trazo> {
    let cajas: Vec<Caja> = trazos.iter().map(Caja::de).collect();
    let c = juntar(&cajas, &(0..trazos.len()).collect::<Vec<_>>());
    let h = altura_tipica(&cajas);
    let ultima = cajas.iter().filter(|k| k.y1 > c.cy()).max_by(|a, b| a.x1.total_cmp(&b.x1)).unwrap_or(&c);
    let en = |v: &[[f32; 2]]| v.iter().map(|p| [c.x1 + (0.45 + p[0]) * h, ultima.y1.min(c.cy() + 0.6 * h) + (p[1] - 1.0) * h]).collect::<Trazo>();
    let panza: Vec<[f32; 2]> = (0..=16).map(|n| n as f32 / 16.0 * std::f32::consts::TAU).map(|g| [0.24 * (1.0 + g.cos()), 0.7 - 0.29 * g.sin()]).collect();
    let mut o = trazos.to_vec();
    o.extend([en(&panza), en(&[[0.48, -0.05], [0.48, 1.0]]), en(&[[0.72, 0.42], [1.2, 1.0]]), en(&[[1.2, 0.42], [0.72, 1.0]])]);
    o
}

/// Una «d»: panza abajo a la izquierda y palo que sube por la derecha.
fn es_d(t: &Trazo) -> bool {
    let c = Caja::de(t);
    if c.an() < 0.3 * c.al() || c.an() > 1.1 * c.al() {
        return false;
    }
    let alto = |de: f32, a: f32| t.iter().filter(|p| (de..=a).contains(&((p[0] - c.x0) / c.an()))).map(|p| (p[1] - c.y0) / c.al()).fold(1.0, f32::min);
    // El palo puede ir antes o después de la panza, pero arriba no hay nada a su derecha.
    let punta = t.iter().min_by(|a, b| a[1].total_cmp(&b[1])).map_or(0.0, |p| p[0]);
    let limpio = t.iter().all(|p| p[1] > c.y0 + 0.4 * c.al() || p[0] < punta + 0.35 * c.an());
    limpio && alto(0.0, 0.3) > 0.2 && alto(0.4, 1.0) < 0.05 && t.iter().any(|p| p[0] < c.x0 + 0.3 * c.an() && p[1] > c.y0 + 0.6 * c.al())
}

/// Lo que cierra una integral: los trazos de «dx» y si detrás hay un «=».
pub struct Cierre {
    pub dx: Vec<Trazo>,
    pub igual: bool,
}

/// Separa el final «dx» o «dx=», que siempre está en el mismo sitio, de la función.
pub fn cierre(cuerpo: &[Trazo]) -> Option<(Vec<Trazo>, Cierre)> {
    let mut v: Vec<(Caja, &Trazo)> = cuerpo.iter().map(|t| (Caja::de(t), t)).collect();
    v.sort_by(|a, b| a.0.x0.total_cmp(&b.0.x0));
    let igual = v.len() > 2 && tiene_igual(&[v[v.len() - 1].1.clone(), v[v.len() - 2].1.clone()]);
    v.truncate(v.len() - if igual { 2 } else { 0 });
    // La última letra, de uno o dos trazos cruzados, y justo antes la «d».
    let k = (1..=2).find_map(|n| {
        let k = v.len().checked_sub(n + 1)?;
        let letra = v[k + 1..].iter().map(|x| x.0).reduce(|a, b| a.con(&b))?;
        let cruzados = n == 1 || v[k + 1].0.solape_x(&v[k + 2].0) > 0.4 * v[k + 1].0.an().min(v[k + 2].0.an());
        let d = &v[k].0;
        (cruzados && es_d(v[k].1) && d.al() > 1.1 * letra.al() && letra.x0 - d.x1 < d.al() && letra.cy() > d.y0 && letra.cy() < d.y1 + 0.3 * d.al()).then_some(k)
    })?;
    let dx = v.split_off(k).into_iter().map(|x| x.1.clone()).collect();
    (!v.is_empty()).then(|| (v.into_iter().map(|x| x.1.clone()).collect(), Cierre { dx, igual }))
}

/// La integral con la que empieza una línea, si tiene los dos límites.
pub fn integral(trazos: &[Trazo]) -> Option<Integral> {
    let cajas: Vec<Caja> = trazos.iter().map(Caja::de).collect();
    let mut orden: Vec<usize> = (0..trazos.len()).collect();
    orden.sort_by(|a, b| cajas[*a].x0.total_cmp(&cajas[*b].x0));
    // Un límite puede asomar a la izquierda de la «∫».
    let s = *orden.iter().take(4).find(|&&i| es_integral(&trazos[i]))?;
    let c = cajas[s];
    orden.retain(|&i| i != s);
    let h = altura_tipica(&orden.iter().map(|&i| cajas[i]).collect::<Vec<_>>());
    if c.al() < 1.5 * h {
        return None;
    }
    let (mut fin, mut limites, mut cuerpo) = ([c.x1; 2], [vec![], vec![]], vec![]);
    for i in orden {
        let k = &cajas[i];
        let lado = if k.cy() < c.y0 + 0.25 * c.al() { 0 } else { 1 };
        // Los límites van seguidos desde la punta; un exponente del cuerpo queda lejos.
        if (lado == 0 || k.cy() > c.y1 - 0.25 * c.al()) && k.x0 - fin[lado] < 0.8 * h && k.al() < 0.6 * c.al() {
            fin[lado] = fin[lado].max(k.x1);
            limites[lado].push(trazos[i].clone());
        } else if k.x1 > c.x0 {
            cuerpo.push(trazos[i].clone());
        } else {
            return None;
        }
    }
    let [arriba, abajo] = limites;
    (!arriba.is_empty() && !abajo.is_empty() && !cuerpo.is_empty()).then_some(Integral { signo: trazos[s].clone(), abajo, arriba, cuerpo })
}

/// Los trazos de delante de una nota «(÷2)» al final de la línea. El modelo lo lee como «(-2)»,
/// que sería una multiplicación; los puntos encima y debajo de la raya no engañan.
pub fn division_anotada(trazos: &[Trazo]) -> Option<Vec<Trazo>> {
    let cajas: Vec<Caja> = trazos.iter().map(Caja::de).collect();
    let cierra = (0..trazos.len()).max_by(|a, b| cajas[*a].x1.total_cmp(&cajas[*b].x1)).filter(|&i| abombado(&trazos[i]) == Some(1.0))?;
    let abre = (0..trazos.len()).filter(|&i| i != cierra && abombado(&trazos[i]) == Some(-1.0)).max_by(|a, b| cajas[*a].x0.total_cmp(&cajas[*b].x0))?;
    let mitad = |i: usize| (cajas[i].x0 + cajas[i].x1) / 2.0;
    let h = cajas[abre].al();
    let (dentro, resto): (Vec<usize>, Vec<usize>) = (0..trazos.len()).filter(|&i| i != abre && i != cierra).partition(|&i| mitad(i) > mitad(abre));
    let (puntos, signos): (Vec<usize>, Vec<usize>) = dentro.into_iter().partition(|&i| cajas[i].an().max(cajas[i].al()) < 0.2 * h);
    let raya = signos.iter().copied().min_by(|a, b| mitad(*a).total_cmp(&mitad(*b))).filter(|&i| cajas[i].al() < 0.35 * cajas[i].an() && cajas[i].an() < h)?;
    let r = cajas[raya];
    let suyos: Vec<f32> = puntos.into_iter().filter(|&i| mitad(i) > r.x0 - 0.3 * r.an() && mitad(i) < r.x1 + 0.3 * r.an()).map(|i| cajas[i].cy()).collect();
    let hay = suyos.iter().any(|y| *y < r.cy()) && suyos.iter().any(|y| *y > r.cy()) && !resto.is_empty();
    hay.then(|| resto.into_iter().map(|i| trazos[i].clone()).collect())
}

pub fn parentesis(trazos: &[Trazo]) -> Option<Parentesis> {
    let cajas: Vec<Caja> = trazos.iter().map(Caja::de).collect();
    let mut arcos: Vec<(usize, f32)> = (0..trazos.len()).filter_map(|i| Some((i, abombado(&trazos[i])?))).collect();
    arcos.sort_by(|a, b| cajas[a.0].x0.total_cmp(&cajas[b.0].x0));
    arcos.iter().enumerate().filter(|(_, a)| a.1 < 0.0).find_map(|(k, &(i, _))| {
        let mut nivel = 0.0;
        let &(j, _) = arcos[k..].iter().find(|a| {
            nivel -= a.1;
            nivel == 0.0
        })?;
        partir_en(trazos, &cajas, i, j, None)
    })
}

/// Las dos filas de «n sobre k».
type Filas = [Vec<Trazo>; 2];

/// «n sobre k»: un paréntesis con dos filas y sin raya entre ellas, o varios pegados. Devuelve las filas y lo demás.
pub fn combinatoria(trazos: &[Trazo]) -> Option<(Vec<Filas>, Parentesis)> {
    let filas = |dentro: &[Trazo]| {
        let cajas: Vec<Caja> = dentro.iter().map(Caja::de).collect();
        let v = en_filas(&cajas, altura_tipica(&cajas), &(0..dentro.len()).collect::<Vec<_>>());
        let [n, k] = &v[..] else { return None };
        let (a, b) = (juntar(&cajas, n), juntar(&cajas, k));
        // Un subíndice queda a la derecha de su letra, no debajo.
        let apiladas = a.solape_x(&b) > 0.5 * a.an().min(b.an()) && b.y0 - a.y1 > -0.15 * a.al().min(b.al());
        let raya = cajas.iter().any(|c| c.an() > 3.0 * c.al() && c.cy() > a.y0 + 0.9 * a.al() && c.cy() < b.y0 + 0.1 * b.al());
        (apiladas && !raya).then(|| [n, k].map(|f| f.iter().map(|&i| dentro[i].clone()).collect::<Vec<_>>()))
    };
    let cajas: Vec<Caja> = trazos.iter().map(Caja::de).collect();
    // Los paréntesis altos salen casi rectos: aquí los delata lo que encierran, no su curva.
    let mut altos: Vec<usize> = (0..trazos.len()).filter(|&i| cajas[i].an() < 0.5 * cajas[i].al() && !es_integral(&trazos[i])).collect();
    altos.sort_by(|a, b| cajas[*a].x0.total_cmp(&cajas[*b].x0));
    let desde = |k: usize| altos[k + 1..].iter().enumerate().find_map(|(n, &j)| {
        let i = altos[k];
        let p = partir_en(trazos, &cajas, i, j, None)?;
        let mayor = p.dentro.iter().map(|t| Caja::de(t).al()).fold(0.0, f32::max);
        let (a, b) = (cajas[i].al(), cajas[j].al());
        let v = (a.min(b) > 1.5 * mayor && a.max(b) < 1.6 * a.min(b)).then(|| filas(&p.dentro)).flatten()?;
        Some((v, k + 1 + n))
    });
    let (k, (v, mut fin)) = (0..altos.len()).find_map(|k| Some((k, desde(k)?)))?;
    let h = v.iter().flatten().map(|t| Caja::de(t).al()).fold(0.0, f32::max);
    let mut filas = vec![v];
    while let Some((v, otro)) = altos.get(fin + 1).filter(|&&i| {
        // Nada entre un paréntesis y el siguiente.
        let (a, b) = (cajas[altos[fin]], cajas[i]);
        cajas.iter().all(|c| { let m = (c.x0 + c.x1) / 2.0; m <= (a.x0 + a.x1) / 2.0 || m >= (b.x0 + b.x1) / 2.0 })
    }).and_then(|_| desde(fin + 1)) {
        filas.push(v);
        fin = otro;
    }
    Some((filas, partir_en(trazos, &cajas, altos[k], altos[fin], Some(h))?))
}

/// Si empieza por un punto de multiplicar, lo que va detrás.
pub fn sin_punto(trazos: &[Trazo]) -> Option<Vec<Trazo>> {
    let i = (0..trazos.len()).min_by(|&a, &b| Caja::de(&trazos[a]).x0.total_cmp(&Caja::de(&trazos[b]).x0))?;
    let resto = [&trazos[..i], &trazos[i + 1..]].concat();
    let (p, cajas) = (Caja::de(&trazos[i]), resto.iter().map(Caja::de).collect::<Vec<_>>());
    let b = cajas.iter().filter(|c| c.al() > 0.3 * altura_tipica(&cajas)).min_by(|a, b| a.x0.total_cmp(&b.x0))?;
    (p.an().max(p.al()) < 0.25 * b.al() && p.x1 < b.x0 && p.cy() > b.y0 && p.cy() < b.y1 + 0.3 * b.al()).then_some(resto)
}

/// Junta a su base los exponentes escritos muy arriba, que el modelo toma por un numerador.
pub fn acercar_exponentes(trazos: &[Trazo]) -> Vec<Trazo> {
    let mut t = trazos.to_vec();
    let cajas: Vec<Caja> = t.iter().map(Caja::de).collect();
    let h = altura_tipica(&cajas);
    for i in 0..t.len() {
        let base = (0..t.len()).filter(|&j| j != i && cajas[j].al() > 0.6 * h && cajas[i].y1 < cajas[j].y0 + 0.15 * h && exponente_a(&cajas[i], &cajas[j], h, 0.6 * h)).max_by(|&a, &b| cajas[a].x1.total_cmp(&cajas[b].x1));
        if let Some(b) = base.map(|j| cajas[j]) {
            let (dx, dy) = ((b.x1 + 0.05 * h - cajas[i].x0).max(0.0), b.y0 + 0.3 * b.al() - cajas[i].y1);
            t[i].iter_mut().for_each(|p| *p = [p[0] + dx, p[1] + dy]);
        }
    }
    t
}

/// Un 0 de un solo trazo: una vuelta entera que acaba donde empezó.
pub fn es_cero(t: &Trazo) -> bool {
    let c = Caja::de(t);
    let v: Vec<[f32; 2]> = t.windows(2).map(|p| [p[1][0] - p[0][0], p[1][1] - p[0][1]]).filter(|d| *d != [0.0, 0.0]).collect();
    let giro: f32 = v.windows(2).map(|p| (p[0][0] * p[1][1] - p[0][1] * p[1][0]).atan2(p[0][0] * p[1][0] + p[0][1] * p[1][1])).sum();
    let (a, b) = (t[0], t[t.len() - 1]);
    c.al() > 8.0 && c.an() > 0.3 * c.al() && c.an() < 1.3 * c.al() && (0.75..1.2).contains(&(giro.abs() / std::f32::consts::TAU)) && (a[0] - b[0]).hypot(a[1] - b[1]) < 0.45 * c.al()
}

/// Un 1 de un solo trazo: un palo, con o sin el rabito que sube hasta su punta.
pub fn es_uno(t: &Trazo) -> bool {
    let c = Caja::de(t);
    let al = c.al();
    let k = (0..t.len()).min_by(|&a, &b| t[a][1].total_cmp(&t[b][1])).unwrap_or(0);
    let b = (k..t.len()).max_by(|&a, &b| t[a][1].total_cmp(&t[b][1])).unwrap_or(k);
    let (ini, alto, fin) = (t[0], t[k], t[b]);
    // Al levantar el lápiz queda a veces un ganchito.
    let gancho = t[b..].iter().all(|p| (p[0] - fin[0]).hypot(p[1] - fin[1]) < 0.22 * al);
    let baja = |v: &[[f32; 2]], s: f32| v.windows(2).all(|p| s * (p[1][1] - p[0][1]) > -0.06 * al);
    let recto = |v: &[[f32; 2]]| v.iter().all(|p| (p[0] - alto[0] - (fin[0] - alto[0]) * (p[1] - alto[1]) / (fin[1] - alto[1]).max(1.0)).abs() < 0.15 * al);
    let (sube, lado) = (ini[1] - alto[1], alto[0] - ini[0]);
    // El 7 empieza de lado; el 1, subiendo.
    let rabito = lado < 0.12 * al || sube > 0.5 * lado && sube < 0.85 * al;
    al > 8.0 && c.an() < 0.65 * al && gancho && fin[1] - alto[1] > 0.95 * al && rabito && lado > -0.12 * al && baja(&t[..=k], -1.0) && baja(&t[k..=b], 1.0) && recto(&t[k..=b])
}

/// Los puntos sueltos entre dos signos, de izquierda a derecha, y si cada uno multiplica.
///
/// El decimal va pegado a sus cifras y en el renglón; el de multiplicar, separado o a media altura.
pub fn puntos(trazos: &[Trazo]) -> Vec<bool> {
    let cajas: Vec<Caja> = trazos.iter().map(Caja::de).collect();
    let h = altura_tipica(&cajas);
    let mut v: Vec<&Caja> = cajas.iter().filter(|p| p.an().max(p.al()) < 0.2 * h).collect();
    v.sort_by(|a, b| a.x0.total_cmp(&b.x0));
    v.into_iter().filter_map(|p| {
        let grandes = || cajas.iter().filter(|c| c.al() > 0.4 * h && p.cy() > c.y0 && p.cy() < c.y1 + 0.3 * h);
        // Con algo encima o debajo es el de «!», «i» o «÷».
        if cajas.iter().any(|c| !std::ptr::eq(c, p) && c.solape_x(p) > 0.0 && (c.cy() - p.cy()).abs() < 1.5 * h) {
            return None;
        }
        let a = grandes().filter(|c| c.x1 <= p.x0).max_by(|a, b| a.x1.total_cmp(&b.x1))?;
        let b = grandes().filter(|c| c.x0 >= p.x1).min_by(|a, b| a.x0.total_cmp(&b.x0))?;
        // Entre sus vecinos: unos paréntesis altos agrandan la letra típica.
        let h = a.al().min(b.al());
        let sube = (a.y1.min(b.y1) - p.cy()) / h;
        let hueco = (p.x0 - a.x1).min(b.x0 - p.x1) / h;
        Some(sube > 0.1 && sube + 0.5 * hueco > 0.3)
    }).collect()
}

/// Cuántos «!» hay: un palo con un punto justo debajo.
pub fn factoriales(trazos: &[Trazo]) -> usize {
    let cajas: Vec<Caja> = trazos.iter().map(Caja::de).collect();
    let h = altura_tipica(&cajas);
    cajas.iter().filter(|s| s.al() > 0.4 * h && s.an() < 0.4 * s.al() && cajas.iter().any(|p| {
        p.an().max(p.al()) < 0.3 * s.al() && ((p.x0 + p.x1) - (s.x0 + s.x1)).abs() < 0.6 * s.al() && p.cy() > s.y1 && p.y0 - s.y1 < 0.6 * s.al()
    })).count()
}

/// Lo que encierran los trazos `i` y `j`, y el resto de la línea. `h` es el alto de la letra; si falta, el de lo de dentro.
fn partir_en(trazos: &[Trazo], cajas: &[Caja], i: usize, j: usize, h: Option<f32>) -> Option<Parentesis> {
    let (a, b) = (cajas[i], cajas[j]);
    let c = a.con(&b);
    let mitad = |c: &Caja| (c.x0 + c.x1) / 2.0;
    let es_dentro = |q: &Caja| mitad(q) > mitad(&a) && q.x0 < mitad(&b) && mitad(q) < b.x1 && q.cy() > c.y0 - 0.1 * c.al() && q.cy() < c.y1 + 0.1 * c.al();
    let (dentro, fuera): (Vec<usize>, Vec<usize>) = (0..trazos.len()).filter(|k| *k != i && *k != j).partition(|&k| es_dentro(&cajas[k]));
    let h = h.unwrap_or_else(|| altura_tipica(&dentro.iter().map(|&k| cajas[k]).collect::<Vec<_>>()));
    // Dos letras «c» o las mitades de una «x» no son un paréntesis.
    if dentro.is_empty() || a.al().min(b.al()) < 1.15 * h {
        return None;
    }
    let (antes, despues): (Vec<usize>, Vec<usize>) = fuera.into_iter().partition(|&k| mitad(&cajas[k]) < mitad(&c));
    let (elevado, sigue): (Vec<usize>, Vec<usize>) = despues.into_iter().partition(|&k| cajas[k].cy() < c.y0 + 0.2 * c.al() && cajas[k].y1 < c.cy() && cajas[k].x0 - b.x1 < 0.8 * h);
    let x = antes.iter().map(|&k| cajas[k].x1 + 0.15 * h).fold(a.x0, f32::max);
    let y = c.cy();
    // Una «a» limpia: un óvalo y su palo.
    let ovalo = (0..=16).map(|n| n as f32 / 16.0 * std::f32::consts::TAU).map(|g| [x + 0.23 * h * (1.0 + g.cos()), y + h * (0.1 - 0.3 * g.sin())]).collect();
    let mut resto: Vec<Trazo> = antes.iter().map(|&k| trazos[k].clone()).collect();
    resto.extend([ovalo, vec![[x + 0.46 * h, y - 0.18 * h], [x + 0.46 * h, y + 0.3 * h], [x + 0.55 * h, y + 0.4 * h]]]);
    let mut fin = x + 0.55 * h;
    let mover = |ids: &[usize], dx: f32, dy: f32| ids.iter().map(|&k| trazos[k].iter().map(|p| [p[0] + dx, p[1] + dy]).collect::<Trazo>()).collect::<Vec<_>>();
    if !elevado.is_empty() {
        let e = juntar(cajas, &elevado);
        resto.extend(mover(&elevado, fin + 0.1 * h - e.x0, y - 0.15 * h - e.y1));
        fin += 0.1 * h + e.an();
    }
    let detras = (antes.is_empty() && elevado.is_empty()).then(|| sigue.iter().map(|&k| trazos[k].clone()).collect());
    if !sigue.is_empty() {
        resto.extend(mover(&sigue, fin + 0.25 * h - juntar(cajas, &sigue).x0, 0.0));
    }
    Some(Parentesis { dentro: dentro.iter().map(|&k| trazos[k].clone()).collect(), resto, detras })
}

/// Separa en filas por la altura de los signos grandes; los pequeños van con su vecino.
fn en_filas(cajas: &[Caja], h: f32, ids: &[usize]) -> Vec<Vec<usize>> {
    let (mut grandes, chicos): (Vec<usize>, Vec<usize>) = ids.iter().partition(|&&i| {
        // Un exponente no es otra fila, por grande que se escriba.
        cajas[i].al() > 0.6 * h && !ids.iter().any(|&j| j != i && exponente(&cajas[i], &cajas[j], h))
    });
    grandes.sort_by(|a, b| cajas[*a].cy().total_cmp(&cajas[*b].cy()));
    let mut filas: Vec<Vec<usize>> = vec![];
    let mut ultimo = f32::MIN;
    for i in grandes {
        if cajas[i].cy() - ultimo > 0.7 * h {
            filas.push(vec![]);
        }
        ultimo = cajas[i].cy();
        if let Some(f) = filas.last_mut() {
            f.push(i);
        }
    }
    let lejos = |i: usize, j: usize| {
        let (a, b) = (&cajas[i], &cajas[j]);
        (-a.solape_x(b)).max(0.0) + 2.0 * (a.cy() - b.cy()).abs()
    };
    for i in chicos {
        let cerca = |f: &Vec<usize>| f.iter().map(|&j| lejos(i, j)).fold(f32::MAX, f32::min);
        if let Some(f) = filas.iter_mut().min_by(|a, b| cerca(a).total_cmp(&cerca(b))) {
            f.push(i);
        }
    }
    for f in &mut filas {
        // Una coma o una mota al final o flotando no es parte de la cuenta.
        let grande = f.iter().map(|&i| cajas[i]).filter(|c| c.al() > 0.6 * h).reduce(|a, b| a.con(&b));
        if let Some(g) = grande {
            f.retain(|&i| cajas[i].al().max(cajas[i].an()) > 0.12 * h || cajas[i].cy() > g.y1 - 0.4 * h);
        }
        f.sort_by(|a, b| cajas[*a].x0.total_cmp(&cajas[*b].x0));
    }
    filas
}

/// Maneras de partir una fila en dos por sus huecos, del más ancho al más estrecho.
pub fn huecos(trazos: &[Trazo], fila: &[usize]) -> Vec<(Vec<usize>, Vec<usize>)> {
    let mut v: Vec<(Caja, usize)> = fila.iter().map(|&i| (Caja::de(&trazos[i]), i)).collect();
    v.sort_by(|a, b| a.0.x0.total_cmp(&b.0.x0));
    let mut fin = f32::MIN;
    let mut cortes: Vec<(f32, usize)> = vec![];
    for (k, (c, _)) in v.iter().enumerate() {
        if k > 0 && c.x0 > fin {
            cortes.push((c.x0 - fin, k));
        }
        fin = fin.max(c.x1);
    }
    cortes.sort_by(|a, b| b.0.total_cmp(&a.0));
    let ids: Vec<usize> = v.iter().map(|x| x.1).collect();
    cortes.into_iter().map(|(_, k)| (ids[..k].to_vec(), ids[k..].to_vec())).collect()
}

/// Quita la coma con la que se suele acabar un trozo.
pub fn sin_coma(trazos: &[Trazo], ids: &[usize]) -> Vec<usize> {
    let v: Vec<Caja> = ids.iter().map(|&i| Caja::de(&trazos[i])).collect();
    let todo = v.iter().copied().reduce(|a, b| a.con(&b));
    let coma = v.iter().enumerate().max_by(|a, b| a.1.x0.total_cmp(&b.1.x0)).filter(|(_, c)| {
        todo.is_some_and(|t| c.al() < 0.5 * t.al() && c.an() < 0.4 * t.al() && c.y0 > t.y0 + 0.45 * t.al() && c.y1 > t.y0 + 0.7 * t.al())
    }).map(|x| x.0);
    ids.iter().enumerate().filter(|(k, _)| Some(*k) != coma).map(|x| *x.1).collect()
}

/// Los «=» del papel: dos rayas cortas, parecidas y una sobre otra.
fn iguales(cajas: &[Caja]) -> Vec<Caja> {
    let c: Vec<&Caja> = cajas.iter().filter(|c| c.al() < 0.4 * c.an()).collect();
    c.iter().enumerate().flat_map(|(i, a)| {
        c[i + 1..].iter().filter(|b| {
            let an = a.an().max(b.an());
            a.solape_x(b) > 0.35 * an && a.an().min(b.an()) > 0.5 * an && (a.cy() - b.cy()).abs() < an
        }).map(|b| a.con(b))
    }).collect()
}

pub fn tiene_igual(trazos: &[Trazo]) -> bool {
    !iguales(&trazos.iter().map(Caja::de).collect::<Vec<_>>()).is_empty()
}

/// Cuántos «=» hay, si la línea acaba en uno: detrás no hay nada que leer.
pub fn acaba_en_igual(trazos: &[Trazo]) -> Option<usize> {
    let cajas: Vec<Caja> = trazos.iter().map(Caja::de).collect();
    let v = iguales(&cajas);
    let u = v.iter().max_by(|a, b| a.x0.total_cmp(&b.x0))?;
    cajas.iter().all(|c| (c.x0 + c.x1) / 2.0 <= u.x1).then_some(v.len())
}

/// Separa los signos de una línea sencilla por huecos horizontales.
pub fn signos(trazos: &[Trazo], ids: &[usize]) -> Vec<Vec<usize>> {
    let mut v: Vec<(Caja, usize)> = ids.iter().map(|&i| (Caja::de(&trazos[i]), i)).collect();
    v.sort_by(|a, b| a.0.x0.total_cmp(&b.0.x0));
    let mut o: Vec<(Caja, Vec<usize>)> = vec![];
    for (c, i) in v {
        match o.last_mut() {
            Some((k, l)) if k.solape_x(&c) > 0.35 * k.an().min(c.an()).max(1.0) => {
                *k = k.con(&c);
                l.push(i);
            }
            _ => o.push((c, vec![i])),
        }
    }
    o.into_iter().map(|x| x.1).collect()
}

#[cfg(test)]
mod pruebas {
    use super::*;

    fn caja(x: f32, y: f32, a: f32, h: f32) -> Trazo {
        vec![[x, y], [x + a, y + h]]
    }
    /// Palabra de `n` signos de 24x40 desde (x, y).
    fn palabra(x: f32, y: f32, n: usize) -> Vec<Trazo> {
        (0..n).map(|i| caja(x + i as f32 * 32.0, y, 24.0, 40.0)).collect()
    }

    #[test]
    fn division_tras_la_ecuacion() {
        let arco = |x: f32, s: f32| -> Trazo { (0..=8).map(|n| n as f32 / 8.0).map(|k| [x - s * 8.0 * (k * std::f32::consts::PI).sin(), 40.0 * k]).collect() };
        let (raya, arriba, abajo) = (vec![[116.0, 20.0], [128.0, 20.0]], vec![[122.0, 11.0]], vec![[122.0, 30.0]]);
        let base = [palabra(0.0, 0.0, 2), vec![arco(110.0, 1.0), raya, caja(134.0, 5.0, 12.0, 28.0), arco(150.0, -1.0)]].concat();
        let con = |p: &[&Trazo]| [base.clone(), p.iter().map(|t| t.to_vec()).collect()].concat();
        assert_eq!(division_anotada(&con(&[&arriba, &abajo])).unwrap().len(), 2);
        // «(-2)», con un punto suelto o sin él, es una multiplicación.
        assert!(division_anotada(&con(&[])).is_none() && division_anotada(&con(&[&abajo])).is_none());
    }

    #[test]
    fn separa_lineas_y_columnas() {
        let t = [palabra(0.0, 0.0, 5), palabra(0.0, 75.0, 4), palabra(600.0, 0.0, 3)].concat();
        let g = agrupar(&t);
        assert_eq!(g.iter().map(|g| g.trazos.len()).collect::<Vec<_>>(), [5, 4, 3]);
    }

    #[test]
    fn igual_y_exponente_van_con_su_linea() {
        let mut t = palabra(0.0, 0.0, 2);
        t.push(caja(66.0, -14.0, 14.0, 20.0));
        t.push(caja(95.0, 14.0, 26.0, 1.0));
        t.push(caja(95.0, 26.0, 26.0, 1.0));
        assert_eq!(agrupar(&t).len(), 1);
    }

    #[test]
    fn dx_al_final() {
        for f in ["pruebas/real_tamanos.json", "pruebas/real_integral.json"] {
            let v: Vec<Vec<f32>> = serde_json::from_slice(&std::fs::read(f).unwrap()).unwrap();
            let t: Vec<Trazo> = v.iter().map(|p| p.chunks_exact(2).map(|c| [c[0], c[1]]).collect()).collect();
            let t = if f.contains("tamanos") { &t[..18] } else { &t[..] };
            let i = integral(t).unwrap();
            let (dentro, c) = cierre(&i.cuerpo).unwrap();
            assert_eq!((dentro.len(), c.dx.len(), c.igual), (i.cuerpo.len() - 5, 3, true), "{f}");
            // Sin «dx» no se inventa.
            assert!(cierre(&dentro).is_none(), "{f}");
        }
    }

    #[test]
    fn igual_al_final() {
        let igual = |x: f32| vec![caja(x, 15.0, 26.0, 1.0), caja(x, 27.0, 26.0, 1.0)];
        let base = [palabra(0.0, 0.0, 2), igual(70.0), palabra(110.0, 0.0, 2)].concat();
        assert_eq!(acaba_en_igual(&base), None);
        assert_eq!(acaba_en_igual(&[base, igual(180.0)].concat()), Some(2));
        assert_eq!(acaba_en_igual(&palabra(0.0, 0.0, 2)), None);
    }

    #[test]
    fn respuesta_tras_un_hueco() {
        let igual = |x: f32| vec![caja(x, 15.0, 26.0, 1.0), caja(x, 27.0, 26.0, 1.0)];
        let mas = |x: f32| vec![caja(x, 20.0, 26.0, 1.0), caja(x + 12.0, 8.0, 1.0, 26.0)];
        let n = |t: &[Vec<Trazo>]| agrupar(&t.concat()).len();
        // Un solo trazo a 80 del «=», y el «=» lejos por los dos lados.
        assert_eq!(n(&[palabra(0.0, 0.0, 3), igual(100.0), palabra(206.0, 0.0, 1)]), 1);
        assert_eq!(n(&[palabra(0.0, 0.0, 3), igual(170.0), palabra(276.0, 0.0, 2)]), 1);
        assert_eq!(n(&[palabra(0.0, 0.0, 3), igual(100.0), palabra(206.0, 0.0, 1), mas(290.0), palabra(376.0, 0.0, 1)]), 1);
        // Otra cuenta al lado, otra columna u otro renglón siguen aparte.
        assert_eq!(n(&[palabra(0.0, 0.0, 3), igual(100.0), palabra(206.0, 0.0, 2), igual(275.0)]), 2);
        assert_eq!(n(&[palabra(0.0, 0.0, 3), igual(100.0), palabra(330.0, 0.0, 2)]), 2);
        assert_eq!(n(&[palabra(0.0, 0.0, 3), igual(100.0), palabra(150.0, 75.0, 2)]), 2);
    }

    #[test]
    fn igual_con_las_rayas_separadas() {
        let mut t = palabra(0.0, 0.0, 3);
        t.extend([caja(120.0, 0.0, 44.0, 1.0), caja(118.0, 30.0, 44.0, 1.0)]);
        assert_eq!(agrupar(&t).len(), 1);
    }

    #[test]
    fn uno_con_rabito() {
        assert!(es_uno(&vec![[0.0, 11.0], [4.0, 4.0], [6.0, 0.0], [7.0, 10.0], [7.0, 22.0]]));
        assert!(es_uno(&vec![[6.0, 0.0], [3.0, 11.0], [0.0, 22.0]]));
        // 7, 2 y n
        assert!(!es_uno(&vec![[0.0, 1.0], [12.0, 0.0], [8.0, 11.0], [5.0, 22.0]]));
        assert!(!es_uno(&vec![[0.0, 6.0], [5.0, 0.0], [10.0, 5.0], [0.0, 22.0], [13.0, 21.0]]));
        assert!(!es_uno(&vec![[0.0, 0.0], [0.0, 22.0], [1.0, 6.0], [8.0, 1.0], [12.0, 22.0]]));
    }

    #[test]
    fn cero_de_una_vuelta() {
        let vuelta = |hasta: f32| -> Trazo { (0..=20).map(|n| n as f32 / 20.0 * hasta).map(|g| [8.0 * g.cos(), 11.0 * g.sin()]).collect() };
        assert!(es_cero(&vuelta(6.2)));
        // Una «c» no se cierra.
        assert!(!es_cero(&vuelta(4.2)));
    }

    #[test]
    fn iguales_descolocados() {
        // Un «=» de verdad: 16 y 20 de ancho, corridos 8.
        assert!(tiene_igual(&[caja(599.0, 10.0, 16.0, 1.0), caja(607.0, -2.0, 20.0, 1.0)]));
    }

    #[test]
    fn punto_que_multiplica() {
        // «4·5», con las medidas de una letra real, y «4.5».
        assert_eq!(puntos(&[caja(0.0, 0.0, 18.0, 49.0), caja(32.0, 32.0, 1.0, 1.0), caja(46.0, 6.0, 20.0, 32.0)]), [true]);
        assert_eq!(puntos(&[caja(0.0, 0.0, 24.0, 40.0), caja(28.0, 38.0, 2.0, 2.0), caja(34.0, 0.0, 24.0, 40.0)]), [false]);
        // El de «3!» no está entre dos signos.
        assert!(puntos(&[caja(0.0, 0.0, 24.0, 40.0), caja(34.0, 0.0, 2.0, 28.0), caja(34.0, 38.0, 2.0, 2.0), caja(50.0, 0.0, 24.0, 40.0)]).is_empty());
    }

    #[test]
    fn exponente_alto_tras_letra_baja() {
        // y², con la y empezando más abajo que las cifras
        let t = vec![caja(0.0, 22.0, 26.0, 56.0), caja(34.0, -16.0, 18.0, 32.0)];
        assert_eq!(agrupar(&t).len(), 1);
        // x², con el 2 casi tan alto como la x
        let t = vec![caja(0.0, 22.0, 27.0, 33.0), caja(0.0, 22.0, 27.0, 33.0), caja(39.0, -16.0, 18.0, 31.0)];
        assert_eq!(agrupar(&t).len(), 1);
        // Un renglón de letra igual de grande, bien separado, sigue aparte.
        assert_eq!(agrupar(&[palabra(0.0, 0.0, 4), palabra(0.0, 58.0, 4)].concat()).len(), 2);
    }

    #[test]
    fn fraccion_es_una_linea() {
        let mut t = palabra(10.0, 0.0, 2);
        t.push(caja(0.0, 52.0, 80.0, 2.0));
        t.extend(palabra(10.0, 65.0, 2));
        t.push(caja(95.0, 46.0, 26.0, 1.0));
        t.push(caja(95.0, 58.0, 26.0, 1.0));
        let g = agrupar(&t);
        assert_eq!(g.len(), 1);
        assert!(g[0].filas.is_none());
    }

    #[test]
    fn llave_con_dos_filas() {
        // f = { 2 filas de 3 signos, con su condición lejos
        let brazo = |x: f32, y: f32| vec![[x + 20.0, y], [x + 6.0, y + 30.0], [x, y + 58.0], [x + 8.0, y + 80.0], [x + 20.0, y + 115.0]];
        let mut t = vec![caja(0.0, 40.0, 24.0, 40.0), caja(36.0, 54.0, 26.0, 1.0), caja(36.0, 66.0, 26.0, 1.0), brazo(75.0, 0.0)];
        for y in [2.0, 70.0] {
            t.extend(palabra(105.0, y, 3));
            t.extend(palabra(290.0, y, 3));
        }
        let g = agrupar(&t);
        assert_eq!(g.len(), 1);
        let l = g[0].llave.clone().unwrap();
        assert_eq!((l.antes.len(), l.filas.iter().map(Vec::len).collect::<Vec<_>>()), (3, vec![6, 6]));
        assert_eq!(huecos(&t, &l.filas[0])[0].0.len(), 3);
        // (2x² - 3x)²: exponentes a dos alturas tras un paréntesis alto.
        let mut q = vec![brazo(0.0, 0.0)];
        q.extend([caja(35.0, 45.0, 26.0, 50.0), caja(70.0, 55.0, 26.0, 40.0), caja(100.0, 18.0, 24.0, 32.0), caja(140.0, 45.0, 26.0, 50.0), caja(175.0, 10.0, 22.0, 105.0), caja(200.0, -18.0, 24.0, 32.0)]);
        assert!(agrupar(&q).iter().all(|g| g.llave.is_none()));
        // Una integral con sus límites tampoco.
        let mut i = vec![vec![[30.0, 0.0], [16.0, 30.0], [10.0, 80.0], [0.0, 112.0]], caja(36.0, -12.0, 12.0, 24.0), caja(22.0, 95.0, 12.0, 24.0)];
        i.extend(palabra(60.0, 34.0, 4));
        assert!(agrupar(&i).iter().all(|g| g.llave.is_none()));
        // Un paréntesis alto o una integral con una fracción no son llaves.
        let f = vec![brazo(0.0, 0.0), caja(30.0, 5.0, 24.0, 40.0), caja(25.0, 56.0, 60.0, 1.0), caja(30.0, 66.0, 24.0, 40.0)];
        assert!(agrupar(&f).iter().all(|g| g.llave.is_none()));
    }

    #[test]
    fn suma_en_vertical() {
        let t = [palabra(20.0, 0.0, 2), palabra(20.0, 60.0, 2), vec![caja(0.0, 112.0, 100.0, 2.0)]].concat();
        let g = agrupar(&t);
        assert_eq!(g.len(), 1);
        assert_eq!(g[0].filas, Some(vec![vec![0, 1], vec![2, 3]]));
    }

    /// Líneas reales del usuario a distintos tamaños en la misma pizarra: cada una queda entera.
    #[test]
    fn tamanos_mezclados() {
        let abre = |f: &str| -> Vec<Trazo> {
            let v: Vec<Vec<f32>> = serde_json::from_slice(&std::fs::read(f).unwrap()).unwrap();
            v.iter().map(|p| p.chunks_exact(2).map(|c| [c[0], c[1]]).collect()).collect()
        };
        let (t, i, r) = (abre("pruebas/real_tamanos.json"), abre("pruebas/real_integral.json"), abre("pruebas/real.json"));
        let lineas = [&t[..18], &t[18..], &i[..], &r[..6], &r[6..16]];
        let (mut mal, mut total) = (vec![], 0);
        for a in 0..lineas.len() {
            for b in (0..lineas.len()).filter(|b| *b != a) {
                for k in [0.4f32, 0.6, 0.8, 1.0, 1.3, 1.7, 2.2] {
                    let mut o: Vec<Trazo> = vec![];
                    let mut y = 0.0;
                    for (l, k) in [(lineas[a], 1.0), (lineas[b], k)] {
                        let cajas: Vec<Caja> = l.iter().map(Caja::de).collect();
                        let c = juntar(&cajas, &(0..l.len()).collect::<Vec<_>>());
                        // Las líneas parten de la misma altura de letra antes de escalar.
                        let k = k * 40.0 / altura_tipica(&cajas);
                        o.extend(l.iter().map(|t| t.iter().map(|p| [(p[0] - c.x0) * k, (p[1] - c.y0) * k + y]).collect::<Trazo>()));
                        y += c.al() * k + 45.0;
                    }
                    total += 1;
                    let g: Vec<usize> = agrupar(&o).iter().map(|g| g.trazos.len()).collect();
                    if g != [lineas[a].len(), lineas[b].len()] {
                        mal.push((a, b, k, g));
                    }
                }
            }
        }
        assert!(mal.is_empty(), "{} de {total} mal: {mal:?}", mal.len());
    }

    /// Las mismas integrales que mide `banco_integrales`: aquí solo que cada una quede entera.
    #[test]
    fn integrales_enteras() {
        let casos: serde_json::Value = serde_json::from_slice(&std::fs::read("pruebas/integrales.json").unwrap()).unwrap();
        for (n, c) in casos.as_array().unwrap().iter().enumerate() {
            let v: Vec<Vec<f32>> = serde_json::from_value(c["p"].clone()).unwrap();
            let t: Vec<Trazo> = v.iter().map(|p| p.chunks_exact(2).map(|c| [c[0], c[1]]).collect()).collect();
            let g = agrupar(&t);
            assert!(g.len() == 1 && g[0].filas.is_none() && g[0].llave.is_none(), "{n} {}: {g:?}", c["t"]);
            assert!(integral(&t).and_then(|i| cierre(&i.cuerpo)).is_some(), "{n} {}", c["t"]);
        }
    }
}
