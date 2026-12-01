/**
 * Teclado numérico propio (R-20: nunca el teclado del sistema ni <input>). Teclas de 64 px.
 *
 * Modos:
 *   "pin"      4 dígitos, nunca se muestran (puntos). Llama onCompleto al cuarto (F-02).
 *   "monto"    pesos enteros con tecla `00`. Visor "$ 10.900".
 *   "cuit"     11 dígitos, visor "20-12345678-6". Llama onCompleto al llegar a 11 (F-07).
 *   "cantidad" entero sin `00` (conteo de billetes, F-10).
 *   "decimal"  con coma (stock a granel, "11,4 kg").
 *
 * tecladoNumerico({ modo, longitud, max, valor, onCambio(valor, texto), onCompleto(valor), visor: true, etiqueta, teclaFisica })
 * Devuelve `{ el, valor(), texto(), set(v, {reemplazar}), limpiar(), sacudir(), deshabilitar(b), destruir() }`.
 * `valor()` es string en "pin"/"cuit" y number en los demás.
 */
import { h } from "./dom.js";
import { icono } from "./iconos.js";
import { dinero, decimal, cuit as fmtCuit } from "../formato.js";

const LARGO = { pin: 4, cuit: 11, monto: 9, cantidad: 6, decimal: 8 };

export function tecladoNumerico({ modo = "monto", longitud, max, valor, onCambio, onCompleto, visor = true, etiqueta, teclaFisica = false } = {}) {
  const largo = longitud ?? LARGO[modo] ?? 9;
  let texto = "";
  let reemplazarAlTipear = false;
  let deshabilitado = false;

  const comoValor = () => (modo === "pin" || modo === "cuit" ? texto : Number((texto || "0").replace(",", ".")));

  function formatear() {
    if (modo === "monto") return dinero(Number(texto || 0));
    if (modo === "cuit") return fmtCuit(texto) || "—";
    if (modo === "decimal") return texto ? texto.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : "0";
    return texto || "0";
  }

  const puntos = h("div", { class: "tk-puntos", role: "img" }, ...Array.from({ length: largo }, () => h("span", { class: "tk-punto" })));
  const lectura = h("div", { class: "tk-visor-texto" });
  const visorEl = visor && h("div", { class: `tk-visor tk-visor-${modo}`, "aria-live": modo === "pin" ? "off" : "polite" },
    etiqueta && h("span", { class: "tk-etiqueta" }, etiqueta), modo === "pin" ? puntos : lectura);

  function pintar() {
    if (modo === "pin") {
      [...puntos.children].forEach((p, i) => p.classList.toggle("lleno", i < texto.length));
      puntos.setAttribute("aria-label", `${texto.length} de ${largo} dígitos`);
    } else lectura.textContent = formatear();
  }

  function cambiar(nuevo) {
    if (nuevo === texto) return;
    texto = nuevo;
    pintar();
    onCambio?.(comoValor(), texto);
    if (texto.length === largo && (modo === "pin" || modo === "cuit")) onCompleto?.(comoValor());
  }

  function digito(d) {
    if (deshabilitado) return;
    let base = texto;
    if (reemplazarAlTipear) { base = ""; reemplazarAlTipear = false; }
    if (d === "00" && !base) return;
    if (modo === "decimal" && d === ",") { if (base.includes(",")) return; base = base || "0"; }
    if (modo === "decimal" && base.includes(",") && base.split(",")[1].length >= 3 && d !== ",") return;
    const siguiente = base + d;
    const digitos = siguiente.replace(",", "").length;
    if (digitos > largo || (max != null && modo !== "pin" && modo !== "cuit" && Number(siguiente.replace(",", ".")) > max)) return;
    // sin ceros a la izquierda
    cambiar(/^0\d/.test(siguiente) && !siguiente.includes(",") ? String(Number(siguiente)) : siguiente);
  }

  const borrar = () => { if (!deshabilitado) { reemplazarAlTipear = false; cambiar(texto.slice(0, -1)); } };
  const limpiar = () => { reemplazarAlTipear = false; cambiar(""); };

  const tecla = (rotulo, accion, { clase = "", aria } = {}) =>
    h("button", { type: "button", class: `tk-tecla ${clase}`.trim(), "aria-label": aria ?? String(rotulo), onClick: accion },
      typeof rotulo === "string" || typeof rotulo === "number" ? String(rotulo) : rotulo);

  const izquierda = modo === "monto" ? tecla("00", () => digito("00"))
    : modo === "decimal" ? tecla(",", () => digito(","), { aria: "coma" })
    : modo === "pin" ? h("span", { class: "tk-vacio" })
    : tecla("C", limpiar, { clase: "tk-sec", aria: "Borrar todo" });

  const grilla = h("div", { class: "tk-grilla", role: "group", "aria-label": "Teclado numérico" },
    ...[7, 8, 9, 4, 5, 6, 1, 2, 3].map((n) => tecla(n, () => digito(String(n)))),
    izquierda, tecla(0, () => digito("0")),
    tecla(icono("backspace"), borrar, { clase: "tk-sec", aria: "Borrar" }));

  const el = h("div", { class: `teclado teclado-${modo}` }, visorEl, grilla);

  const fisica = (e) => {
    if (deshabilitado || !el.isConnected) return;
    if (/^\d$/.test(e.key)) digito(e.key);
    else if (e.key === "Backspace") borrar();
    else if ((e.key === "," || e.key === ".") && modo === "decimal") digito(",");
  };
  if (teclaFisica) document.addEventListener("keydown", fisica);

  function set(v, { reemplazar = false } = {}) {
    texto = v == null || v === "" || v === 0 ? "" : String(v).replace(".", modo === "decimal" ? "," : ".");
    reemplazarAlTipear = reemplazar;
    pintar();
  }
  if (valor != null) set(valor);
  pintar();

  return {
    el,
    valor: comoValor,
    texto: () => texto,
    set,
    limpiar,
    /** Los puntos tiemblan y se limpian (PIN incorrecto). */
    sacudir() {
      (modo === "pin" ? puntos : lectura).classList.remove("temblor");
      void el.offsetWidth;
      (modo === "pin" ? puntos : lectura).classList.add("temblor");
      setTimeout(limpiar, 250);
    },
    deshabilitar(b) { deshabilitado = !!b; el.classList.toggle("tk-deshabilitado", !!b); grilla.querySelectorAll("button").forEach((x) => { x.disabled = !!b; }); },
    destruir() { document.removeEventListener("keydown", fisica); },
  };
}
