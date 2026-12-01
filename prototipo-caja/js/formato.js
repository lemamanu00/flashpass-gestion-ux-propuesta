/**
 * Formato es-AR (docs/04-design-system.md §1): plata `$ 10.900`, decimales con coma, fechas y horas.
 * Implementado a mano (sin Intl) para que sea idéntico en todos los navegadores.
 */

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

const conMiles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const dosDigitos = (n) => String(n).padStart(2, "0");
const aFecha = (d) => (d instanceof Date ? d : new Date(d));

/** 10900 → "10.900" (entero con separador de miles). */
export function entero(n) {
  const v = Math.round(Number(n) || 0);
  return (v < 0 ? "-" : "") + conMiles(Math.abs(v));
}

/** 10900 → "$ 10.900" · -500 → "-$ 500". */
export function dinero(n) {
  const v = Math.round(Number(n) || 0);
  return (v < 0 ? "-$ " : "$ ") + conMiles(Math.abs(v));
}

/** Para extras: 1200 → "+$ 1.200". */
export function dineroConSigno(n) {
  const v = Math.round(Number(n) || 0);
  return (v < 0 ? "-$ " : "+$ ") + conMiles(Math.abs(v));
}

/** 11.4 → "11,4" · 1500.5 → "1.500,5". Hasta `max` decimales, sin ceros de relleno. */
export function decimal(n, max = 2) {
  const v = Number(n) || 0;
  const [ent, dec = ""] = Math.abs(v).toFixed(max).split(".");
  const decLimpio = dec.replace(/0+$/, "");
  return (v < 0 ? "-" : "") + conMiles(ent) + (decLimpio ? "," + decLimpio : "");
}

/** Cantidad con unidad: (11.4, "kg") → "11,4 kg" · (24, "u") → "24 u". */
export function cantidad(n, unidad = "u") {
  return `${decimal(n, unidad === "u" ? 0 : 3)} ${unidad}`;
}

/** "08:47" */
export function hora(fecha) {
  const d = aFecha(fecha);
  return `${dosDigitos(d.getHours())}:${dosDigitos(d.getMinutes())}`;
}

/** "30/11" (tablas). */
export function fechaCorta(fecha) {
  const d = aFecha(fecha);
  return `${dosDigitos(d.getDate())}/${dosDigitos(d.getMonth() + 1)}`;
}

/** "Martes 1 de diciembre" (encabezados). */
export function fechaLarga(fecha) {
  const d = aFecha(fecha);
  const dia = DIAS[d.getDay()];
  return `${dia[0].toUpperCase()}${dia.slice(1)} ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

/** "01/12/2026 08:47" */
export function fechaHora(fecha) {
  const d = aFecha(fecha);
  return `${fechaCorta(d)}/${d.getFullYear()} ${hora(d)}`;
}

/** 495 → "8 h 15 min" · 42 → "42 min". */
export function duracion(minutos) {
  const m = Math.max(0, Math.round(minutos));
  const h = Math.floor(m / 60);
  return h ? `${h} h ${dosDigitos(m % 60)} min`.replace(" 0", " ") : `${m} min`;
}

/** "hace 5 min" · "recién". */
export function hace(fecha, ahora = Date.now()) {
  const min = Math.floor((ahora - aFecha(fecha).getTime()) / 60000);
  if (min < 1) return "recién";
  if (min < 60) return `hace ${min} min`;
  return `hace ${duracion(min)}`;
}

/** 48 → "#48". */
export const numeroPedido = (n) => `#${n}`;

/** "20123456786" → "20-12345678-6". */
export function cuit(valor) {
  const d = String(valor ?? "").replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 10) return `${d.slice(0, 2)}-${d.slice(2)}`;
  return `${d.slice(0, 2)}-${d.slice(2, 10)}-${d.slice(10)}`;
}

/** "Sofía Herrera" → "SH". */
export function iniciales(nombre) {
  return String(nombre ?? "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
}

/** "Sofía Herrera" → "Sofía". */
export const primerNombre = (nombre) => String(nombre ?? "").trim().split(/\s+/)[0] ?? "";

/** Segundos → "0:45". */
export function cuentaRegresiva(seg) {
  const s = Math.max(0, Math.ceil(seg));
  return `${Math.floor(s / 60)}:${dosDigitos(s % 60)}`;
}

/** Para pasar al contexto de los módulos. */
export const formato = {
  entero, dinero, dineroConSigno, decimal, cantidad, hora, fechaCorta, fechaLarga, fechaHora,
  duracion, hace, numeroPedido, cuit, iniciales, primerNombre, cuentaRegresiva,
};
export default formato;
