//! Distribuciones normal y binomial: probabilidades y lo que hace falta para dibujarlas.
use crate::mate::{cuanto, integrar, Ajustes};
use serde_json::{json, Value};

/// P(a ≤ Z ≤ b) en la normal de media 0 y desviación 1.
fn tipica(a: f64, b: f64) -> Result<f64, String> {
    let (a, b) = (a.clamp(-38.0, 38.0), b.clamp(-38.0, 38.0));
    let mut f = |z: f64| Ok((-z * z / 2.0).exp() / std::f64::consts::TAU.sqrt());
    // De unidad en unidad, para que una cola muy pequeña no se pierda junto al centro.
    let (mut x, mut s) = (a, 0.0);
    while x < b {
        let y = (x.floor() + 1.0).min(b);
        s += integrar(&mut f, x, y)?;
        x = y;
    }
    Ok(s)
}

/// El z que deja a su izquierda la probabilidad `q`.
fn inversa(q: f64) -> Result<f64, String> {
    let (mut a, mut b) = (-38.0, 38.0);
    for _ in 0..70 {
        let m = (a + b) / 2.0;
        // Pasada la mitad se mira la otra cola, que conserva todas sus cifras.
        let corta = if m > 0.0 { tipica(m, f64::INFINITY)? > 1.0 - q } else { tipica(f64::NEG_INFINITY, m)? < q };
        if corta { a = m } else { b = m }
    }
    Ok((a + b) / 2.0)
}

/// P(X = k) para k de 0 a n.
fn binomial(n: usize, p: f64) -> Vec<f64> {
    if p == 0.0 || p == 1.0 {
        return (0..=n).map(|k| if k == if p == 0.0 { 0 } else { n } { 1.0 } else { 0.0 }).collect();
    }
    // Con logaritmos: con n grande, (1-p)^n es 0 para el ordenador.
    let mut l = n as f64 * (-p).ln_1p();
    (0..=n).map(|k| {
        let v = l.exp();
        l += ((n - k) as f64 / (k + 1) as f64).ln() + p.ln() - (-p).ln_1p();
        v
    }).collect()
}

/// `expr` es «normal» o «binomial»; en `vars` van los datos tal como se escribieron y `que`, lo que se pide.
pub fn muestrear(v: &Value, aj: &Ajustes) -> Result<Value, String> {
    let dato = |k: &str, n: &str| match v["vars"][k].as_str().map(str::trim) {
        None | Some("") => Err(format!("Falta {n}")),
        Some(t) => cuanto(t, aj).map_err(|_| format!("No entiendo {n}")),
    };
    let que = v["vars"]["que"].as_str().unwrap_or("");
    let normal = v["expr"] == "normal";
    let limites = || -> Result<(f64, f64), String> {
        let (menos, mas) = (f64::NEG_INFINITY, f64::INFINITY);
        // En la binomial «<» y «>» dejan fuera el propio valor; en la normal da igual.
        let (sube, baja) = if normal { (0.0, 0.0) } else { (1.0, 1.0) };
        Ok(match que {
            "≤" => (menos, dato("b", "b")?),
            "<" => (menos, dato("b", "b")?.ceil() - baja),
            "≥" => (dato("a", "a")?, mas),
            ">" => (dato("a", "a")?.floor() + sube, mas),
            "=" => { let k = dato("a", "k")?; (k, k) }
            "entre" => (dato("a", "a")?, dato("b", "b")?),
            _ => return Err("Elige qué calcular".into()),
        })
    };
    let en_orden = |(a, b): (f64, f64)| if a > b && que == "entre" { Err("a tiene que ser menor o igual que b".to_string()) } else { Ok((a, b)) };
    let num = |k: &str| v[k].as_f64().filter(|n| n.is_finite()).ok_or_else(|| format!("Falta {k}"));
    let (x0, x1) = (num("x0")?, num("x1")?);

    if normal {
        let (m, s) = (dato("m", "la media")?, dato("s", "la desviación")?);
        if s <= 0.0 {
            return Err("La desviación tiene que ser mayor que 0".into());
        }
        let (a, b, valor) = if matches!(que, "inversa" | "z") {
            let q = dato("q", "la probabilidad")?;
            if q <= 0.0 || q >= 1.0 {
                return Err("La probabilidad tiene que estar entre 0 y 1".into());
            }
            let x = m + s * inversa(q)?;
            (f64::NEG_INFINITY, x, x)
        } else {
            let (a, b) = en_orden(limites()?)?;
            (a, b, tipica((a - m) / s, (b - m) / s)?)
        };
        let f = |x: f64| (-((x - m) / s).powi(2) / 2.0).exp() / (s * std::f64::consts::TAU.sqrt());
        let linea = |a: f64, b: f64, n: usize| (0..n).map(|i| a + (b - a) * i as f64 / (n - 1) as f64).map(|x| [x, f(x)]).collect::<Vec<_>>();
        let (d, h) = (a.max(x0), b.min(x1));
        let curva = linea(x0, x1, 600);
        let (c, alto) = (4.0 * s, f(m));
        // Un límite lejano también tiene que verse, sin aplastar la campana.
        let cabe = |v: f64| if v.is_finite() { v.clamp(m - 6.5 * s, m + 6.5 * s) } else { m };
        return Ok(json!({"valor": valor, "y": curva.iter().map(|p| p[1]).collect::<Vec<_>>(), "tramos": [curva],
            "area": if d < h { linea(d, h, 300) } else { vec![] }, "media": m, "varianza": s * s, "z": [(a - m) / s, (b - m) / s],
            "vista": {"x0": (m - c).min(cabe(a) - 0.5 * s), "x1": (m + c).max(cabe(b) + 0.5 * s), "y0": -0.32 * alto, "y1": 1.15 * alto}}));
    }

    let (n, p) = (dato("n", "n")?, dato("p", "p")?);
    if n < 1.0 || n > 10000.0 || n.fract() != 0.0 {
        return Err("n tiene que ser un número entero de 1 a 10000".into());
    }
    if !(0.0..=1.0).contains(&p) {
        return Err("p tiene que estar entre 0 y 1".into());
    }
    let (a, b) = en_orden(limites()?)?;
    let ps = binomial(n as usize, p);
    let dentro = |k: usize| (a..=b).contains(&(k as f64));
    let valor: f64 = ps.iter().enumerate().filter(|(k, _)| dentro(*k)).map(|(_, p)| p).sum();
    let alto = ps.iter().copied().fold(0.0, f64::max);
    let barra = |k: usize| { let (x, y) = (k as f64, ps[k]); json!([[x - 0.4, 0.0], [x - 0.4, y], [x + 0.4, y], [x + 0.4, 0.0], [x - 0.4, 0.0]]) };
    // Las barras invisibles de una n grande solo pesan.
    let ver: Vec<usize> = (0..ps.len()).filter(|&k| k as f64 > x0 - 1.0 && (k as f64) < x1 + 1.0 && ps[k] > alto * 1e-4).collect();
    let (m, c) = (n * p, 4.0 * (n * p * (1.0 - p)).sqrt() + 1.0);
    Ok(json!({"valor": valor.min(1.0), "relleno": ver.iter().filter(|k| dentro(**k)).map(|&k| barra(k)).collect::<Vec<_>>(),
        "bordes": ver.iter().map(|&k| json!({"p": barra(k), "abierta": false})).collect::<Vec<_>>(), "media": m, "varianza": m * (1.0 - p),
        "vista": {"x0": (m - c).max(-1.0), "x1": (m + c).min(n + 1.0), "y0": -0.32 * alto, "y1": 1.15 * alto}}))
}

#[cfg(test)]
mod pruebas {
    use super::*;

    fn pide(expr: &str, vars: Value) -> Result<Value, String> {
        let aj = Ajustes { grados: false, monedas: Default::default() };
        muestrear(&json!({"clase": "prob", "expr": expr, "vars": vars, "x0": -10, "x1": 200}), &aj)
    }
    fn valor(expr: &str, vars: Value) -> f64 {
        pide(expr, vars.clone()).unwrap_or_else(|e| panic!("{e}: {vars}"))["valor"].as_f64().unwrap()
    }
    fn cerca(a: f64, b: f64) {
        assert!((a - b).abs() <= 1e-9 * b.abs().max(1e-3), "{a} no es {b}");
    }

    #[test]
    fn normal() {
        let z = |a: &str, b: &str, que: &str| valor("normal", json!({"m": "0", "s": "1", "a": a, "b": b, "que": que}));
        cerca(z("", "1.96", "≤"), 0.9750021048517795);
        cerca(z("-1", "1", "entre"), 0.6826894921370859);
        cerca(z("8", "", "≥"), 6.220960574271786e-16);
        cerca(z("3", "", "="), 0.0);
        cerca(valor("normal", json!({"m": "100", "s": "15", "b": "120", "que": "<"})), 0.9087887802741321);
        cerca(valor("normal", json!({"m": "0", "s": "1", "q": "0.975", "que": "inversa"})), 1.959963984540054);
        cerca(valor("normal", json!({"m": "0", "s": "1", "q": "0.000000001", "que": "inversa"})), -5.9978070150076865);
    }

    #[test]
    fn valor_z() {
        cerca(valor("normal", json!({"m": "0", "s": "1", "q": "0.95", "que": "z"})), 1.6448536269514722);
        let r = pide("normal", json!({"m": "100", "s": "15", "b": "120", "que": "≤"})).unwrap();
        assert_eq!((&r["z"][0], r["z"][1].as_f64()), (&Value::Null, Some(20.0 / 15.0)));
    }

    #[test]
    fn binomiales() {
        let b = |n: &str, p: &str, a: &str, b: &str, que: &str| valor("binomial", json!({"n": n, "p": p, "a": a, "b": b, "que": que}));
        cerca(b("10", "0.3", "3", "", "="), 0.266827932);
        cerca(b("10", "0,3", "", "3", "≤"), 0.6496107184);
        cerca(b("10", "0.3", "", "3", "<"), 0.3827827864);
        cerca(b("10", "0.3", "3", "", "≥"), 0.6172172136);
        cerca(b("10", "0.3", "3", "", ">"), 0.3503892816);
        cerca(b("5", "1/6", "1", "", "≥"), 1.0 - (5.0f64 / 6.0).powi(5));
        cerca(b("10000", "0.5", "0", "10000", "entre"), 1.0);
        cerca(b("4", "1", "4", "", "="), 1.0);
        cerca(b("4", "0.5", "2.5", "", "="), 0.0);
    }

    #[test]
    fn sombrea_lo_pedido() {
        let r = pide("binomial", json!({"n": "10", "p": "0.3", "a": "2", "b": "4", "que": "entre"})).unwrap();
        assert_eq!((r["relleno"].as_array().unwrap().len(), r["bordes"].as_array().unwrap().len()), (3, 10));
        let r = pide("normal", json!({"m": "100", "s": "15", "a": "85", "b": "115", "que": "entre"})).unwrap();
        assert_eq!((&r["area"][0][0], &r["area"][299][0]), (&json!(85.0), &json!(115.0)));
    }

    #[test]
    fn datos_imposibles() {
        for (e, v) in [
            ("normal", json!({"m": "0", "s": "0", "b": "1", "que": "≤"})), ("normal", json!({"m": "0", "s": "1", "b": "", "que": "≤"})),
            ("normal", json!({"m": "0", "s": "1", "a": "2", "b": "1", "que": "entre"})), ("normal", json!({"m": "0", "s": "1", "q": "1", "que": "inversa"})),
            ("normal", json!({"m": "hola", "s": "1", "b": "1", "que": "≤"})), ("binomial", json!({"n": "2.5", "p": "0.5", "a": "1", "que": "="})),
            ("binomial", json!({"n": "10", "p": "30", "a": "1", "que": "="})),
        ] {
            assert!(pide(e, v.clone()).is_err(), "{v}");
        }
    }
}
