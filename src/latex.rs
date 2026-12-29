//! Lo escrito en las pizarras, pasado a LaTeX.
use serde_json::Value;

// ---------------------------------------------------------------- De texto corriente a LaTeX

const FUNCIONES: [&str; 17] = [
    "arcsin", "arccos", "arctan", "sinh", "cosh", "tanh", "sin", "cos", "tan", "sec", "csc", "cot", "ln", "log", "exp", "max", "min",
];

/// Dónde se cierra el paréntesis o la llave que se abre en `i`.
fn cierre(c: &[char], i: usize) -> Option<usize> {
    let mut n = 0;
    for (k, x) in c.iter().enumerate().skip(i) {
        match x {
            '(' | '{' => n += 1,
            ')' | '}' => n -= 1,
            _ => {}
        }
        if n == 0 {
            return Some(k);
        }
    }
    None
}

/// Parte por `sep` sin entrar en paréntesis.
fn partir(c: &[char], sep: char) -> Vec<&[char]> {
    let (mut n, mut ini, mut v) = (0, 0, vec![]);
    for (k, x) in c.iter().enumerate() {
        match x {
            '(' | '{' => n += 1,
            ')' | '}' => n -= 1,
            _ if *x == sep && n == 0 => {
                v.push(&c[ini..k]);
                ini = k + 1;
            }
            _ => {}
        }
    }
    v.push(&c[ini..]);
    v
}

/// «(a)/(b)» que empieza en `i`: dónde acaban a y b.
fn fraccion(c: &[char], i: usize) -> Option<(usize, usize)> {
    let a = cierre(c, i).filter(|_| c[i] == '(')?;
    (c.get(a + 1) == Some(&'/') && c.get(a + 2) == Some(&'(')).then(|| cierre(c, a + 2)).flatten().map(|b| (a, b))
}

/// Una expresión como las que lee la pizarra, «∫_0^(2pi)|cos(3x)|dx», en LaTeX.
pub fn formula(s: &str) -> String {
    tex(&s.chars().collect::<Vec<_>>()).trim().to_string()
}

fn tex(c: &[char]) -> String {
    let mut o = String::new();
    let mut i = 0;
    let barras = partir(c, '|').len() == 3;
    let mut abierta = false;
    let empieza = |i: usize, s: &str| s.chars().enumerate().all(|(k, x)| c.get(i + k) == Some(&x));
    while i < c.len() {
        let x = c[i];
        let antes = i.checked_sub(1).map(|k| c[k]);
        i += 1;
        match x {
            '(' => {
                let ini = i - 1;
                if let Some((a, b)) = fraccion(c, ini) {
                    o += &format!("\\frac{{{}}}{{{}}}", tex(&c[ini + 1..a]), tex(&c[a + 3..b]));
                    i = b + 1;
                } else if let Some(f) = cierre(c, ini) {
                    let d = &c[ini + 1..f];
                    // «(5;2)» es un vector, salvo que sean los datos de una función.
                    let filas = partir(d, ';');
                    if filas.len() > 1 && filas.iter().all(|f| !f.is_empty()) && !antes.is_some_and(char::is_alphabetic) {
                        o += &format!("\\begin{{pmatrix}}{}\\end{{pmatrix}}", filas.iter().map(|f| tex(f).trim().to_string()).collect::<Vec<_>>().join(" \\\\ "));
                        i = f + 1;
                        continue;
                    }
                    let sola = !d.is_empty() && fraccion(d, 0).is_some_and(|(_, b)| b + 1 == d.len());
                    // En sin((a)/(b)) los paréntesis son de la función.
                    if sola && !antes.is_some_and(char::is_alphabetic) {
                        o += &tex(d);
                    } else {
                        let d = tex(d);
                        let alta = d.contains("\\frac") || d.contains("\\begin");
                        o += &if alta { format!("\\left({d}\\right)") } else { format!("({d})") };
                    }
                    i = f + 1;
                } else {
                    o.push('(');
                }
            }
            '^' | '_' => {
                let ini = i;
                let dentro = if let Some(f) = (c.get(i) == Some(&'(')).then(|| cierre(c, i)).flatten() {
                    i = f + 1;
                    tex(&c[ini + 1..f])
                } else {
                    if c.get(i) == Some(&'-') {
                        i += 1;
                    }
                    if empieza(i, "pi") {
                        i += 2;
                    } else {
                        if c.get(i).is_some_and(|x| !x.is_ascii_digit()) {
                            i += 1;
                        }
                        while c.get(i).is_some_and(char::is_ascii_digit) {
                            i += 1;
                        }
                    }
                    tex(&c[ini..i])
                };
                o += &format!("{x}{{{}}}", dentro.trim());
            }
            '{' => match cierre(c, i - 1) {
                Some(f) => {
                    let filas: Vec<String> = partir(&c[i..f], ';').into_iter().map(|r| {
                        let v = partir(r, ',');
                        let (cond, e) = v.split_last().map_or((&r[..0], r), |(u, _)| if v.len() > 1 { (*u, &r[..r.len() - u.len() - 1]) } else { (&r[..0], r) });
                        format!("{} & {}", tex(e), tex(cond))
                    }).collect();
                    o += &format!("\\begin{{cases}}{}\\end{{cases}}", filas.join(" \\\\ "));
                    i = f + 1;
                }
                None => o += "\\{",
            },
            '√' if c.get(i) == Some(&'(') => {
                if let Some(f) = cierre(c, i) {
                    o += &format!("\\sqrt{{{}}}", tex(&c[i + 1..f]));
                    i = f + 1;
                } else {
                    o += "\\surd ";
                }
            }
            _ if x.is_alphabetic() => {
                i -= 1;
                let combina = (empieza(i, "C(") && !antes.is_some_and(char::is_alphabetic)).then(|| cierre(c, i + 1)).flatten().and_then(|f| {
                    let d = &c[i + 2..f];
                    let v = [partir(d, ','), partir(d, ';')].into_iter().find(|v| v.len() == 2)?;
                    Some((format!("\\binom{{{}}}{{{}}}", tex(v[0]).trim(), tex(v[1]).trim()), f))
                });
                if let Some((t, f)) = combina {
                    o += &t;
                    i = f + 1;
                    continue;
                }
                let raiz = ["sqrt(", "root("].into_iter().find(|r| empieza(i, r)).and_then(|r| Some((r, cierre(c, i + 4)?)));
                let largo = c[i..].iter().take_while(|x| x.is_alphabetic()).count();
                let palabra: String = c[i..i + largo].iter().collect();
                if let Some((r, f)) = raiz {
                    let v = partir(&c[i + 5..f], ';');
                    o += &if r == "root(" && v.len() == 2 { format!("\\sqrt[{}]{{{}}}", tex(v[0]), tex(v[1])) } else { format!("\\sqrt{{{}}}", tex(&c[i + 5..f])) };
                    i = f + 1;
                } else if let Some(f) = FUNCIONES.into_iter().find(|f| empieza(i, f)) {
                    o += &format!("\\{f} ");
                    i += f.len();
                } else if empieza(i, "pi") {
                    o += "\\pi ";
                    i += 2;
                } else if x == 'd' && largo == 2 && o.contains("\\int") {
                    o += "\\,d";
                    i += 1;
                } else if largo > 2 && !antes.is_some_and(char::is_alphabetic) && !o.contains("\\int") && !FUNCIONES.iter().any(|f| palabra.contains(f)) {
                    i += largo;
                    o += &format!("\\text{{{palabra}{}}}", if c.get(i) == Some(&' ') { " " } else { "" });
                } else {
                    i += 1;
                    match x {
                        'π' => o += "\\pi ",
                        'θ' => o += "\\theta ",
                        'α' => o += "\\alpha ",
                        'β' => o += "\\beta ",
                        _ if x.is_ascii() => o.push(x),
                        _ => o += &format!("\\text{{{x}}}"),
                    }
                }
            }
            '<' | '>' | '!' if c.get(i) == Some(&'=') => {
                i += 1;
                o += match x { '<' => "\\le ", '>' => "\\ge ", _ => "\\ne " };
            }
            // La coma decimal no lleva espacio detrás.
            ',' if antes.is_some_and(|a| a.is_ascii_digit()) && c.get(i).is_some_and(char::is_ascii_digit) => o += "{,}",
            '%' | '$' | '#' | '&' => { o.push('\\'); o.push(x) }
            _ => match x {
                '|' if barras => {
                    abierta = !abierta;
                    o += if abierta { "\\left|" } else { "\\right|" };
                }
                ' ' if c.get(i) == Some(&' ') => o += "\\quad",
                '*' | '·' => o += "\\cdot ",
                '÷' => o += "\\div ",
                '×' => o += "\\times ",
                '∫' => o += "\\int ",
                '∞' => o += "\\infty ",
                '≤' => o += "\\le ",
                '≥' => o += "\\ge ",
                '≠' => o += "\\ne ",
                '≈' => o += "\\approx ",
                '±' => o += "\\pm ",
                '∘' => o += "\\circ ",
                '→' => o += "\\to ",
                '°' => o += "^{\\circ}",
                '²' => o += "^{2}",
                '³' => o += "^{3}",
                '−' => o.push('-'),
                '€' => o += "\\text{\\texteuro}",
                '}' => o += "\\}",
                '~' => o += "\\sim ",
                '\\' => o += "\\backslash ",
                '\n' => o.push(' '),
                _ if x.is_ascii() => o.push(x),
                _ => o += &format!("\\text{{{x}}}"),
            },
        }
    }
    o
}

/// Texto normal: ningún carácter suyo debe actuar como una orden.
fn prosa(s: &str) -> String {
    let mut o = String::new();
    for x in s.chars() {
        match x {
            '\\' => o += "\\textbackslash{}",
            '~' => o += "\\textasciitilde{}",
            '^' => o += "\\textasciicircum{}",
            '{' | '}' | '$' | '&' | '#' | '_' | '%' => { o.push('\\'); o.push(x) }
            '\n' => o += "\n\n",
            _ => o.push(x),
        }
    }
    o
}

pub fn plantilla(titulo: &str, cuerpo: &str) -> String {
    let indice = if cuerpo.matches("\\section{").count() > 1 { "\\tableofcontents\n" } else { "" };
    format!(r"\documentclass[11pt,a4paper]{{article}}
\usepackage[T1]{{fontenc}}
\usepackage[utf8]{{inputenc}}
\usepackage[spanish,es-nodecimaldot,es-noshorthands]{{babel}}
\usepackage{{lmodern,amsmath,amssymb,graphicx,xcolor,enumitem}}
\usepackage[margin=2.3cm]{{geometry}}
\usepackage[most]{{tcolorbox}}
\usepackage[hidelinks]{{hyperref}}
\newtcolorbox{{destacado}}[1]{{colback=orange!6,colframe=orange!70!black,fonttitle=\bfseries,title={{#1}}}}
\setlength{{\parindent}}{{0pt}}
\setlength{{\parskip}}{{6pt}}
\title{{{}}}
\date{{\today}}
\begin{{document}}
\maketitle
{indice}
{cuerpo}
\end{{document}}
", prosa(titulo))
}

fn imagen(f: &str, ancho: &str) -> String {
    format!("\\begin{{center}}\\includegraphics[width={ancho}\\linewidth,height=0.45\\textheight,keepaspectratio]{{{f}}}\\end{{center}}\n")
}

/// El documento sin IA: cada pizarra es una sección, en el orden en que se lee.
pub fn cuerpo(pizarras: &[Value]) -> String {
    let mut o = String::new();
    for p in pizarras {
        o += &format!("\n\\section{{{}}}\n", prosa(p["nombre"].as_str().unwrap_or("Pizarra")));
        for e in p["items"].as_array().into_iter().flatten() {
            let r = e["r"].as_str().map(formula);
            if let Some(f) = e["archivo"].as_str() {
                o += &imagen(f, if e["letra"] == true { "0.45" } else { "0.75" });
            } else if let Some(n) = e["nota"].as_str() {
                o += &format!("{}\n\n", prosa(n));
            } else if let Some(f) = e["f"].as_str().filter(|_| e["vertical"] == true) {
                let filas: Vec<String> = f.lines().map(formula).collect();
                o += &format!("\\[ \\begin{{array}}{{r}}{}\\\\ \\hline {}\\end{{array}} \\]\n", filas.join("\\\\ "), r.unwrap_or_default());
            } else if let Some(f) = e["f"].as_str() {
                let f = formula(f);
                o += &match r {
                    Some(r) if e["ec"] == true => format!("\\[ {f} \\quad\\Rightarrow\\quad {r} \\]\n"),
                    Some(r) => format!("\\[ {f} {r} \\]\n"),
                    None => format!("\\[ {} \\]\n", f.trim_end_matches('=')),
                };
            }
        }
        if p["dibujo"] == true {
            if let Some(f) = p["archivo"].as_str() {
                o += &format!("\\paragraph{{Pizarra original}}\n{}", imagen(f, "1"));
            }
        }
    }
    o
}

#[cfg(test)]
mod pruebas {
    use super::*;

    #[test]
    fn formulas_en_latex() {
        for (t, l) in [
            ("∫_a^(5)|sin(2x)-((1)/(2))|dx=", r"\int _{a}^{5}\left|\sin (2x)-\frac{1}{2}\right|\,dx="),
            ("∫_0^(2pi)xdx", r"\int _{0}^{2\pi}x\,dx"),
            ("f(x)={2x-1,x≥2;4x+5,x<2}", r"f(x)=\begin{cases}2x-1 & x\ge 2 \\ 4x+5 & x<2\end{cases}"),
            ("y=x^(2)-e^(-x)", "y=x^{2}-e^{-x}"),
            ("sin((x)/(2))", r"\sin \left(\frac{x}{2}\right)"),
            ("root(3;27)+sqrt(x+1)", r"\sqrt[3]{27}+\sqrt{x+1}"),
            ("∞ (diverge)", r"\infty  (\text{diverge})"),
            ("3C(5,2)+C(n; 1)", r"3\binom{5}{2}+\binom{n}{1}"),
            ("3(5;2)=", r"3\begin{pmatrix}5 \\ 2\end{pmatrix}="),
            ("(6; -5)", r"\begin{pmatrix}6 \\ -5\end{pmatrix}"),
            ("1,5*2", r"1{,}5\cdot 2"),
            ("50%", r"50\%"),
            ("2.6  (a = 1)", r"2.6\quad (a = 1)"),
        ] {
            assert_eq!(formula(t), l, "{t}");
        }
        // Nada de lo que se escriba puede romperlo.
        for t in ["", "(", ")", "((", "{", "}{", "^", "_", "x^", "∫_", "√(", "√", "sqrt(", "root(;", "()/(", "()/()", "^(", "{;,}", "\\input{x}", "ñ_é"] {
            formula(t);
        }
        assert_eq!(formula("\\input"), r"\backslash \text{input}");
        assert_eq!(prosa("50% de {a}_1\\b"), r"50\% de \{a\}\_1\textbackslash{}b");
    }
}
