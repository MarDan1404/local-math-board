//! Muestras de curvas, superficies, zonas y áreas para dibujarlas.
use crate::mate::{Ajustes, Hoja};
use serde_json::{json, Value};
use std::collections::HashMap;

type P = [f64; 2];

/// Lo que pide la página, según la clase de ecuación.
pub fn muestrear(v: &Value, aj: &Ajustes) -> Result<Value, String> {
    if v["clase"] == "prob" {
        return crate::estadistica::muestrear(v, aj);
    }
    let mut h = Hoja::nueva(v, aj)?;
    let num = |k: &str| v[k].as_f64().filter(|n| n.is_finite()).ok_or_else(|| format!("Falta {k}"));
    let ejes: Vec<&str> = v["ejes"].as_array().into_iter().flatten().filter_map(Value::as_str).collect();
    let (x0, x1) = (num("x0")?, num("x1")?);
    let n = v["n"].as_u64().unwrap_or(400).clamp(2, 4000) as usize;
    let alto = v["alto"].as_f64().unwrap_or(f64::INFINITY);
    let paso = |a: f64, b: f64, i: usize, n: usize| a + (b - a) * i as f64 / (n - 1) as f64;
    match (v["clase"].as_str().unwrap_or("fun"), ejes.as_slice()) {
        ("reg", _) => Ok(zona(&mut h, [x0, x1], [num("y0")?, num("y1")?])),
        ("int", [x]) => {
            let (a, b, total) = h.integral()?;
            // Un área infinita se pinta hasta el borde de lo que se ve.
            let borde = |v: f64| if v == f64::INFINITY { x1.max(a.min(b)) } else if v == f64::NEG_INFINITY { x0.min(a.max(b)) } else { v };
            let (a, b) = (borde(a), borde(b));
            let area: Vec<Option<P>> = (0..300).map(|i| paso(a, b, i, 300)).map(|t| h.en(&[(x, t)]).map(|y| [t, y])).collect();
            let mut r = curva(&mut h, x, x0, x1, n, alto);
            r["area"] = json!(area);
            r["valor"] = if total.is_finite() { json!(total) } else { json!(if total > 0.0 { "∞" } else { "-∞" }) };
            Ok(r)
        }
        (_, [x]) => Ok(curva(&mut h, x, x0, x1, n, alto)),
        (_, [x, y]) => {
            let n = n.min(80);
            let (y0, y1) = (num("y0")?, num("y1")?);
            let z: Vec<Vec<_>> = (0..n).map(|j| (0..n).map(|i| h.en(&[(x, paso(x0, x1, i, n)), (y, paso(y0, y1, j, n))])).collect()).collect();
            Ok(json!({"z": z}))
        }
        _ => Err("La ecuación necesita una o dos incógnitas".into()),
    }
}

/// Tramos continuos de una función y los puntos llenos o huecos donde cambia de trozo.
fn curva(h: &mut Hoja, eje: &str, x0: f64, x1: f64, n: usize, alto: f64) -> Value {
    let mut f = |x: f64| h.en(&[(eje, x)]);
    let xs: Vec<f64> = (0..n).map(|i| x0 + (x1 - x0) * i as f64 / (n - 1) as f64).collect();
    let ys: Vec<Option<f64>> = xs.iter().map(|&x| f(x)).collect();
    let mut tramos: Vec<Vec<P>> = vec![vec![]];
    for i in 0..n {
        let Some(y) = ys[i] else { continue };
        match (i > 0).then(|| ys[i - 1]) {
            Some(None) => tramos.push(vec![orilla(&mut f, xs[i], y, xs[i - 1])]),
            Some(Some(p)) if (y - p).abs() > alto * 0.02 => {
                if let Some((a, b)) = salto(&mut f, [xs[i - 1], p], [xs[i], y]) {
                    if let Some(t) = tramos.last_mut() {
                        t.push(a);
                    }
                    tramos.push(vec![b]);
                }
            }
            _ => {}
        }
        let fin = (ys.get(i + 1) == Some(&None)).then(|| orilla(&mut f, xs[i], y, xs[i + 1]));
        if let Some(t) = tramos.last_mut() {
            t.push([xs[i], y]);
            t.extend(fin);
        }
    }
    tramos.retain(|t| !t.is_empty());
    let mut puntos: Vec<(f64, f64, bool)> = vec![];
    for q in h.quiebres(eje) {
        if q < x0 || q > x1 {
            continue;
        }
        let d = (x1 - x0) * 1e-9;
        let mut f = |x: f64| h.en(&[(eje, x)]);
        let (izq, der, aqui) = (f(q - d), f(q + d), f(q));
        let igual = |a: f64, b: f64| (a - b).abs() <= 1e-6 * (1.0 + a.abs()) + (x1 - x0) * 1e-6;
        let seguida = matches!((izq, der, aqui), (Some(a), Some(b), Some(c)) if igual(a, c) && igual(b, c));
        if seguida {
            continue;
        }
        puntos.extend(aqui.map(|y| (q, y, true)));
        for lado in [izq, der].into_iter().flatten() {
            if !puntos.iter().any(|p| p.0 == q && igual(p.1, lado)) {
                puntos.push((q, lado, false));
            }
        }
    }
    json!({"y": ys, "tramos": tramos, "puntos": puntos})
}

/// Último punto con valor yendo de `x` (que lo tiene) hacia `fuera` (que no).
fn orilla(f: &mut dyn FnMut(f64) -> Option<f64>, mut x: f64, mut y: f64, mut fuera: f64) -> P {
    for _ in 0..45 {
        let m = (x + fuera) / 2.0;
        match f(m) {
            Some(v) => (x, y) = (m, v),
            None => fuera = m,
        }
    }
    [x, y]
}

/// Si entre dos puntos hay un corte, sus dos orillas. Una cuesta empinada se allana al acercarse; un corte no.
fn salto(f: &mut dyn FnMut(f64) -> Option<f64>, mut a: P, mut b: P) -> Option<(P, P)> {
    let inicial = (a[1] - b[1]).abs();
    for _ in 0..45 {
        let x = (a[0] + b[0]) / 2.0;
        let Some(y) = f(x) else { return Some((a, b)) };
        if (y - a[1]).abs() > (y - b[1]).abs() { b = [x, y] } else { a = [x, y] }
        if (a[1] - b[1]).abs() < 0.25 * inicial {
            return None;
        }
    }
    Some((a, b))
}

/// Cuadrícula para las zonas del plano.
const NX: usize = 110;
const NY: usize = 90;

fn zona(h: &mut Hoja, x: [f64; 2], y: [f64; 2]) -> Value {
    let conds = h.condiciones();
    let px = |i: usize| x[0] + (x[1] - x[0]) * i as f64 / NX as f64;
    let py = |j: usize| y[0] + (y[1] - y[0]) * j as f64 / NY as f64;
    // Positivo es dentro.
    let g: Vec<Vec<Option<f64>>> = (0..conds.len())
        .map(|k| (0..=NY).flat_map(|j| (0..=NX).map(move |i| (i, j))).map(|(i, j)| h.lado(k, px(i), py(j))).collect())
        .collect();
    let en = |k: usize, i: usize, j: usize| g[k][j * (NX + 1) + i];
    let llenas: Vec<usize> = (0..conds.len()).filter(|&k| conds[k] != '=').collect();

    let mut relleno: Vec<Vec<P>> = vec![];
    if llenas.len() == conds.len() {
        for j in 0..NY {
            let mut desde = None;
            for i in 0..=NX {
                let esquinas = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)];
                let vs: Option<Vec<Vec<f64>>> = (i < NX).then(|| esquinas.iter().map(|&(a, b)| llenas.iter().map(|&k| en(k, a, b)).collect()).collect()).flatten();
                let entera = vs.as_ref().is_some_and(|v| v.iter().flatten().all(|g| *g >= 0.0));
                if entera {
                    desde.get_or_insert(i);
                    continue;
                }
                // Las celdas enteras seguidas van en un solo rectángulo.
                if let Some(d) = desde.take() {
                    relleno.push(vec![[px(d), py(j)], [px(i), py(j)], [px(i), py(j + 1)], [px(d), py(j + 1)]]);
                }
                let Some(vs) = vs else { continue };
                let mut pol: Vec<(P, Vec<f64>)> = esquinas.iter().map(|&(a, b)| [px(a), py(b)]).zip(vs).collect();
                for k in 0..llenas.len() {
                    pol = recortar(&pol, k);
                }
                if pol.len() > 2 {
                    relleno.push(pol.into_iter().map(|p| p.0).collect());
                }
            }
        }
    }

    let mut bordes = vec![];
    for (k, op) in conds.iter().enumerate() {
        // Cada arista de la cuadrícula, con el punto exacto donde la curva la cruza.
        let mut cruces: HashMap<(usize, usize, bool), Option<P>> = HashMap::new();
        let mut vecinos: HashMap<(usize, usize, bool), Vec<(usize, usize, bool)>> = HashMap::new();
        let mut orden = vec![];
        for j in 0..NY {
            for i in 0..NX {
                let mut v = vec![];
                for (a, b, e) in [((i, j), (i + 1, j), (i, j, false)), ((i + 1, j), (i + 1, j + 1), (i + 1, j, true)), ((i, j + 1), (i + 1, j + 1), (i, j + 1, false)), ((i, j), (i, j + 1), (i, j, true))] {
                    let (Some(ga), Some(gb)) = (en(k, a.0, a.1), en(k, b.0, b.1)) else { continue };
                    if (ga >= 0.0) == (gb >= 0.0) {
                        continue;
                    }
                    let p = cruces.entry(e).or_insert_with(|| cruce(h, k, [px(a.0), py(a.1)], [px(b.0), py(b.1)], ga, gb));
                    if p.is_some() {
                        v.push(e);
                    }
                }
                for par in v.chunks_exact(2) {
                    for (a, b) in [(par[0], par[1]), (par[1], par[0])] {
                        vecinos.entry(a).or_insert_with(|| { orden.push(a); vec![] }).push(b);
                    }
                }
            }
        }
        // Primero los extremos, para no partir una curva abierta por la mitad.
        orden.sort_by_key(|e| vecinos[e].len());
        let mut visto = std::collections::HashSet::new();
        for e in orden {
            if visto.contains(&e) {
                continue;
            }
            let mut linea: Vec<Vec<P>> = vec![vec![]];
            let (mut act, primero) = (e, e);
            loop {
                visto.insert(act);
                if let Some(p) = cruces[&act] {
                    // De cada frontera solo se ve lo que cumple las demás condiciones.
                    let vale = (0..conds.len()).all(|q| q == k || conds[q] == '=' || h.lado(q, p[0], p[1]).is_some_and(|g| g >= -1e-9));
                    if vale {
                        linea.last_mut().expect("nunca vacía").push(p);
                    } else {
                        linea.push(vec![]);
                    }
                }
                match vecinos[&act].iter().find(|v| !visto.contains(*v)) {
                    Some(&s) => act = s,
                    None => {
                        if act != primero && vecinos[&act].contains(&primero) && linea.len() == 1 {
                            let p = linea[0][0];
                            linea[0].push(p);
                        }
                        break;
                    }
                }
            }
            bordes.extend(linea.into_iter().filter(|l| l.len() > 1).map(|l| json!({"p": l, "abierta": matches!(op, '<' | '>')})));
        }
    }
    json!({"relleno": relleno, "bordes": bordes})
}

/// Parte de un polígono donde la condición `k` es positiva.
fn recortar(pol: &[(P, Vec<f64>)], k: usize) -> Vec<(P, Vec<f64>)> {
    let mut o = vec![];
    for (i, a) in pol.iter().enumerate() {
        let b = &pol[(i + 1) % pol.len()];
        let (ga, gb) = (a.1[k], b.1[k]);
        if ga >= 0.0 {
            o.push(a.clone());
        }
        if (ga >= 0.0) != (gb >= 0.0) {
            let t = ga / (ga - gb);
            let m = |p: f64, q: f64| p + (q - p) * t;
            o.push(([m(a.0[0], b.0[0]), m(a.0[1], b.0[1])], a.1.iter().zip(&b.1).map(|(p, q)| m(*p, *q)).collect()));
        }
    }
    o
}

/// Punto donde la función cambia de signo; `None` si allí no se anula, como en una asíntota.
fn cruce(h: &mut Hoja, k: usize, mut a: P, mut b: P, ga: f64, gb: f64) -> Option<P> {
    let tope = (ga - gb).abs();
    let mut fin = tope;
    for _ in 0..22 {
        let m = [(a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0];
        let g = h.lado(k, m[0], m[1])?;
        if (g >= 0.0) == (ga >= 0.0) { a = m } else { b = m }
        fin = g.abs();
    }
    (fin < 0.01 * tope).then_some(a)
}

#[cfg(test)]
mod pruebas {
    use super::*;
    use crate::mate::{linea, Entorno};

    fn pide(ls: &[&str], mas: Value) -> Value {
        let aj = Ajustes { grados: false, monedas: HashMap::new() };
        let mut env = Entorno::default();
        let mut g = Value::Null;
        for l in ls {
            g = linea(l, false, &mut env, &aj);
        }
        for (k, v) in mas.as_object().unwrap() {
            g[k] = v.clone();
        }
        muestrear(&g, &aj).unwrap_or_else(|e| panic!("{e}: {g}"))
    }
    fn vista() -> Value {
        json!({"x0": -10, "x1": 10, "y0": -8, "y1": 8, "alto": 16, "n": 600})
    }
    fn tramos(l: &str) -> usize {
        pide(&[l], vista())["tramos"].as_array().unwrap().len()
    }

    #[test]
    fn corta_solo_donde_hay_corte() {
        for (l, n) in [("y=x^2", 1), ("y=1/x", 2), ("y=x^9", 1), ("y=e^(3x)", 1), ("y=tan(x)", 7), ("y=sqrt(x)", 1), ("y=cbrt(x)", 1), ("y=floor(x/5)", 5)] {
            assert_eq!(tramos(l), n, "{l}");
        }
        // La raíz empieza justo en 0, no en la primera muestra.
        let r = pide(&["y=sqrt(x)"], vista());
        assert!(r["tramos"][0][0][0].as_f64().unwrap().abs() < 1e-9);
    }

    #[test]
    fn puntos_llenos_y_huecos() {
        let r = pide(&["f(x)={2x-1, x≥2; 4x+5, x<2}"], vista());
        assert_eq!(r["tramos"].as_array().unwrap().len(), 2);
        assert_eq!(r["puntos"].as_array().unwrap().len(), 2);
        assert_eq!(r["puntos"][0], json!([2.0, 3.0, true]));
        assert_eq!(r["puntos"][1][2], false);
        assert_eq!(pide(&["y={x, x<1; 1, x>=1}"], vista())["puntos"], json!([]));
    }

    fn area(r: &Value) -> f64 {
        let n = |v: &Value| v.as_f64().unwrap();
        r["relleno"].as_array().unwrap().iter().map(|p| {
            let p = p.as_array().unwrap();
            (0..p.len()).map(|i| (&p[i], &p[(i + 1) % p.len()])).map(|(a, b)| n(&a[0]) * n(&b[1]) - n(&b[0]) * n(&a[1])).sum::<f64>() / 2.0
        }).sum()
    }

    #[test]
    fn zonas() {
        let r = pide(&["x^2+y^2<=9"], vista());
        assert!((area(&r) - 9.0 * std::f64::consts::PI).abs() < 0.1, "{}", area(&r));
        let b = r["bordes"].as_array().unwrap();
        assert_eq!((b.len(), &b[0]["abierta"]), (1, &json!(false)));
        assert_eq!(b[0]["p"][0], b[0]["p"].as_array().unwrap().last().unwrap().clone());
        assert!((area(&pide(&["1<x<3"], vista())) - 32.0).abs() < 1e-6);
        assert!((area(&pide(&["y>x, y<4, x>0"], vista())) - 8.0).abs() < 0.05);
        // Sin raya falsa en la asíntota.
        let r = pide(&["y<1/x"], vista());
        assert!(r["bordes"].as_array().unwrap().iter().all(|b| b["p"].as_array().unwrap().iter().all(|p| p[0].as_f64().unwrap().abs() > 0.12)));
        let c = pide(&["x^2+y^2=4"], vista());
        assert_eq!((c["relleno"].as_array().unwrap().len(), c["bordes"].as_array().unwrap().len()), (0, 1));
    }

    #[test]
    fn integral_con_area() {
        let mut v = vista();
        v["vars"] = json!({"a": 2});
        let r = pide(&["∫_0^a x^2 dx"], v);
        assert!((r["valor"].as_f64().unwrap() - 8.0 / 3.0).abs() < 1e-9);
        assert_eq!((&r["area"][0], &r["area"][299]), (&json!([0.0, 0.0]), &json!([2.0, 4.0])));
    }

    #[test]
    fn superficie_y_compuesta() {
        let r = pide(&["f(x)=x^2", "z=f(x)+f(y)"], json!({"x0": -1, "x1": 1, "y0": -1, "y1": 1, "n": 3}));
        assert_eq!(r["z"], json!([[2.0, 1.0, 2.0], [1.0, 0.0, 1.0], [2.0, 1.0, 2.0]]));
    }
}
