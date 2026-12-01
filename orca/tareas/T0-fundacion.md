# T0 · Fundación del prototipo de caja

**Depende de:** nada · **Bloquea a:** T1–T4 · **Modelo:** Sonnet, esfuerzo alto (es la base de todos: un error acá se paga cuatro veces) · **Al terminar:** punto de decisión, la persona revisa antes de seguir.

Leé [AGENTS.md](../../AGENTS.md), `docs/caja/02-contrato.md` completo y de la especificación §0–§2 y §5. El resto de los flujos solo para saber qué acciones necesita el store: no hace falta leerlos en detalle.

## Entregar en `prototipo-caja/`

1. **`caja.html` y `cliente.html`** que cargan `js/app.js` con un parámetro de pantalla, más `index.html` con dos botones: *Abrir pantalla del cajero* y *Abrir pantalla del cliente* (cada una en ventana nueva) y cómo ponerlas en dos monitores.
2. **`css/base.css`** que importa los tokens de `../prototipo/styles.css` (sin duplicarlos) y define el layout del mostrador: cabecera (§2 de la especificación) + 3 columnas *Catálogo | Armado/Cobro | Ticket*. Contenedores vacíos con `id` estables donde montan los módulos.
3. **`js/contrato.js`**: los tipos de `02-contrato.md` como JSDoc + constantes (estados, medios, tipos de evento).
4. **`js/datos.js`**: datos del piloto.
   - Productos: Vaso chico $ 5.900 (2 toppings incluidos), mediano $ 7.900 (3), grande $ 9.900 (4); bebidas (Agua sin gas $ 1.800, Agua con gas $ 1.800, Limonada $ 3.200).
   - Grupos: Base (Yogur, Sorbet, Mixto), Sabor de sorbet (activo: Mango; inactivos: Frutos rojos, Limón — para probar 1 vs varios), Toppings (Granola, Arándanos, Banana, Frutillas, Coco rallado, Chips de chocolate, Dulce de leche, Crema de avellanas, Miel, Almendras) con extra $ 1.200.
   - Insumos con cantidades y mínimos que generen al menos 1 *bajo mínimo* y 1 en 0 (Frutillas).
   - Personas: Sofía Herrera (personal, PIN 4821), Martín Díaz (personal, 5307), Lucía Benítez (encargada, 9164), Tomás Acosta (personal, 2648). Anotar los PIN en `prototipo-caja/README.md`, no en la interfaz.
   - Config de caja con los valores por defecto del contrato. Promos para C-01.
5. **`js/estado.js`**: store único (get, suscribir, acciones) persistido en `localStorage`, con **todas** las acciones que necesitan los flujos F-01 a F-21 (agregar/editar/cerrar ítem con cálculo de incluidos y extras según R-08, poner en espera, tomar pedido, pagos, facturación simulada con opción de forzar “ARCA no responde”, sesión de caja, movimientos, arqueos, fichadas, novedades de stock, auditoría R-19, bloqueo). Incluí un panel de **simulación** oculto (tecla `F2` o 5 toques en el logo) para forzar: pago rechazado, ARCA caído, impresora sin papel, sin internet.
6. **`js/canal.js`**: `BroadcastChannel("flashpass-caja")` con `emitir(evento)` y `escuchar(fn)`, más el handshake `sync` (§3 del contrato).
7. **`js/formato.js`**: plata, decimales, fechas y horas es-AR.
8. **`js/componentes/`**: `tecladoNumerico` (con `00`, borrar, modo PIN oculto, modo monto, modo CUIT), `boton`, `hoja`, `aviso`, `autorizarEncargado` (S-11), `conteoBilletes` (grilla de denominaciones con − / + que usa el teclado).
9. **`js/modulos/<modulo>/index.js`** de los seis módulos (pin, turno, armado, stock, cobro, cliente) con un `montar()` que solo pinta “Pendiente: T<n>”, y `app.js` que los monta. Así cada worker solo llena su carpeta y no hay conflictos al integrar.
10. **`prototipo-caja/README.md`**: cómo levantarlo, los PIN de prueba y cómo forzar errores.

## Hecho cuando

- `python3 -m http.server -d prototipo-caja 8080` levanta las dos pantallas y se ve el esqueleto con la estética de la v1.
- Desde la consola, `store.acciones` permite armar un pedido completo y la ventana del cliente recibe los eventos.
- Commit `T0: fundación del prototipo de caja`.
