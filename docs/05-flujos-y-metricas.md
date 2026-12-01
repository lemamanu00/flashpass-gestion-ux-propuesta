# 05 · Flujos y métricas

## 1. Toques por venta

Contados en la demo actual y en el prototipo, en escritorio, haciendo la venta completa hasta poder empezar la siguiente. “Toque” = click o tap. No se cuenta la espera del pago QR (es igual en ambos).

### Caso A · El combo más pedido (Vaso mediano natural, granola + banana) con QR

| # | Demo actual | Propuesta |
|---|---|---|
| 1 | Vaso mediano (abre modal, Natural ya elegido) | **Combo “Mediano natural”** (entra al ticket armado) |
| 2 | Granola | **Cobrar $ 7.900 · QR** (QR ya elegido) |
| 3 | Banana | — *el pago entra solo; el próximo toque en un producto ya es la venta siguiente* |
| 4 | Agregar · $ 7.900 | |
| 5 | Cobrar (abre modal) | |
| 6 | QR Mercado Pago | |
| 7 | Mostrar QR | |
| 8 | Nueva venta | |
| **Total** | **8** | **2** |

### Caso B · Vaso armado que no es combo (Vaso mediano frutilla, granola + banana) con QR

| # | Demo actual | Propuesta |
|---|---|---|
| 1 | Vaso mediano | Vaso mediano (abre el panel, el ticket sigue visible) |
| 2 | Frutilla | Frutilla |
| 3 | Granola | Granola |
| 4 | Banana | Banana |
| 5 | Agregar | Agregar al ticket · $ 7.900 |
| 6 | Cobrar | Cobrar $ 7.900 · QR |
| 7 | QR Mercado Pago | — |
| 8 | Mostrar QR | — |
| 9 | Nueva venta | — |
| **Total** | **9** | **6** |

Con teclado: `2`, click en Frutilla, Granola, Banana, `Enter`, `Enter`.

### Caso C · Agua mineral en efectivo, paga con $ 5.000

| # | Demo actual | Propuesta |
|---|---|---|
| 1 | Pestaña Bebidas | Agua mineral (entra directo) |
| 2 | Agua mineral | Efectivo |
| 3 | Cobrar | $ 5.000 (aparece “Vuelto $ 2.800”) |
| 4 | Efectivo | Cobrar $ 2.200 · Efectivo |
| 5 | Tocar “Paga con” y **tipear 5000** | — |
| 6 | Confirmar cobro | — |
| 7 | Nueva venta | — |
| **Total** | **7 + tipeo** | **4** |

*Se asume que en la demo actual el agua entra directo al ticket al tocarla y que la pestaña activa era Vasos.*

### Caso D · Identificar a una clienta frecuente

| Demo actual | Propuesta |
|---|---|
| Abrir el select y scrollear hasta “Camila Álvarez” entre 48 nombres (orden alfabético, con homónimos) | Escribir `cami` (o `6183`) → `Enter` |

### Proyección

Con los datos de la demo (días de $ 350.000 a $ 600.000 y ticket promedio cercano a $ 8.000), el local hace entre **45 y 75 tickets por día**. Ahorrar **3 a 6 toques por ticket** son **135 a 450 toques menos por día** en la caja, concentrados en las horas pico, que es cuando más se nota.

---

## 2. Flujo de venta, antes y después

```
DEMO ACTUAL
┌─────────┐  ┌──────────────┐  ┌────────┐  ┌──────────────┐  ┌──────────┐  ┌──────────────┐
│ Catálogo│→ │ MODAL armado │→ │ Ticket │→ │ MODAL cobro  │→ │ MODAL QR │→ │ MODAL venta  │→ (Nueva venta)
│ (tabs)  │  │ tapa ticket  │  │        │  │ sin default  │  │          │  │ registrada   │
└─────────┘  └──────────────┘  └────────┘  └──────────────┘  └──────────┘  └──────────────┘

PROPUESTA
┌──────────────────────────────────────┬─────────────────────────────┐
│ Catálogo completo + Lo más pedido    │ Ticket                      │
│   ↓ (vaso o pote)                    │  líneas                     │
│ Panel de armado (en el mismo lugar)  │  cliente (búsqueda)         │
│                                      │  pago (QR preseleccionado)  │
│                                      │  [ Cobrar $ X · Medio ]     │
│                                      │   ↓                         │
│                                      │  esperando QR / cobrado ✓   │
└──────────────────────────────────────┴─────────────────────────────┘
          tocar un producto = empieza la venta siguiente
```

Cero modales en el camino principal. Las únicas capas que se superponen son el PIN (cambio de persona) y el buscador global, que no forman parte de una venta.

---

## 3. Cómo medir si funciona

Propuesta de métricas para validar con locales reales antes de lanzar a todos.

| Métrica | Cómo se mide | Qué esperamos |
|---|---|---|
| **Tiempo por ticket** | Desde el primer toque de un producto hasta “Cobrado”, sin contar la espera de pago | Baja de 30% o más |
| **Toques por ticket** | Eventos de UI por venta | Mediana ≤ 4 |
| **Uso de “Lo más pedido”** | % de líneas que entran por combo | > 35% de las líneas de vaso |
| **Ventas identificadas** | % de tickets con cliente | De 28% (hoy) a 40% |
| **Toppings extra cobrados** | Extras / vasos | Se mantiene o sube (el aviso previo no debería bajar ventas) |
| **Reclamos por precio en caja** | Ediciones o anulaciones de líneas inmediatamente después de cobrar | Baja |
| **Diferencias de caja** | Cierres con diferencia / cierres | Baja (conteo por billete) |
| **Tiempo hasta la primera acción en Resumen** | Desde que abre Resumen hasta que toca un botón de “Para resolver” | < 20 s |

### Plan de prueba sugerido

1. **Prueba de pasillo (1 día):** 5 personas que nunca usaron el sistema, una consigna por caso (A, B, C, D). Medir tiempo y errores en la demo actual y en el prototipo, alternando el orden.
2. **Piloto (2 semanas):** 2 locales con la nueva pantalla de Vender detrás de un flag. Comparar las métricas contra las 2 semanas anteriores del mismo local.
3. **Decisión:** si tiempo por ticket y diferencias de caja mejoran sin bajar extras cobrados, se libera para todos.

➡️ Siguiente: [06 · Ejercicio para el equipo](06-ejercicio-para-el-equipo.md)
