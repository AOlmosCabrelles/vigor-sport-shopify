# Contexto del proyecto (para retomar el trabajo)

Resumen del estado, las decisiones tomadas y lo aprendido. Pensado para una sesión nueva de Claude
o para otro mantenedor: **leer esto primero**, luego el `README.md` de cada rama.

*Última actualización: 20/12/2026.*

---

## 1. Qué es

Tienda Shopify de suplementación deportiva para una **marca ficticia, "Vigor Sport Nutrition"**
(simulacro de proyecto real). **Sin apps de terceros**: Shopify estándar, un tema propio y, desde el
13/11/2026, apps propias **sin servidor** (ver 5 bis).

- **Tienda de pruebas:** `vigor-sport-dev.myshopify.com` (tienda de desarrollo).
- **Repositorio:** GitHub `AOlmosCabrelles/vigor-sport-shopify` (público; antes `pruebaShopify`, renombrado el 13/11/2026). Preparado para transferirse
  a otro propietario (`docs/TRANSFERENCIA.md`).
- **Idioma de trabajo:** español (textos, commits, documentación).

## 2. Estructura

| Rama | Contenido |
|---|---|
| `main` | `tienda/` (`catalogo.mjs`, `csv/`, `scripts/`, `imagenes/`) y `docs/` (`CONTEXTO.md`, `GUIA-TIENDA.md`, `TRANSFERENCIA.md`) |
| `tema-horizon` | El tema: **Horizon 4.5.0** de Shopify adaptado. Conectado a la tienda con la integración de GitHub (sincroniza en los dos sentidos) |

Shopify exige el tema en la raíz de la rama conectada: por eso son dos ramas (decisión confirmada
por el propietario; no unificar).

## 3. Decisiones tomadas (y por qué)

| Decisión | Motivo |
|---|---|
| **Sin apps de terceros.** La app "Vigor Manager" (React Router, con servidor) se creó al principio y **se eliminó**. Desde el 13/11/2026 se permiten apps propias **sin servidor** (ver 5 bis) | El propietario quiere la web sin dependencias ni costes de alojamiento. El código de Vigor Manager sigue en el historial de git |
| **Estilo "agresivo"**: modo oscuro `#0B0B0B`, acento rojo fuego `#FF3D00`, títulos en **Anton** (OFL, en `assets/vigor-anton.woff2`), esquinas rectas, cortes diagonales, cinta animada | Petición expresa: aspecto de web de suplementación |
| **Colecciones automáticas por etiqueta** `cat-proteinas`, `cat-rendimiento`, `cat-recuperacion`, `cat-salud`, `cat-snacks`, `cat-accesorios` | Sin tildes ni mayúsculas para evitar errores al escribir la condición. Identificadores (handles) de colección: `proteinas`, `rendimiento`… (el tema los usa para colores e imágenes) |
| **Fotos de producto = ilustraciones de envases Vigor** (generadas por script, fondo oscuro) + **segunda foto de ambiente** real de banco de imágenes | No hay producto real; no usar fotos de otras marcas (ni quitándoles el logo: se rechazó por legal y calidad) |
| **Fotos reales de banco de imágenes** (Openverse: CC0, CC BY, CC BY-SA) en banner, categorías, cabeceras de colección y "Sobre nosotros", retocadas con el estilo de la marca | Aspecto profesional. **CC BY obliga a citar al autor**: créditos en desplegable del pie (`snippets/vigor-creditos-imagenes.liquid`) |
| **Shopify manda en los productos** una vez la tienda está en marcha. El CSV es carga inicial, no sincronización | Reimportar el CSV completo pisaría precios, textos y **stock** |
| **Sin usuario fijado en el código**: `tienda/scripts/lib/repo.mjs` detecta el repositorio del remoto git | Facilitar la transferencia a otro mantenedor |

## 4. Qué tiene el tema (`tema-horizon`)

Secciones propias `sections/vigor-*.liquid`, estilos en `assets/vigor.css`, variables en
`snippets/vigor-variables.liquid`:
banner, cinta, beneficios, categorías, "¿Cuál es tu objetivo?", **cuestionario "Encuentra tu
suplemento"**, "Tu día con Vigor", imagen y texto, calculadora de proteína, FAQ, newsletter,
cabecera de colección (foto de fondo), página de categorías (`/collections`), **página Herramientas**
(`templates/page.herramientas.json`, desde el 14/11/2026: cuestionario + calculadoras de proteína,
creatina, calorías y macros, hidratación y cafeína + Tu día + dudas), pie propio con
créditos, **sección Packs** (`vigor-packs` + snippet `vigor-pack`, desde el 20/12/2026: lee los
metaobjetos `pack` del admin; cada pack es un producto "Pack …" (bundle de Shopify con el descuento
ya en el precio) que crea una tarea del repositorio privado, y la tarjeta añade al carrito la
variante elegida; sin productos-pack la sección no se ve), **barra de envío gratis en el carrito** (importe en *Configuración del tema → Vigor · Tienda*).

Archivos **originales de Horizon modificados** (revisar si se actualiza Horizon): lista en el
README de la rama `tema-horizon`.

## 5. Qué hay en `main`

- `tienda/catalogo.mjs`: **fuente única** del catálogo (21 productos, 41 variantes).
- `npm run csv` → en `tienda/csv/`: `productos-vigor.csv` (completo), `productos-vigor-imagenes.csv`
  (solo fotos) e `inventario-vigor.csv` (stock de ejemplo).
- `tienda/scripts/generar-csv.mjs`: opciones `--solo`, `--sin-stock`, `--solo-imagenes`, `--desde-shopify`.
- `node tienda/scripts/generar-inventario.mjs [--ubicacion "..."]` → `inventario-vigor.csv` (stock de ejemplo para
  *Inventario → Importar*).
- `npm run sincronizar -- export.csv`: lee una **exportación de Shopify** → copia + `INFORME.md`
  (errores, cambios, stock bajo).
- `npm run imagenes`: fotos de producto; usa fotos reales de `tienda/imagenes/recortes/` si existen
  (ahora hay **2 fotos de EJEMPLO** ahí, marcadas en su README).
- `npm run fotos-banco`: retoque de fotos de banco + créditos (`tienda/imagenes/banco/`).
- `npm run validar-tema -- <carpeta-tema>` (`tienda/scripts/validar-ajustes-tema.py`): valida ajustes del tema.
- GitHub Actions: comprueba que los CSV están al día con el catálogo.

## 5 bis. Gestión interna: repositorio privado `vigor-sport-gestion` (desde el 13/11/2026)

Se permiten **apps propias sin servidor** (Shopify Functions + tareas con GitHub Actions). Todo lo que
toca credenciales o datos del negocio vive en el repositorio **privado**
`AOlmosCabrelles/vigor-sport-gestion` (diseño, decisiones y estado en su `docs/CONTEXTO.md`):
informe diario de stock, lotes y caducidad (solo para el vendedor), y la tarea que crea los
productos-pack.

Estado al 14/11/2026 (detalle en el `docs/CONTEXTO.md` privado): app propia, informe diario,
lotes con fecha de consumo preferente, lote de cada pedido (sale en el albarán) y salidas manuales
**funcionando en la tienda**. Packs (20/12/2026): rehechos como productos-pack (la regla de
descuento propia necesita Shopify Plus); **en marcha en la tienda** (pedido de prueba
correcto). **Regalo automático** (20/12/2026): hecho, por poner en marcha en la tienda.

Lo que se hace en **este** repositorio (rama `tema-horizon`): la sección "Packs" del tema y el
**regalo automático** en el carrito (`snippets/vigor-regalo*.liquid` + `assets/vigor-regalo.js`: barra
"Te faltan X €", añade o quita el shaker y botones de color). Ambos hechos. El regalo se configura en
el admin (*Contenido → Metaobjetos → Regalo*) y su descuento lo crea la tarea Regalo del repositorio
privado.
**Nunca copiar aquí datos del repositorio privado.**

## 6. Pendiente (lo hace el propietario en Shopify)

- [ ] **Idioma predeterminado de la tienda → Español** (*Configuración → Idiomas*). La tienda parece
      estar en inglés: por eso salían "Home/Catalog/Contact" y etiquetas en inglés. Textos sueltos
      restantes: app gratuita **Translate & Adapt**
- [ ] Comprobar que el pie muestra **"Créditos de imágenes"** (si no, revisar errores de
      sincronización del tema en *Tienda online → Temas*)
- [ ] Importar **`productos-vigor-imagenes.csv`** con *Sobrescribir* (fotos oscuras + fotos de ambiente).
      Probar antes con un producto: ver si Shopify **sustituye o añade** imágenes
- [ ] Colecciones creadas con condición por etiqueta (el propietario ya creó colecciones; confirmar
      que se rellenan)
- [ ] Menú principal: el propietario lo creó; si la cabecera no lo muestra, elegirlo en el bloque
      *Menú* de la cabecera
- [ ] **Revisar las traducciones automáticas de los nombres de producto** (visto el 14/11/2026 en
      un albarán): el cliente ve, por ejemplo, *"Mezclador Vigor 700 ml"* en vez de *Shaker* y
      *"Proteína de suero concentrada"* en vez de *Whey Protein Concentrada*. Se corrigen en
      *Configuración → Idiomas → Español → Gestionar* (o en la app Translate & Adapt)
- [x] **Crear la página "Herramientas"** (hecho, 20/12/2026) (*Contenido → Páginas*, plantilla `herramientas`, identificador
      `herramientas`) y añadirla al menú principal. Pasos en el README de `tema-horizon`
- [ ] Ajustar el email de contacto del pie (ahora `hola@vigorsport.example`) y redes sociales

## 7. Lecciones aprendidas (¡importante!)

- **Shopify rechaza en silencio los archivos JSON del tema con valores no válidos** al sincronizar
  desde GitHub (p. ej. una opción de `select` que no existe). Pasó con la barra de anuncios.
  **Siempre ejecutar `validar-ajustes-tema.py` y `shopify theme check` antes de subir** a `tema-horizon`.
- Los nombres de secciones (`"name"` del schema) tienen **máximo 25 caracteres**.
- Anton tiene un solo peso: usar `font-weight: 400` (si no, negrita falsa).
- **No reimportar el CSV completo** en una tienda con ventas (restablece el stock).
- **El CSV de productos no cambia el stock de productos que ya existen** (comprobado): para el stock,
  usar el CSV de inventario.
- Las imágenes del CSV se sirven desde `raw.githubusercontent.com`: si el repositorio pasa a privado,
  las **futuras** importaciones con imágenes fallan.
- La conexión Shopify ↔ GitHub va ligada a la **cuenta de GitHub que la autoriza**: al transferir el
  repositorio hay que reconectar el tema.
- Varios menús del admin de Shopify han cambiado de sitio: **menús y páginas** están en *Contenido*
  (o URL directa `admin.shopify.com/store/<tienda>/pages`); las **colecciones automáticas** se crean con
  *+ Agregar condición* (ya no hay selector Manual/Automatizada).
- Para no pisar cambios del editor de temas: hacer `git pull` en `tema-horizon` antes de tocarla.
- **`all_products` en Liquid no es fiable** (límite de 20 productos por página y vuelve vacío sin avisar).
  El cuestionario pide los que falten con `/products/<handle>.js` desde el navegador.

## 8. Notas para Claude (sesiones en la nube)

- Entorno de trabajo **"pruebaShopify"** (personal, de la cuenta del propietario): permite
  `api.openverse.org`, `upload.wikimedia.org`, `live.staticflickr.com`, `images.rawpixel.com`.
  Openverse da errores 504 a menudo: reintentar despacio. Flickr limita (429): descargar con
  `https://api.openverse.org/v1/images/<id>/thumb/?full_size=true&compressed=false`.
- El `fetch` de Node no usa el proxy del entorno: para llamadas HTTP usar `curl`.
- `shopify theme check`: `npx --yes @shopify/cli@5 theme check --path <tema>`.
- Antes de cada cambio de tema: validar (punto 7) y hacer vistas previas aproximadas con Playwright
  (las secciones propias se pueden maquetar fuera de Shopify con `assets/vigor.css`).
- El propietario prefiere: explicaciones paso a paso en español, sin tecnicismos innecesarios, y que
  se le pregunte cuando algo es ambiguo.
