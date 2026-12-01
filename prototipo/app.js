/* =========================================================
   FlashPass Gestión · Prototipo de propuesta UX/UI
   Vanilla JS, sin build. Rutas por hash: #/vender, #/inicio, #/caja
   Cada decisión de diseño está referenciada con su ID (P1, P2…)
   que se explica en docs/03-propuesta.md
   ========================================================= */

/* ---------------- Datos (los mismos de la demo actual) ---------------- */
const FLAVORS = [
  { id: "natural", name: "Natural", color: "#f4f4f5" },
  { id: "frutilla", name: "Frutilla", color: "#f472b6" },
  { id: "maracuya", name: "Maracuyá", color: "#facc15" },
  { id: "chocolate", name: "Chocolate", color: "#92603b" },
];
const TOPPINGS = [
  { id: "granola", name: "Granola" },
  { id: "frutillas", name: "Frutillas frescas", low: true },
  { id: "arandanos", name: "Arándanos" },
  { id: "banana", name: "Banana" },
  { id: "chips", name: "Chips de chocolate" },
  { id: "almendras", name: "Almendras tostadas", low: true },
  { id: "coco", name: "Coco rallado" },
  { id: "ddl", name: "Dulce de leche" },
  { id: "avellanas", name: "Crema de avellanas" },
  { id: "miel", name: "Miel" },
];
const EXTRA = 1200;
const CATALOG = [
  { section: "Vasos", hint: "Sabor + toppings", items: [
    { id: "vch", name: "Vaso chico", meta: "150 g · 1 topping", price: 5900, kind: "vaso", incl: 1, glyph: "🥤" },
    { id: "vme", name: "Vaso mediano", meta: "220 g · 2 toppings", price: 7900, kind: "vaso", incl: 2, glyph: "🥤" },
    { id: "vgr", name: "Vaso grande", meta: "300 g · 3 toppings", price: 9900, kind: "vaso", incl: 3, glyph: "🥤" },
  ]},
  { section: "Potes para llevar", hint: "Hasta 2, 3 o 4 sabores", items: [
    { id: "p14", name: "Pote ¼ kg", meta: "250 g · hasta 2 sabores", price: 8500, kind: "pote", maxFlavors: 2, glyph: "🍨" },
    { id: "p12", name: "Pote ½ kg", meta: "500 g · hasta 3 sabores", price: 15500, kind: "pote", maxFlavors: 3, glyph: "🍨" },
    { id: "p1", name: "Pote 1 kg", meta: "1000 g · hasta 4 sabores", price: 28000, kind: "pote", maxFlavors: 4, glyph: "🍨" },
  ]},
  { section: "Bebidas y extras", hint: "Se suman directo", items: [
    { id: "agua", name: "Agua mineral", meta: "500 ml", price: 2200, kind: "simple", glyph: "💧" },
    { id: "gas", name: "Agua con gas", meta: "500 ml", price: 2200, kind: "simple", glyph: "🫧" },
    { id: "top", name: "Topping extra", meta: "Suelto", price: 1200, kind: "simple", glyph: "✚" },
  ]},
];
const ALL = CATALOG.flatMap((s) => s.items);
// P4 · Los combos más pedidos del mes, armados en 1 toque
const QUICK = [
  { p: "vme", flavor: "natural", tops: ["granola", "banana"], label: "Mediano natural", sub: "Granola, banana" },
  { p: "vch", flavor: "frutilla", tops: ["frutillas"], label: "Chico frutilla", sub: "Frutillas frescas" },
  { p: "vgr", flavor: "chocolate", tops: ["chips", "ddl", "banana"], label: "Grande choco", sub: "Chips, DDL, banana" },
  { p: "vme", flavor: "maracuya", tops: ["granola", "miel"], label: "Mediano maracuyá", sub: "Granola, miel" },
];
const CLIENTS = [
  ["Camila Álvarez", "11 6183-5474", true, 800], ["Juan Gómez", "11 5797-5872", true, 365],
  ["Agustina López", "11 6216-4578", true, 229], ["Mateo Ramírez", "11 5383-8245", true, 226],
  ["Martina Romero", "11 8099-2427", true, 214], ["Abril Pérez", "11 4306-4969", false, 88],
  ["Bruno Fernández", "11 6727-4648", false, 61], ["Catalina Torres", "11 3719-2287", false, 45],
  ["Delfina Rojas", "11 6439-6626", false, 40], ["Facundo Medina", "11 5081-6684", false, 37],
  ["Florencia González", "11 4910-3655", false, 32], ["Joaquín Flores", "11 7970-4242", false, 28],
  ["Joaquín Flores", "11 4632-1927", false, 12], ["Julieta Flores", "11 4635-4800", false, 22],
  ["Lautaro Romero", "11 9401-7227", false, 19], ["Sol Torres", "11 8040-9811", false, 14],
  ["Tomás Gómez", "11 5082-4962", false, 9], ["Victoria Sánchez", "11 5240-9486", false, 7],
].map(([name, phone, vip, pts]) => ({ name, phone, vip, pts }));
const PEOPLE = [
  { name: "Sofía Herrera", role: "Cajera · mañana", ini: "SH" },
  { name: "Martín Díaz", role: "Encargado · tarde", ini: "MD" },
  { name: "Tomás Acosta", role: "Cajero · tarde", ini: "TA" },
  { name: "Lucía Benítez", role: "Cajera · noche", ini: "LB" },
];
const PAY = [
  { id: "qr", name: "QR MP", icon: "qr" },
  { id: "deb", name: "Débito", icon: "card" },
  { id: "cre", name: "Crédito", icon: "card" },
  { id: "cash", name: "Efectivo", icon: "cash" },
  { id: "transf", name: "Transf.", icon: "bank" },
];
const PAY_LABEL = { qr: "QR Mercado Pago", deb: "Débito (Point)", cre: "Crédito (Point)", cash: "Efectivo", transf: "Transferencia" };

/* ---------------- Íconos (trazos estilo Lucide) ---------------- */
const P = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  bag: '<path d="M6 7h12l1 13H5z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M16 13h2M3 10h18"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  box: '<path d="m3 7 9-4 9 4v10l-9 4-9-4z"/><path d="m3 7 9 4 9-4M12 11v10"/>',
  truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10"/>',
  file: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 13h6M9 17h4"/>',
  book: '<path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-5a3 3 0 0 0-1 .2"/><path d="M20 4v14h-6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  bank: '<path d="M3 10 12 4l9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  repeat: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  focus: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
};
const icon = (n, cls = "icon") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ""}</svg>`;

/* ---------------- Utilidades ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const money = (n) => "$ " + Math.round(n).toLocaleString("es-AR");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
let uid = 0;
function toast(msg) {
  document.querySelectorAll(".toast").forEach((t) => t.remove());
  const t = document.createElement("div");
  t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}

/* ---------------- Estado ---------------- */
const S = {
  cashier: PEOPLE[0],
  cart: [],
  config: null,          // { product, flavors:[], tops:[], editing?: lineId }
  client: null,
  clientQuery: "",
  pay: "qr",
  received: null,
  facturaA: false,
  cuit: "",
  phase: "cart",         // cart | qr | done
  lastSale: null,
  ticketNo: 6839,
  cashInDrawer: 30201,
  salesToday: { total: 0, n: 0, byPay: {} },
  navOpen: false,
  ticketOpen: false,
};

/* ---------------- Shell ---------------- */
const NAV = [
  { label: "Mostrador", items: [
    { id: "vender", name: "Vender", icon: "bag", key: "V" },
    { id: "caja", name: "Caja", icon: "wallet" },
    { id: "ventas", name: "Ventas", icon: "receipt", count: 2, tone: "warn" },
  ]},
  { label: "Mi negocio", items: [
    { id: "inicio", name: "Resumen", icon: "home" },
    { id: "stock", name: "Stock", icon: "box", count: 4, tone: "bad" },
    { id: "proveedores", name: "Proveedores", icon: "truck" },
    { id: "comprobantes", name: "Comprobantes", icon: "scan", count: 2, tone: "warn" },
  ]},
  { label: "Números", items: [
    { id: "facturacion", name: "Facturación", icon: "file" },
    { id: "contabilidad", name: "Contabilidad", icon: "book" },
  ]},
  { label: "Personas", items: [
    { id: "clientes", name: "Clientes", icon: "users" },
    { id: "equipo", name: "Equipo", icon: "user" },
  ]},
];
const ROUTES = Object.fromEntries(NAV.flatMap((g) => g.items).map((i) => [i.id, i]));

function route() { return (location.hash.replace(/^#\/?/, "") || "vender").split("?")[0]; }

function renderShell() {
  const r = route();
  const app = $("#app");
  // P1 · En Vender el menú se reduce a íconos: el mostrador ocupa la pantalla
  app.className = "app" + (r === "vender" ? " focus" : "") + (S.navOpen ? " nav-open" : "");
  app.innerHTML = `
    <aside class="side" aria-label="Navegación">
      <div class="brand">
        <div class="brand-mark">F</div>
        <div><div class="brand-name">FlashPass</div><div class="brand-sub">Nube Frozen Yogurt</div></div>
      </div>
      <button class="search-btn" data-act="palette" title="Buscar o ir a… (Ctrl K)">${icon("search")}<span>Buscar o ir a…</span><kbd>Ctrl K</kbd></button>
      ${NAV.map((g) => `
        <nav class="nav-group" aria-label="${g.label}">
          <div class="nav-label">${g.label}</div>
          ${g.items.map((i) => `
            <a class="nav-item" href="#/${i.id}" ${i.id === r ? 'aria-current="page"' : ""} title="${i.name}">
              ${icon(i.icon)}<span>${i.name}</span>${i.count ? `<span class="count ${i.tone}">${i.count}</span>` : ""}
            </a>`).join("")}
        </nav>`).join("")}
      <div class="side-foot">Prototipo de propuesta UX/UI · datos ficticios.<br><a class="link" href="https://flashpass-team.github.io/flashpass-gestion-demo/vender/" target="_blank" rel="noopener">Ver la demo actual</a></div>
    </aside>
    <div class="main">
      <header class="top">
        <button class="menu-btn" data-act="nav" aria-label="Abrir menú">${icon("menu")}</button>
        <span class="top-title">${ROUTES[r]?.name || "FlashPass"}</span>
        <span class="top-sep hide-m">·</span>
        <span class="muted hide-m" style="font-size:13px">Martes 1 de diciembre · Palermo</span>
        <span class="spacer"></span>
        ${r === "vender" ? `<button class="chip hide-m" data-go="caja" title="Ir a la caja">${icon("wallet")} Caja abierta · <b style="color:var(--fg)" id="drawer">${money(S.cashInDrawer)}</b></button>` : ""}
        <!-- P9 · Un solo indicador de conexiones: verde = todo bien, se expande solo si algo falla -->
        <span class="chip hide-m" title="ARCA: conectado · Mercado Pago: conectado · Point: conectada"><span class="dot"></span>Todo conectado</span>
        <!-- P2 · Cambio de cajero con PIN, no un select editable por cualquiera -->
        <button class="chip" data-act="pin" title="Cambiar de cajero">${`<span class="avatar">${S.cashier.ini}</span>`}<span class="hide-m">${S.cashier.name.split(" ")[0]}</span>${icon("lock", "icon hide-m")}</button>
      </header>
      <div id="view"></div>
    </div>`;
  renderView();
}

function renderView() {
  const r = route();
  const v = $("#view");
  if (r === "vender") return renderPOS(v);
  if (r === "inicio") return renderHome(v);
  if (r === "caja") return renderCaja(v);
  v.innerHTML = `<div class="placeholder">
    <h1>${ROUTES[r]?.name || "Pantalla"}</h1>
    <p>Esta pantalla no forma parte del alcance del prototipo. Mantiene el diseño de la demo actual con los cambios de sistema descritos en <code>docs/03-propuesta.md</code> (navegación, estados, tokens).</p>
    <p><a class="link" target="_blank" rel="noopener" href="https://flashpass-team.github.io/flashpass-gestion-demo/${r}/">Ver en la demo actual ${icon("arrow")}</a></p>
  </div>`;
}

/* =========================================================
   VENDER
   ========================================================= */
function renderPOS(v) {
  v.innerHTML = `
    <div class="pos ${S.ticketOpen ? "ticket-open" : ""}" id="pos">
      <section class="pos-catalog" id="catalog" aria-label="Productos"></section>
      <aside class="pos-ticket" id="ticket" aria-label="Ticket"></aside>
      <div class="mbar" id="mbar"></div>
    </div>`;
  renderCatalog(); renderTicket(); renderMbar();
}

function renderCatalog() {
  const c = $("#catalog"); if (!c) return;
  // Conserva el scroll al re-renderizar (si no, tocar un topping te sube al principio)
  const keep = { cat: c.scrollTop, cfg: $(".config-b")?.scrollTop || 0, win: window.scrollY };
  requestAnimationFrame(() => { c.scrollTop = keep.cat; const b = $(".config-b"); if (b) b.scrollTop = keep.cfg; if (window.innerWidth <= 820 && !S.config) window.scrollTo(0, keep.win); });
  let k = 0;
  c.innerHTML = `
    <!-- P4 · Lo más pedido: 1 toque arma el vaso completo -->
    <div>
      <div class="section-h"><h2>Lo más pedido</h2><span>Un toque y va al ticket</span></div>
      <div class="quick">
        ${QUICK.map((q, i) => `<button class="quick-item" data-quick="${i}">
          <b>${q.label} · ${money(priceOf(ALL.find((p) => p.id === q.p), q.tops))}</b><small>${q.sub}</small></button>`).join("")}
      </div>
    </div>
    <!-- P3 · Todo el catálogo visible, sin pestañas -->
    ${CATALOG.map((s) => `
      <div>
        <div class="section-h"><h2>${s.section}</h2><span>${s.hint}</span></div>
        <div class="grid">
          ${s.items.map((p) => { k++; return `<button class="tile ${p.kind === "simple" ? "compact" : ""}" data-prod="${p.id}">
            ${k <= 9 ? `<kbd>${k}</kbd>` : ""}
            <span class="name">${p.name}</span><span class="meta">${p.meta}</span><span class="price">${money(p.price)}</span>
          </button>`; }).join("")}
        </div>
      </div>`).join("")}
    ${S.config ? renderConfig() : ""}`;
}

function priceOf(p, tops = []) {
  if (p.kind !== "vaso") return p.price;
  return p.price + Math.max(0, tops.length - p.incl) * EXTRA;
}

/* P5 · Configurador en panel, no modal: el ticket sigue a la vista y
   el contador muestra cuántos toppings van incluidos y cuándo empieza a cobrarse extra */
function renderConfig() {
  const { product: p, flavors, tops, editing } = S.config;
  const isVaso = p.kind === "vaso";
  const maxF = isVaso ? 1 : p.maxFlavors;
  const over = isVaso && tops.length > p.incl;
  const ready = flavors.length > 0;
  return `
    <div class="config" role="dialog" aria-label="Armar ${esc(p.name)}">
      <div class="config-h">
        <button class="btn ghost" data-act="cfg-cancel" aria-label="Volver">${icon("back")}</button>
        <h2>${p.name}</h2><span class="muted">${p.meta}</span>
        <span class="price">${money(priceOf(p, tops))}</span>
      </div>
      <div class="config-b">
        <div>
          <div class="step-h"><span class="n ${ready ? "is-done" : ""}">${ready ? "✓" : "1"}</span>
            <h3>${isVaso ? "Sabor" : "Sabores"}</h3>
            <span class="counter">${isVaso ? "Elegí 1" : `<b>${flavors.length}</b> de hasta ${maxF}`}</span></div>
          <div class="opts">
            ${FLAVORS.map((f) => `<button class="opt" data-flavor="${f.id}" aria-pressed="${flavors.includes(f.id)}">
              <span class="sw" style="background:${f.color}"></span>${f.name}</button>`).join("")}
          </div>
        </div>
        ${isVaso ? `
        <div>
          <div class="step-h"><span class="n ${tops.length >= p.incl ? "is-done" : ""}">${tops.length >= p.incl ? "✓" : "2"}</span>
            <h3>Toppings</h3>
            <span class="counter ${over ? "over" : ""}"><b>${tops.length}</b> de ${p.incl} incluidos${over ? ` · +${tops.length - p.incl} extra (${money((tops.length - p.incl) * EXTRA)})` : ""}</span></div>
          <div class="opts">
            ${TOPPINGS.map((t) => {
              const on = tops.includes(t.id);
              const willBeExtra = !on && tops.length >= p.incl;
              return `<button class="opt" data-top="${t.id}" aria-pressed="${on}"><span class="sub">${t.name}
                ${t.low ? '<span class="tag">Queda poco</span>' : ""}
                ${willBeExtra ? `<span class="extra">+ ${money(EXTRA)}</span>` : ""}</span></button>`;
            }).join("")}
          </div>
        </div>` : ""}
      </div>
      <div class="config-f">
        <button class="btn lg primary" data-act="cfg-add" ${ready ? "" : "disabled"}>
          ${ready ? `${editing ? "Guardar cambios" : "Agregar al ticket"} · ${money(priceOf(p, tops))}` : isVaso ? "Elegí un sabor" : "Elegí al menos un sabor"}
        </button>
      </div>
    </div>`;
}

function describe(p, flavors, tops) {
  const f = flavors.map((id) => FLAVORS.find((x) => x.id === id).name).join(", ");
  const t = tops.map((id) => TOPPINGS.find((x) => x.id === id).name).join(", ");
  return { title: p.kind === "simple" ? p.name : `${p.name} · ${f}`, det: t };
}

function addLine(p, flavors = [], tops = [], editing) {
  const d = describe(p, flavors, tops);
  if (editing) {
    const l = S.cart.find((x) => x.id === editing);
    Object.assign(l, { title: d.title, det: d.det, unit: priceOf(p, tops), flavors, tops });
  } else {
    // Productos simples iguales se agrupan sumando cantidad
    const same = S.cart.find((l) => l.p === p.id && l.title === d.title && l.det === d.det);
    if (same) same.qty++;
    else S.cart.push({ id: ++uid, p: p.id, title: d.title, det: d.det, unit: priceOf(p, tops), qty: 1, flavors, tops });
  }
  S.phase = "cart"; S.received = null;
}

const total = () => S.cart.reduce((a, l) => a + l.unit * l.qty, 0);
const count = () => S.cart.reduce((a, l) => a + l.qty, 0);

function renderTicket() {
  const t = $("#ticket"); if (!t) return;
  if (S.phase === "done") return renderDone(t);
  if (S.phase === "qr") return renderQR(t);
  const tot = total();
  const cashShort = S.pay === "cash" && S.received != null && S.received < tot;
  t.innerHTML = `
    <div class="t-head">
      <button class="btn ghost m-only" data-act="ticket-close" aria-label="Cerrar ticket">${icon("x")}</button>
      <h2>Ticket</h2><span class="n">${count() ? `${count()} ${count() === 1 ? "ítem" : "ítems"}` : ""}</span>
      ${S.cart.length ? `<button class="btn ghost" data-act="clear">${icon("trash")} Vaciar</button>` : ""}
    </div>
    <div class="t-lines">
      ${S.cart.length ? S.cart.map((l) => `
        <div class="line">
          <span class="l-name">${esc(l.title)}</span><span class="l-price">${money(l.unit * l.qty)}</span>
          ${l.det ? `<span class="l-det">${esc(l.det)}</span>` : ""}
          <div class="l-actions">
            <div class="qty">
              <button data-dec="${l.id}" aria-label="Quitar uno">${icon(l.qty === 1 ? "trash" : "minus")}</button>
              <span>${l.qty}</span>
              <button data-inc="${l.id}" aria-label="Sumar uno">${icon("plus")}</button>
            </div>
            ${l.flavors.length ? `<button class="btn ghost" data-edit="${l.id}">${icon("edit")} Editar</button>` : ""}
          </div>
        </div>`).join("") : `
        <div class="t-empty"><div>${icon("bag")}<br>Tocá un producto o usá las teclas <kbd>1</kbd>–<kbd>9</kbd>.<br>
        ${S.lastSale ? `<button class="btn ghost" data-act="repeat" style="margin-top:12px">${icon("repeat")} Repetir el pedido anterior</button>` : ""}</div></div>`}
    </div>

    <!-- P6 · Cliente: búsqueda por nombre o teléfono, no un select de 48 opciones -->
    <div class="t-block">
      <div class="field-label"><span>Cliente</span><span>suma puntos</span></div>
      ${S.client ? `
        <div class="client-pill">
          <span class="avatar">${S.client.name.split(" ").map((w) => w[0]).join("")}</span>
          <div class="info"><b>${esc(S.client.name)} ${S.client.vip ? '<span class="badge">VIP</span>' : ""}</b>${S.client.phone} · ${S.client.pts} pts</div>
          <button class="btn ghost" data-act="client-clear" aria-label="Quitar cliente">${icon("x")}</button>
        </div>` : `
        <div class="combo">
          ${icon("search")}
          <input class="input" id="clientInput" placeholder="Nombre o teléfono (opcional)" autocomplete="off" value="${esc(S.clientQuery)}" />
          <div id="suggest"></div>
        </div>`}
    </div>

    <!-- P7 · Medio de pago en el mismo panel: elegir y cobrar es un solo paso -->
    <div class="t-block">
      <div class="field-label"><span>Cobrar con</span></div>
      <div class="pay" role="radiogroup">
        ${PAY.map((m) => `<button role="radio" data-pay="${m.id}" aria-pressed="${S.pay === m.id}" aria-checked="${S.pay === m.id}">${icon(m.icon)}${m.name}</button>`).join("")}
      </div>
      ${S.pay === "cash" && tot ? `
        <div class="cash">
          <div class="bills">
            ${cashOptions(tot).map((b) => `<button data-recv="${b}" aria-pressed="${S.received === b}">${b === tot ? "Justo" : money(b)}</button>`).join("")}
          </div>
          ${S.received != null ? `<div class="change ${cashShort ? "short" : ""}"><span>${cashShort ? "Falta" : "Vuelto"}</span><b>${money(Math.abs(S.received - tot))}</b></div>` : ""}
        </div>` : ""}
      <label class="toggle"><input type="checkbox" class="sr" id="facA" ${S.facturaA ? "checked" : ""}/><span class="switch"></span>Factura A (el cliente da su CUIT)</label>
      ${S.facturaA ? `<input class="input" id="cuit" style="margin-top:8px" placeholder="CUIT · 30-71555123-7" value="${esc(S.cuit)}" inputmode="numeric" />` : ""}
    </div>

    <div class="t-total">
      <div class="t-sum"><span>Total</span><b>${money(tot)}</b></div>
      <button class="btn lg primary" data-act="charge" ${!tot || cashShort ? "disabled" : ""}>
        ${!tot ? "Cobrar" : `Cobrar ${money(tot)} · ${PAY_LABEL[S.pay].split(" (")[0]}`}
      </button>
      <div class="t-hint"><span><kbd>Enter</kbd> cobrar</span><span><kbd>Esc</kbd> volver</span><span><kbd>/</kbd> cliente</span></div>
    </div>`;
  renderMbar();
}

function cashOptions(tot) {
  // "Justo" + los 3 montos con los que más probablemente paga el cliente
  const up = (b) => Math.ceil(tot / b) * b;
  const cands = [up(1000), up(5000), up(10000), up(20000), up(20000) + 10000, up(20000) + 20000];
  const opts = [...new Set(cands)].filter((r) => r > tot).sort((a, b) => a - b).slice(0, 3);
  return [tot, ...opts];
}

function renderSuggest() {
  const box = $("#suggest"); if (!box) return;
  const q = norm(S.clientQuery.trim());
  if (!q) { box.innerHTML = ""; return; }
  const digits = q.replace(/\D/g, "");
  const res = CLIENTS.filter((c) => norm(c.name).includes(q) || (digits.length >= 3 && c.phone.replace(/\D/g, "").includes(digits))).slice(0, 5);
  box.innerHTML = `<div class="suggest" role="listbox">
    ${res.map((c, i) => `<button role="option" data-client="${CLIENTS.indexOf(c)}" class="${i === 0 ? "active" : ""}"><span>${esc(c.name)} ${c.vip ? '<span class="badge" style="font-size:10px;padding:1px 5px;border-radius:4px;background:var(--magenta)">VIP</span>' : ""}</span><small>${c.phone}</small></button>`).join("")}
    ${res.length ? "" : `<div class="muted" style="padding:10px;font-size:13px">Sin resultados</div>`}
    <button data-act="client-new">${icon("plus")} <span style="margin-right:auto">Crear cliente “${esc(S.clientQuery.trim())}”</span></button>
  </div>`;
}

/* Cobro: QR espera la confirmación de Mercado Pago; el resto confirma directo */
function charge() {
  if (!total()) return;
  if (S.pay === "cash" && S.received != null && S.received < total()) return;
  if (S.pay === "qr") { S.phase = "qr"; renderTicket(); setTimeout(() => { if (S.phase === "qr") finish(); }, 2600); return; }
  finish();
}
function renderQR(t) {
  t.innerHTML = `
    <div class="t-head"><h2>Esperando el pago</h2></div>
    <div class="qr-wait">
      <svg class="qr-box" viewBox="0 0 29 29" shape-rendering="crispEdges">${fakeQR()}</svg>
      <div style="font-size:28px;font-weight:700">${money(total())}</div>
      <span class="pulse">El cliente escanea con Mercado Pago</span>
      <p class="muted" style="font-size:12px;max-width:260px;margin:0">El QR también aparece en la Point. Cuando entra el pago, el ticket se cierra solo.</p>
    </div>
    <div class="t-total"><button class="btn lg" data-act="qr-cancel">Cambiar medio de pago</button></div>`;
}
function fakeQR() {
  let s = "", seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const finder = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
  for (let y = 0; y < 29; y++) for (let x = 0; x < 29; x++) {
    const inF = (x < 8 && y < 8) || (x > 20 && y < 8) || (x < 8 && y > 20);
    if (!inF && rnd() > 0.52) s += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }
  return `<g fill="#050814">${s}${finder(0, 0)}${finder(22, 0)}${finder(0, 22)}</g>`;
}

function finish() {
  const tot = total();
  const no = ++S.ticketNo;
  S.lastSale = { cart: JSON.parse(JSON.stringify(S.cart)), total: tot, pay: S.pay, client: S.client, change: S.pay === "cash" && S.received ? S.received - tot : 0, no, facturaA: S.facturaA };
  S.salesToday.total += tot; S.salesToday.n++; S.salesToday.byPay[S.pay] = (S.salesToday.byPay[S.pay] || 0) + tot;
  if (S.pay === "cash") { S.cashInDrawer += tot; const d = $("#drawer"); if (d) d.textContent = money(S.cashInDrawer); }
  S.phase = "done";
  renderTicket();
}

/* P8 · Confirmación que muestra todo lo que el sistema hizo solo */
function renderDone(t) {
  const s = S.lastSale;
  const pts = s.client ? Math.round(s.total / 1000) : 0;
  t.innerHTML = `
    <div class="done" aria-live="polite">
      <div class="ok-ring">${icon("check")}</div>
      <div><h2>Cobrado ${money(s.total)}</h2><p class="muted" style="margin:4px 0 0">${PAY_LABEL[s.pay]} · Ticket ${s.no}</p></div>
      ${s.change ? `<div class="change" style="width:100%"><span>Dar de vuelto</span><b>${money(s.change)}</b></div>` : ""}
      <ul class="checks">
        <li>${icon("check")}<span><b>Factura ${s.facturaA ? "A" : "B"} 0003-0000${s.no}</b> autorizada en ARCA · CAE ok</span></li>
        <li>${icon("check")}<span><b>Stock actualizado</b> según la receta</span></li>
        <li>${icon("check")}<span><b>${s.pay === "cash" ? "Efectivo sumado a la caja" : "Conciliado con Mercado Pago"}</b></span></li>
        ${s.client ? `<li>${icon("check")}<span><b>+${pts} puntos</b> para ${esc(s.client.name.split(" ")[0])}</span></li>` : ""}
      </ul>
      <div class="row">
        <button class="btn" data-act="print">${icon("print")} Imprimir</button>
        <button class="btn" data-act="whatsapp">${icon("phone")} WhatsApp</button>
      </div>
      <button class="btn lg primary" data-act="new">Nueva venta <kbd style="margin-left:6px">Enter</kbd></button>
      <p class="muted" style="font-size:12px;margin:0">o tocá cualquier producto para empezar la siguiente</p>
    </div>`;
  renderMbar();
}

function resetSale() {
  S.cart = []; S.client = null; S.clientQuery = ""; S.pay = "qr"; S.received = null; S.facturaA = false; S.cuit = ""; S.phase = "cart"; S.config = null; S.ticketOpen = false;
  renderCatalog(); renderTicket();
  const pos = $("#pos"); if (pos) pos.classList.remove("ticket-open");
}

/* P10 · Mobile / Point: barra fija con el total, el ticket se abre como hoja */
function renderMbar() {
  const m = $("#mbar"); if (!m) return;
  const n = count();
  m.innerHTML = n && S.phase === "cart" ? `<button class="btn primary" data-act="ticket-open"><span>${n} ${n === 1 ? "ítem" : "ítems"} · Ver ticket</span><b>${money(total())}</b></button>` : "";
}

/* =========================================================
   INICIO (Resumen)
   ========================================================= */
function renderHome(v) {
  const days = [["mi", 412], ["ju", 488], ["vi", 497], ["sá", 545], ["do", 570], ["lu", 378], ["ma", 352], ["mi", 469], ["ju", 524], ["vi", 538], ["sá", 542], ["do", 603], ["lu", 391]];
  const max = 620;
  const hourly = [0, 0, 1, 3, 5, 4, 6, 9, 12, 10, 8, 4];
  v.innerHTML = `
    <div class="page">
      <div class="hello">
        <div><h1>Buen día, Valentina</h1><p>Martes 1 de diciembre · Abriste a las 9:55 con Sofía en caja.</p></div>
        <a class="btn primary" href="#/vender">${icon("bag")} Ir al mostrador</a>
      </div>

      <!-- H1 · Primero lo que hay que resolver, ordenado por impacto en plata -->
      <section class="card" aria-labelledby="todo-h">
        <div class="card-h"><h3 id="todo-h">Para resolver hoy</h3><span class="eyebrow">3 pendientes · ordenados por impacto</span></div>
        <div class="card-b inbox" style="padding-top:8px">
          <div class="inbox-row">
            <span class="ic bad">${icon("box")}</span>
            <div class="t"><b>4 insumos no llegan al fin de semana</b><span>Maracuyá y frutillas se terminan el jueves si no pedís hoy</span></div>
            <div class="impact"><b>Pedido sugerido</b>$ 214.300 a 2 proveedores</div>
            <button class="btn primary">Armar pedido ${icon("arrow")}</button>
          </div>
          <div class="inbox-row">
            <span class="ic warn">${icon("scan")}</span>
            <div class="t"><b>2 facturas de proveedores sin cargar</b><span>Ya están en ARCA. Confirmalas y entran solas a stock, deuda y libros</span></div>
            <div class="impact"><b>$ 113.988</b>de IVA crédito</div>
            <button class="btn">Revisar</button>
          </div>
          <div class="inbox-row">
            <span class="ic warn">${icon("file")}</span>
            <div class="t"><b>2 ventas de anoche sin factura</b><span>ARCA no respondió al cobrar. La venta está registrada</span></div>
            <div class="impact"><b>$ 13.800</b>a facturar</div>
            <button class="btn">Reintentar</button>
          </div>
        </div>
      </section>

      <!-- H2 · KPIs con contexto entendible, sin abreviaturas -->
      <div class="kpis">
        <div class="card kpi"><div class="label">Vendido hoy</div>
          <div class="val">${money(S.salesToday.total)}</div>
          <div class="ctx">${S.salesToday.n ? `${S.salesToday.n} tickets` : "Todavía sin ventas · abriste hace 5 min"}</div>
          <svg class="spark" viewBox="0 0 120 36" preserveAspectRatio="none" aria-label="Ventas por hora del martes pasado">
            <polyline fill="none" stroke="var(--muted-2)" stroke-dasharray="3 3" stroke-width="1.5" points="${hourly.map((h, i) => `${i * 11},${34 - h * 2.6}`).join(" ")}"/>
          </svg>
          <div class="ctx">Línea punteada: el martes pasado, que cerró en $ 352.000</div>
        </div>
        <div class="card kpi"><div class="label">Efectivo en caja</div>
          <div class="val">${money(S.cashInDrawer)}</div><div class="ctx">Fondo inicial. Lo digital se concilia solo.</div></div>
        <div class="card kpi"><div class="label">Noviembre cerró en</div>
          <div class="val">$ 13.912.400</div><div class="ctx"><span class="delta up">▲ 8,4%</span> vs. octubre · margen bruto 71%</div></div>
        <div class="card kpi"><div class="label">Deuda con proveedores</div>
          <div class="val">$ 5.398.263</div><div class="ctx">Nada vencido · próximo vence el 10/12</div></div>
      </div>

      <div class="two">
        <section class="card">
          <div class="card-h"><h3>Ventas de las últimas dos semanas</h3>
            <div class="legend"><span><i style="background:var(--card-3)"></i>Día cerrado</span><span><i style="background:var(--violet)"></i>Hoy</span></div></div>
          <div class="card-b">
            <div class="bars" role="img" aria-label="Ventas diarias de las últimas dos semanas, en miles de pesos">
              ${days.map(([d, n]) => `<div class="b" title="${money(n * 1000)}"><i style="height:${(n / max) * 100}%"></i><span>${d}</span></div>`).join("")}
              <div class="b today" title="Hoy en curso"><i style="height:${Math.max(1, (S.salesToday.total / 1000 / max) * 100)}%"></i><span><b style="color:var(--fg)">hoy</b></span></div>
            </div>
          </div>
        </section>
        <section class="card">
          <div class="card-h"><h3>Diciembre, recién empieza</h3><span class="eyebrow">Día 1 de 31</span></div>
          <div class="card-b" style="display:flex;flex-direction:column;gap:12px">
            <!-- H3 · No mostramos un resultado de -$1.650.000 en rojo el día 1: es el alquiler, no una pérdida -->
            <div class="note">${icon("info")}<span>El alquiler de diciembre ($ 1.650.000) ya está cargado. Para cubrirlo necesitás vender unos <b style="color:var(--fg)">$ 2.320.000</b> con tu margen actual: <b style="color:var(--fg)">5 días</b> de un mes normal.</span></div>
            <div class="month">
              <div><small>Ventas</small><b>${money(S.salesToday.total)}</b></div>
              <div><small>Gastos fijos</small><b>$ 1.650.000</b></div>
              <div><small>Proyección del mes</small><b>$ 14,2 M</b></div>
            </div>
            <a class="link" href="#/contabilidad">Ver estado de resultados ${icon("arrow")}</a>
          </div>
        </section>
      </div>

      <div class="three">
        <section class="card"><div class="card-h"><h3>Lo más vendido</h3><span class="eyebrow">Noviembre</span></div>
          <div class="card-b meter">
            ${[["Vaso mediano", 38], ["Vaso chico", 24], ["Pote ½ kg", 16], ["Vaso grande", 14], ["Pote ¼ kg", 8]].map(([n, p]) => `<div class="meter-row"><span>${n}</span><span class="track"><i style="width:${p * 2.4}%"></i></span><b>${p}%</b></div>`).join("")}
          </div></section>
        <section class="card"><div class="card-h"><h3>Sabores</h3><span class="eyebrow">Noviembre</span></div>
          <div class="card-b meter">
            ${[["Natural", 41, "#f4f4f5"], ["Frutilla", 27, "#f472b6"], ["Chocolate", 19, "#92603b"], ["Maracuyá", 13, "#facc15"]].map(([n, p, c]) => `<div class="meter-row"><span><span class="sw" style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${c};margin-right:6px"></span>${n}</span><span class="track"><i style="width:${p * 2}%"></i></span><b>${p}%</b></div>`).join("")}
          </div></section>
        <section class="card"><div class="card-h"><h3>Cobros de hoy</h3><a class="link" href="#/caja">Caja</a></div>
          <div class="card-b">${S.salesToday.n ? `<div class="meter">${Object.entries(S.salesToday.byPay).map(([k, v]) => `<div class="meter-row"><span>${PAY_LABEL[k]}</span><span class="track"><i style="width:${(v / S.salesToday.total) * 100}%"></i></span><b>${money(v)}</b></div>`).join("")}</div>` :
            `<div class="empty-mini">Cuando entre la primera venta vas a ver acá cómo te pagan.<br><br><a class="link" href="#/vender">Ir al mostrador ${icon("arrow")}</a></div>`}</div></section>
      </div>
    </div>`;
}

/* =========================================================
   CAJA · cierre guiado
   ========================================================= */
const DENOMS = [20000, 10000, 2000, 1000, 500, 200, 100, 50];
const counted = Object.fromEntries(DENOMS.map((d) => [d, 0]));
function renderCaja(v) {
  const expected = S.cashInDrawer;
  const sum = DENOMS.reduce((a, d) => a + d * counted[d], 0);
  const diff = sum - expected;
  v.innerHTML = `
    <div class="page" style="max-width:980px">
      <div class="hello">
        <div><h1>Cerrar la caja</h1><p>Abierta a las 9:55 por Sofía. Solo contás el efectivo: lo digital ya está conciliado.</p></div>
        <div class="steps"><span class="on"><i>1</i>Contar</span><span class="${sum ? "on" : ""}"><i>2</i>Revisar</span><span><i>3</i>Cerrar</span></div>
      </div>
      <!-- C1 · Conteo por billete: nadie suma de cabeza -->
      <section class="card"><div class="card-h"><h3>¿Cuántos billetes hay de cada uno?</h3><button class="btn ghost" data-act="count-reset">Limpiar</button></div>
        <div class="card-b denoms">
          ${DENOMS.map((d) => `<div class="denom"><b>${money(d)}</b>
            <div class="qty"><button data-cdec="${d}" aria-label="Menos">${icon("minus")}</button><span>${counted[d]}</span><button data-cinc="${d}" aria-label="Más">${icon("plus")}</button></div>
            <span class="sub">${money(d * counted[d])}</span></div>`).join("")}
        </div></section>
      <!-- C2 · La diferencia aparece mientras contás, con lenguaje claro -->
      <div class="result">
        <div><small>Tendría que haber</small><b>${money(expected)}</b></div>
        <div><small>Contaste</small><b>${money(sum)}</b></div>
        <div class="${!sum ? "" : diff === 0 ? "ok" : "bad"}"><small>${!sum ? "Diferencia" : diff === 0 ? "Cuadra" : diff < 0 ? "Faltan" : "Sobran"}</small><b>${sum ? money(Math.abs(diff)) : "—"}</b></div>
      </div>
      <div style="display:flex;gap:10px;justify-content:flex-end">
        <button class="btn">Registrar retiro</button>
        <button class="btn primary" ${sum ? "" : "disabled"} data-act="close-caja">${diff === 0 && sum ? "Cerrar caja" : sum ? "Cerrar con diferencia" : "Contá el efectivo para cerrar"}</button>
      </div>
      <section class="card"><div class="card-h"><h3>Cierres anteriores</h3><span class="eyebrow">2 diferencias en 14 días · $ 1.300</span></div>
        <div class="card-b" style="overflow-x:auto"><table class="table">
          <thead><tr><th>Día</th><th>Cerró</th><th class="r">Esperado</th><th class="r">Contado</th><th>Resultado</th></tr></thead>
          <tbody>
            ${[["Lun 30/11", 30201, 30201], ["Dom 29/11", 30101, 30101], ["Sáb 28/11", 30901, 30901], ["Lun 23/11", 30701, 30101], ["Mié 18/11", 30005, 29305]].map(([d, e, c]) =>
              `<tr><td>${d}</td><td>Lucía Benítez · 23:35</td><td class="r">${money(e)}</td><td class="r">${money(c)}</td><td>${e === c ? '<span class="pill ok">Cuadra</span>' : `<span class="pill bad">Faltan ${money(e - c)}</span>`}</td></tr>`).join("")}
          </tbody></table></div></section>
    </div>`;
}

/* =========================================================
   Paleta de comandos (P11) y PIN (P2)
   ========================================================= */
function openPalette() {
  const items = [
    ...Object.values(ROUTES).map((r) => ({ label: `Ir a ${r.name}`, icon: r.icon, run: () => (location.hash = "#/" + r.id) })),
    ...ALL.map((p) => ({ label: `Vender ${p.name}`, icon: "bag", hint: money(p.price), run: () => { location.hash = "#/vender"; setTimeout(() => pick(p), 50); } })),
    { label: "Registrar merma", icon: "box", run: () => toast("Abriría el registro de merma") },
    { label: "Cerrar caja", icon: "wallet", run: () => (location.hash = "#/caja") },
  ];
  const bg = document.createElement("div");
  bg.className = "palette-bg";
  bg.innerHTML = `<div class="palette" role="dialog" aria-label="Buscar"><input placeholder="Buscá una pantalla, producto o acción…" aria-label="Buscar"/><ul></ul></div>`;
  document.body.appendChild(bg);
  const inp = $("input", bg), ul = $("ul", bg);
  let sel = 0, res = items;
  const draw = () => {
    const q = norm(inp.value);
    res = items.filter((i) => norm(i.label).includes(q)).slice(0, 8);
    sel = Math.min(sel, Math.max(0, res.length - 1));
    ul.innerHTML = res.map((i, n) => `<li><button class="${n === sel ? "active" : ""}" data-i="${n}">${icon(i.icon)}${i.label}${i.hint ? `<small>${i.hint}</small>` : ""}</button></li>`).join("");
  };
  const close = () => bg.remove();
  const run = (i) => { close(); i && i.run(); };
  inp.addEventListener("input", () => { sel = 0; draw(); });
  inp.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { sel = Math.min(sel + 1, res.length - 1); draw(); e.preventDefault(); }
    if (e.key === "ArrowUp") { sel = Math.max(sel - 1, 0); draw(); e.preventDefault(); }
    if (e.key === "Enter") run(res[sel]);
    if (e.key === "Escape") close();
    e.stopPropagation();
  });
  bg.addEventListener("click", (e) => { if (e.target === bg) close(); const b = e.target.closest("[data-i]"); if (b) run(res[+b.dataset.i]); });
  draw(); inp.focus();
}

function openPin() {
  let who = S.cashier, code = "";
  const bg = document.createElement("div");
  bg.className = "pin-bg";
  const draw = () => {
    bg.innerHTML = `<div class="pin" role="dialog" aria-label="Cambiar de cajero">
      <h2>¿Quién atiende?</h2><p class="muted" style="margin:0;font-size:13px">Cada venta queda a nombre de quien cobra.</p>
      <div class="people">${PEOPLE.map((p, i) => `<button data-who="${i}" aria-pressed="${p === who}"><span class="avatar">${p.ini}</span><span>${p.name.split(" ")[0]}<br><small class="muted">${p.role}</small></span></button>`).join("")}</div>
      <div class="muted" style="font-size:13px">PIN de ${who.name.split(" ")[0]} <span style="color:var(--muted-2)">(demo: cualquier PIN)</span></div>
      <div class="dots">${[0, 1, 2, 3].map((i) => `<i class="${i < code.length ? "on" : ""}"></i>`).join("")}</div>
      <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "⌫"].map((k) => k === "" ? "<span></span>" : `<button data-k="${k}">${k}</button>`).join("")}</div>
      <button class="btn ghost" style="margin-top:12px" data-act="pin-close">Cancelar</button></div>`;
  };
  const done = () => { S.cashier = who; bg.remove(); renderShell(); toast(`Ahora cobra ${who.name.split(" ")[0]}`); };
  bg.addEventListener("click", (e) => {
    const w = e.target.closest("[data-who]"), k = e.target.closest("[data-k]");
    if (w) { who = PEOPLE[+w.dataset.who]; code = ""; draw(); }
    if (k) { code = k.dataset.k === "⌫" ? code.slice(0, -1) : (code + k.dataset.k).slice(0, 4); draw(); if (code.length === 4) setTimeout(done, 150); }
    if (e.target.closest('[data-act="pin-close"]') || e.target === bg) bg.remove();
  });
  draw(); document.body.appendChild(bg);
}

/* =========================================================
   Eventos
   ========================================================= */
function pick(p) {
  // P8 · Después de cobrar, tocar un producto ya arranca la venta siguiente (sin "Nueva venta")
  if (S.phase === "done") resetSale();
  if (p.kind === "simple") { addLine(p); renderTicket(); renderCatalog(); toast(`${p.name} agregado`); return; }
  // Se mantiene de la demo actual: Natural (41% de las ventas) viene preseleccionado en vasos
  S.config = { product: p, flavors: p.kind === "vaso" ? ["natural"] : [], tops: [] };
  renderCatalog();
}

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act],[data-prod],[data-quick],[data-flavor],[data-top],[data-inc],[data-dec],[data-edit],[data-pay],[data-recv],[data-client],[data-go],[data-cinc],[data-cdec]");
  if (!el) {
    if (S.navOpen && !e.target.closest(".side")) { S.navOpen = false; $("#app").classList.remove("nav-open"); }
    return;
  }
  const d = el.dataset;
  if (d.go) location.hash = "#/" + d.go;
  if (d.prod) pick(ALL.find((p) => p.id === d.prod));
  if (d.quick) {
    if (S.phase === "done") resetSale();
    const q = QUICK[+d.quick];
    addLine(ALL.find((p) => p.id === q.p), [q.flavor], q.tops);
    renderTicket(); toast(`${q.label} agregado`);
  }
  if (d.flavor && S.config) {
    const c = S.config, isVaso = c.product.kind === "vaso";
    if (isVaso) c.flavors = [d.flavor];
    else if (c.flavors.includes(d.flavor)) c.flavors = c.flavors.filter((x) => x !== d.flavor);
    else if (c.flavors.length < c.product.maxFlavors) c.flavors.push(d.flavor);
    else toast(`Hasta ${c.product.maxFlavors} sabores en este pote`);
    renderCatalog();
  }
  if (d.top && S.config) {
    const c = S.config;
    c.tops = c.tops.includes(d.top) ? c.tops.filter((x) => x !== d.top) : [...c.tops, d.top];
    renderCatalog();
  }
  if (d.inc) { S.cart.find((l) => l.id == d.inc).qty++; renderTicket(); }
  if (d.dec) { const l = S.cart.find((x) => x.id == d.dec); l.qty--; if (!l.qty) S.cart = S.cart.filter((x) => x !== l); renderTicket(); }
  if (d.edit) {
    const l = S.cart.find((x) => x.id == d.edit);
    S.config = { product: ALL.find((p) => p.id === l.p), flavors: [...l.flavors], tops: [...l.tops], editing: l.id };
    S.ticketOpen = false; $("#pos")?.classList.remove("ticket-open");
    renderCatalog();
  }
  if (d.pay) { S.pay = d.pay; S.received = null; renderTicket(); }
  if (d.recv) { S.received = +d.recv; renderTicket(); }
  if (d.client) { S.client = CLIENTS[+d.client]; S.clientQuery = ""; renderTicket(); }
  if (d.cinc) { counted[d.cinc]++; renderView(); }
  if (d.cdec) { counted[d.cdec] = Math.max(0, counted[d.cdec] - 1); renderView(); }

  switch (d.act) {
    case "palette": openPalette(); break;
    case "pin": openPin(); break;
    case "nav": S.navOpen = !S.navOpen; $("#app").classList.toggle("nav-open", S.navOpen); e.stopPropagation(); break;
    case "cfg-cancel": S.config = null; renderCatalog(); break;
    case "cfg-add": {
      const c = S.config; if (!c.flavors.length) break;
      addLine(c.product, c.flavors, c.tops, c.editing);
      S.config = null; renderCatalog(); renderTicket(); toast(c.editing ? "Cambios guardados" : `${c.product.name} agregado`);
      break;
    }
    case "clear": S.cart = []; renderTicket(); break;
    case "client-clear": S.client = null; renderTicket(); break;
    case "client-new": S.client = { name: S.clientQuery.trim(), phone: "Sin teléfono", vip: false, pts: 0 }; S.clientQuery = ""; renderTicket(); toast("Cliente creado"); break;
    case "charge": charge(); break;
    case "qr-cancel": S.phase = "cart"; renderTicket(); break;
    case "new": resetSale(); break;
    case "repeat": S.lastSale.cart.forEach((l) => S.cart.push({ ...l, id: ++uid })); renderTicket(); toast("Pedido anterior repetido"); break;
    case "print": toast("Enviado a la comandera"); break;
    case "whatsapp": toast(S.lastSale?.client ? `Ticket enviado a ${S.lastSale.client.phone}` : "Pedí el número para enviar el ticket"); break;
    case "ticket-open": S.ticketOpen = true; $("#pos").classList.add("ticket-open"); break;
    case "ticket-close": S.ticketOpen = false; $("#pos").classList.remove("ticket-open"); break;
    case "count-reset": DENOMS.forEach((x) => (counted[x] = 0)); renderView(); break;
    case "close-caja": toast("Caja cerrada · asiento generado en el libro diario"); break;
  }
});

document.addEventListener("input", (e) => {
  if (e.target.id === "clientInput") { S.clientQuery = e.target.value; renderSuggest(); }
  if (e.target.id === "cuit") S.cuit = e.target.value;
});
document.addEventListener("change", (e) => {
  if (e.target.id === "facA") { S.facturaA = e.target.checked; renderTicket(); if (S.facturaA) $("#cuit")?.focus(); }
});

// P12 · Atajos de teclado para el mostrador con compu + comandera
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openPalette(); return; }
  if (route() !== "vender" || document.querySelector(".palette-bg,.pin-bg")) return;
  const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName);
  if (typing) {
    if (e.target.id === "clientInput") {
      if (e.key === "Enter") { const f = $("#suggest [data-client]"); if (f) f.click(); e.preventDefault(); }
      if (e.key === "Escape") { e.target.blur(); S.clientQuery = ""; renderSuggest(); }
    }
    return;
  }
  if (e.key === "Escape") { if (S.config) { S.config = null; renderCatalog(); } return; }
  if (e.key === "Enter") {
    e.preventDefault();
    if (S.config) $('[data-act="cfg-add"]')?.click();
    else if (S.phase === "done") resetSale();
    else charge();
    return;
  }
  if (e.key === "/") { e.preventDefault(); $("#clientInput")?.focus(); return; }
  if (/^[1-9]$/.test(e.key) && !S.config) { const p = ALL[+e.key - 1]; if (p) pick(p); }
});

window.addEventListener("hashchange", () => { S.navOpen = false; renderShell(); });
renderShell();
