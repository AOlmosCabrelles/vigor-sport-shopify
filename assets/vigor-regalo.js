// Vigor Sport Nutrition · regalo automático (por ejemplo, el shaker gratis desde 70 €).
//
// El regalo se configura en el admin (Contenido → Metaobjetos → Regalo) y la tarea "Regalo" del
// repositorio de gestión crea su descuento automático de Shopify. Este código solo mueve el carrito:
// - Si los productos del carrito (sin contar el regalo) llegan al importe mínimo, añade una unidad
//   del regalo, marcada con la propiedad oculta "_regalo", del color que eligió el cliente o, si
//   no eligió, del que tiene más stock.
// - Si el carrito baja del mínimo, lo quita. Si hay más de una unidad, deja una.
// - Los botones de color del carrito (snippet vigor-regalo) cambian el color.
// - Quien decide si sale gratis es Shopify: si el regalo no sale a 0 € (por ejemplo, porque el
//   descuento aún no existe), se quita y no se vuelve a añadir hasta que cambie el carrito.
import { CartLinesUpdateEvent, StandardEvents } from '@shopify/events';

const datos = document.getElementById('vigor-regalo-datos');
const config = datos ? JSON.parse(datos.textContent) : null;

const FUENTE = 'vigor-regalo';
const CLAVE_COLOR = 'vigor-regalo-color';
const CLAVE_NO_GRATIS = 'vigor-regalo-no-gratis';

/** sessionStorage sin romper si el navegador lo bloquea. */
const memoria = {
  leer(clave) {
    try {
      return sessionStorage.getItem(clave);
    } catch {
      return null;
    }
  },
  guardar(clave, valor) {
    try {
      if (valor == null) sessionStorage.removeItem(clave);
      else sessionStorage.setItem(clave, String(valor));
    } catch {
      /* sin memoria: se elige el color por defecto */
    }
  },
};

const rutas = () => {
  const r = window.Theme?.routes ?? {};
  const raiz = window.Shopify?.routes?.root ?? '/';
  return {
    carrito: `${r.cart_url ?? `${raiz}cart`}.js`,
    añadir: `${r.cart_add_url ?? `${raiz}cart/add`}.js`,
    cambiar: `${r.cart_change_url ?? `${raiz}cart/change`}.js`,
  };
};

async function pedir(url, cuerpo) {
  const respuesta = await fetch(url, {
    method: cuerpo ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'same-origin',
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  if (!respuesta.ok) throw new Error(`Carrito: ${respuesta.status}`);
  return respuesta.json();
}

const leerCarrito = () => pedir(rutas().carrito);
const cambiarLinea = (clave, cantidad) => pedir(rutas().cambiar, { id: clave, quantity: cantidad });
const añadirRegalo = (variante) =>
  pedir(rutas().añadir, { items: [{ id: variante, quantity: 1, properties: { _regalo: '1' } }] });

const marcado = (linea) => Boolean(linea.properties?._regalo);
const esRegalo = (linea) => marcado(linea) && linea.product_id === config.producto;
/** Lo que cuenta para el mínimo: todo menos el producto que se regala. */
const subtotal = (carrito) =>
  carrito.items.filter((l) => l.product_id !== config.producto).reduce((t, l) => t + l.final_line_price, 0);

/** Color del regalo: el elegido si está disponible; si no, el de más stock. */
function varianteElegida() {
  const disponibles = (config.variantes ?? []).filter((v) => v.disponible);
  const elegida = disponibles.find((v) => String(v.id) === memoria.leer(CLAVE_COLOR));
  return elegida ?? disponibles[0] ?? null; // vienen ordenadas por stock
}

/** Avisa al tema (carrito lateral, página del carrito, icono) de que el carrito ha cambiado. */
function avisarAlTema(carrito, lineas) {
  const { promise, resolve } = CartLinesUpdateEvent.createPromise();
  document.dispatchEvent(
    new CartLinesUpdateEvent({
      action: 'update', // "update" no abre el carrito lateral
      context: 'cart',
      lines: lineas.length ? lineas : [{ id: String(carrito.items[0]?.key ?? 'regalo'), quantity: 0 }],
      promise,
    })
  );
  resolve({
    cart: CartLinesUpdateEvent.createCartFromAjaxResponse(carrito),
    detail: { source: FUENTE, items: carrito.items, itemCount: carrito.item_count, didError: false },
  });
}

/** Pone el carrito como debe estar. Devuelve true si cambió algo. */
async function ajustar(carrito, colorNuevo = null) {
  const lineas = [];
  // Regalos de antes (el regalo se desactivó o cambió de producto): fuera siempre.
  for (const viejo of carrito.items.filter((l) => marcado(l) && !esRegalo(l))) {
    await cambiarLinea(viejo.key, 0);
    lineas.push({ id: viejo.key, quantity: 0 });
  }
  const regalos = carrito.items.filter(esRegalo);
  const comprados = carrito.items.filter((l) => l.product_id === config.producto && !l.properties?._regalo);
  const total = subtotal(carrito);
  const variante = varianteElegida();
  const llega = Boolean(config.producto && variante && total >= config.umbral);

  // Shopify ya dijo una vez que con este carrito no sale gratis: no insistir.
  const noGratis = memoria.leer(CLAVE_NO_GRATIS) === String(total);

  if (!llega || noGratis || comprados.length) {
    // Si el cliente compra el mismo producto, Shopify le descuenta una unidad: no hace falta añadirlo.
    for (const r of regalos) {
      await cambiarLinea(r.key, 0);
      lineas.push({ id: r.key, quantity: 0 });
    }
  } else {
    let [primero, ...sobran] = regalos;
    for (const r of sobran) {
      await cambiarLinea(r.key, 0);
      lineas.push({ id: r.key, quantity: 0 });
    }
    if (primero && colorNuevo && primero.variant_id !== variante.id) {
      await cambiarLinea(primero.key, 0);
      lineas.push({ id: primero.key, quantity: 0 });
      primero = null;
    }
    if (!primero) {
      await añadirRegalo(variante.id);
      lineas.push({ id: String(variante.id), quantity: 1 });
    } else if (primero.quantity !== 1) {
      await cambiarLinea(primero.key, 1);
      lineas.push({ id: primero.key, quantity: 1 });
    }
  }

  if (!lineas.length && !carrito.items.some((l) => marcado(l) && l.final_line_price > 0)) return false;

  // Comprobación final: el regalo debe salir a 0 €. Si no, fuera.
  let nuevo = await leerCarrito();
  const cobrado = nuevo.items.filter((l) => marcado(l) && l.final_line_price > 0);
  if (cobrado.length) {
    for (const r of cobrado) await cambiarLinea(r.key, 0);
    memoria.guardar(CLAVE_NO_GRATIS, subtotal(nuevo));
    nuevo = await leerCarrito();
    lineas.push(...cobrado.map((r) => ({ id: r.key, quantity: 0 })));
  }
  avisarAlTema(nuevo, lineas);
  return true;
}

// Una sola revisión a la vez; si llegan cambios mientras tanto, se repasa al final.
let enMarcha = null;
let otraVez = false;
async function revisar(colorNuevo = null) {
  if (enMarcha) {
    otraVez = true;
    return enMarcha;
  }
  enMarcha = (async () => {
    try {
      do {
        otraVez = false;
        const carrito = await leerCarrito();
        // Si el carrito cambia, Shopify puede volver a decidir: se olvida el "no sale gratis".
        if (memoria.leer(CLAVE_NO_GRATIS) !== String(subtotal(carrito))) memoria.guardar(CLAVE_NO_GRATIS, null);
        await ajustar(carrito, colorNuevo);
        colorNuevo = null;
      } while (otraVez);
    } catch (error) {
      console.warn('[vigor-regalo]', error);
    } finally {
      enMarcha = null;
      document.querySelectorAll('[data-vigor-regalo].is-cambiando').forEach((el) => el.classList.remove('is-cambiando'));
    }
  })();
  return enMarcha;
}

if (config) {
  // Cualquier cambio del carrito que no venga de aquí → revisar.
  document.addEventListener(StandardEvents.cartLinesUpdate, (evento) => {
    evento.promise
      ?.then(({ detail }) => {
        if (detail?.source !== FUENTE && !detail?.didError) revisar();
      })
      .catch(() => {});
  });

  // Botones de color del carrito.
  document.addEventListener('click', (evento) => {
    const boton = evento.target.closest?.('[data-vigor-regalo-color]');
    if (!boton || boton.disabled) return;
    evento.preventDefault();
    memoria.guardar(CLAVE_COLOR, boton.dataset.vigorRegaloColor);
    boton.closest('[data-vigor-regalo]')?.classList.add('is-cambiando');
    revisar(true);
  });

  // Al cargar la página (por ejemplo, tras añadir un pack sin JavaScript o volver atrás).
  if (config.articulos > 0) revisar();
  window.addEventListener('pageshow', (evento) => {
    if (evento.persisted) revisar();
  });
}
