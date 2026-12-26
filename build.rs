//! Pone el logo al .exe. `recursos/icono.o` sale de `recursos/icono.py`.
fn main() {
    println!("cargo:rerun-if-changed=recursos/icono.o");
    if std::env::var("TARGET").is_ok_and(|t| t.ends_with("windows-gnu")) {
        println!("cargo:rustc-link-arg-bins={}/recursos/icono.o", std::env::var("CARGO_MANIFEST_DIR").unwrap());
    }
}
