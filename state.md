# Kipu — estado del proyecto

> Checkpoint vivo. Se actualiza con cada cambio. Última actualización: 2026-10-01 (cambios sin commit: pantalla Clientes).

## Contexto

- App móvil web para tiendas de barrio que venden a crédito (reemplaza el "cuaderno de fiado"). Proyecto académico: el alcance es estricto.
- Roles: **Admin Sistema** (solo tiendas), **Admin Negocio** (catálogo, clientes, compras a crédito, cobranza), **Cliente** (solo consulta).
- Plan aprobado: `C:\Users\Antuaneth\.claude\plans\abre-la-skill-ui-ux-crystalline-clock.md` (26 pantallas, contratos, tokens, checklist).
- **Fuera de alcance** (no agregar): e-commerce, ERP, inventario avanzado, pagos digitales (Yape/Plin), WhatsApp, comprobantes, notificaciones comerciales, login social, IA. (Registro y recuperación de contraseña: ahora los pidió el usuario.)

## Stack y cómo correrlo

- Vite 8 + React 19 + TypeScript + Tailwind v4 + React Router 7 + TanStack Query + Zustand + React Hook Form + Zod 4 + lucide-react + decimal.js + tailwind-merge.
- `npm run dev` (puerto 5173, abrir `http://localhost:5173`, no 127.0.0.1) · `npm run typecheck` · `npm run lint` · `npm test` · `npm run build`.
- Datos: capa de servicios con contratos (`src/services/contracts`) e implementación **mock** persistida en `localStorage` (`kipu-mock-db`). Para reiniciar datos: `localStorage.removeItem('kipu-mock-db')`.
- Cuentas de prueba (contraseña `kipu123`, se ingresa con DNI): `10203040` (Admin Sistema), `41526374` (Rosa: Admin Negocio de Bodega Doña Rosa **y** cliente de Peluquería Estilo), `42635187` (Admin Negocio Carla, Peluquería Estilo). Todo admin tiene también cuenta de cliente → al ingresar elige rol, `45678912` (Cliente Juan Pérez: debe en Bodega Doña Rosa (en mora) y en Peluquería Estilo). Tienda Frutería El Huerto (admin `43718296`) está dada de baja.

## Estructura clave

- `src/app/` router, guards (`RequireAuth`, `RequireRole`), stores (sesión, borrador de compra), `useLogout`.
- `src/features/` por rol: `auth` (login, `intro/` bienvenida), `system-admin`, `business` (catálogo, clientes, compra, cobranza), `client`, `shared-views` (estado de cuenta, plan de pagos, compras, deuda).
- `src/shared/` `ui/` (Button, inputs, Sheet, ConfirmDialog, Toast, Chip), `components/` (Money, Rate, StatusChip, ArrowCircle, finance, KipuLogo), `layouts/` (ScreenLayout, AppBar, RoleShell, SuccessLayout), `lib/` (format, decimal, forms, cn).
- `public/`: `kipu-header.svg` (logo horizontal, usado en app), `kipu-logo.svg` (logo vertical, sin uso actual), `favicon.svg`, `intro/escena-1..4.webp`.

## Hecho (commits)

| Commit | Cambio |
|---|---|
| `9b5df94` | Frontend completo: 26 pantallas, mock, design system, guards por rol |
| `15b6ce7` | Logo del encabezado a la izquierda, enlaza al inicio del rol |
| `c100d5f` | Login rediseñado: logo centrado, card, campos con icono, "Cuentas de prueba" |
| `66cc4cd` | Regla: sin coautor de Claude en commits (`.claude/settings.json` + `CLAUDE.md`) |
| `70ac202` | Bienvenida con carrusel de 4 imágenes y card translúcida |
| `23e8a29` | Tiendas (Admin Sistema): título + contador, 3 tarjetas resumen, buscador, bloques con rubro/dirección |
| `b3fc946` | Encabezado común verde claro (`AppBar`): logo + "Cerrar sesión" con hover y confirmación Sí/No |
| `23ada06` | App inicia en la bienvenida (se quitó el splash del logo); login con flecha ← a bienvenida; logo 84 px en ambas; logout → login |
| `f586803` | Flecha en círculo (`ArrowCircle`) en bloques de Clientes, Productos, Cuentas por cobrar y Tiendas |
| `8de8d2e` | Stock manual o con flechas ±1 (`StepperInput`), chips Sin stock (rojo) y Poco stock (naranja, <10), sin imagen al editar, eliminar producto/servicio con confirmación |
| `718902d` | Bienvenida: card de mensajes separada del botón (sin flecha), avanza con cada toque; imágenes rotan solas cada 5 s |
| `4ffe841` | Bienvenida: botones "Iniciar sesión" y "Registrarme" (ya no se toca cualquier parte). Login rediseñado según mockup del usuario: robot de fondo (`public/login-robot.webp`, recortado del mockup), card blanca, "DNI" (placeholder "Ingresa tu DNI"), botón "Ingresar" sin flecha, el campo DNI solo acepta números (8–12, descarta letras al escribir), "¿Olvidaste tu contraseña?" y captcha "No soy un robot" solo visuales, "¿No tienes cuenta? Regístrate". Ruta `/registro` provisional (pantalla "disponible pronto") |
| `2c082de` | Registro: `/registro` elige "Registrarme como cliente" o "Solicitar registro de negocio"; `/registro/cliente` (DNI, nombres, apellidos, fecha de nacimiento (mayor de 18), correo, celular, contraseña + confirmar, captcha; botón "Crear cuenta" solo valida, aún no crea la cuenta); `/registro/negocio` (nombres y apellidos del responsable, DNI, correo, celular, negocio, RUC opcional, rubro, ciudad, distrito, dirección, contraseña, captcha; sin campo usuario; "Enviar solicitud" abre aviso "Solicitud enviada correctamente" → "Entendido" lleva a bienvenida; aún no guarda la solicitud). Ilustraciones recortadas del mockup (`public/registro-*.webp`, flecha borrada). Piezas comunes en `src/features/auth/AuthLayout.tsx` (layout, IconInput, DigitsInput, PasswordInput, IconSelect, Captcha); login migrado a ellas. Ciudades del Perú y 43 distritos de Lima en `src/shared/lib/ubicaciones.ts`: si la ciudad es Lima el distrito se elige de la lista, si no se escribe. `NoticeDialog` nuevo en `ConfirmDialog.tsx`. Fix: flecha del `SelectInput` usa `bg-position-[...]` (tailwind-merge la borraba al cambiar el fondo) |
| `15aebeb` | Admin Sistema: botón "Registrar tienda" reemplazado por "Verificar postulaciones" (se quitó `RegistrarTiendaPage` y la ruta `tiendas/nueva`). `/sistema/postulaciones`: bloques como Tiendas (nombre, rubro, distrito y ciudad, flecha), de la más antigua a la más reciente. `/sistema/postulaciones/:id`: todos los datos del formulario (Responsable / Negocio) y al final "Denegar" y "Aceptar" con confirmación. Aceptar crea la tienda (dirección = dirección, distrito, ciudad; teléfono = celular) y el acceso del responsable con su DNI y la contraseña que eligió; Denegar la quita. "Enviar solicitud" del registro de negocio ya guarda la postulación (rechaza DNI con cuenta o con solicitud pendiente). Servicio `postulaciones` en contrato + mock (`DB_VERSION = 3`, 3 postulaciones de ejemplo). Icono de rubro compartido en `system-admin/rubros.tsx` |
| `55629ee` | Tienda con `correo`, `ciudad` y `distrito` propios (modelo, mock, seed, formulario de detalle de tienda con ciudad/distrito como en el registro; lista de tiendas y "Mi cuenta" del cliente muestran dirección, distrito y ciudad con `ubicacion()`). Aceptar postulación copia esos campos por separado. Cliente con `nombres`, `apellidos` y `fechaNacimiento` (`nombre` queda como nombre completo derivado); formulario del Admin Negocio igualado al registro (mayor de 18) y detalle del cliente muestra "Nació el …". Validación de fecha de nacimiento compartida en `shared/lib/forms.ts`. Mock `DB_VERSION = 5` |
| `55629ee` | Inicio del Admin Sistema rediseñado según mockup: "Panel de administración" con robot (`public/admin-robot.webp`, recortado del mockup con bordes difuminados), fondo menta con manchas azul/verde, subtítulo "N tiendas registradas", tarjetas Postulaciones (azul, fondo azul claro `#EFF6FF` y contorno azul fijo; pendientes; lleva a la lista de postulaciones), Activas e Inactivas (Inactivas en azul `#1D4ED8`; sin flecha, filtran la lista), buscador + botón de filtros (sheet por estado y rubro), robot entero sobre las tarjetas (las tarjetas tapan el borde inferior del recorte), tiendas con avatar menta/azul alternado y chip con punto. Sin botón "Verificar postulaciones": se entra desde la tarjeta Postulaciones. `AppBar` acepta `transparente` (con `z-20`); los robots de los inicios empiezan debajo del encabezado y no se superponen con "Cerrar sesión" |
| `55629ee` | Inicio del Admin Negocio rediseñado según mockup: fondo "Aurora" estático (degradados radiales crema/durazno/naranja con toque menta, estilo sugerido por la skill ui-ux-pro-max), "Hola" + nombre + chip naranja "Administrador del Negocio", robot con monedas **sin fondo** (`public/negocio-robot.webp`, recortado con `@imgly/background-removal-node` en el scratchpad y máscara reforzada por color), tarjeta "Por cobrar" compacta sin gráfico (monto con dígitos proporcionales, flecha › que lleva a cobros) y botón "Registrar compra" con el verde del login (`bg-primary` + `text-on-primary`), indicadores En mora (lleva a cobros) y Hoy, "Próximos pagos" (próxima cuota de cada cliente, 3 más cercanas, "Ver todos" → cobros). Sin accesos Clientes/Cobros/Productos. Barra inferior del Admin Negocio sin "Más". `ResumenNegocio.proximosPagos` nuevo en contrato y mock |
| `cb40b77` | Inicio del Cliente ("Mi cuenta") rediseñado según mockup: fondo de degradados estáticos verde del login + morado, título "Mi **cuenta**" (cuenta en morado `#5B21B6`) con subrayado lila y subtítulo, robot con hoja y monedas sin fondo (`public/cliente-robot.webp`, recortado con background-removal + rescate por color de la moneda), tarjeta Deuda verde oscuro con chip de estado y próximo pago, tarjeta Disponible con `CreditMeter`, tarjeta Tienda con icono menta. No verificado en Chrome (extensión desconectada) |
| `36c5888` | Inicio Admin Negocio: tarjeta "Por cobrar" en verde claro (degradado menta, borde `#86EFAC`, icono en chip blanco, monto 34px, círculo oscuro "ir a cobros", respuesta al tocar y foco visible) y botón "Registrar compra" verde del login rediseñado (icono en chip, subtítulo "Nueva compra al crédito", círculo oscuro con flecha, sombra y respuesta al tocar sin mover el layout; reglas de `pro-rules.md` de la skill ui-ux-pro-max); iniciales de clientes en Próximos pagos con el `Avatar` compartido (menta), igual que en el resto de la app |
| `36c5888` | Inicio Admin Negocio según mockup v2: sin chip del rol; "Hola" 52px + nombre; "Registrar compra" cuadrado verde (degradado `#88F3C3`→`#25D193` tomado de la imagen de referencia, subtítulo `#0B5E3C`, crece si el texto no cabe) bajo el saludo; robot nuevo grande a la derecha (`public/negocio-robot.webp`, recortado por crecimiento de región del fondo + formas de cabeza/torso; cabeza completa, alto 290px); "Por cobrar" tarjeta clara (`#F4FEF9`→`#E6FCF1`) con borde menta, círculo oscuro y barras `#9CF2CB` de adorno (no son datos). Textos más grandes: Hola 58px, nombre 25px, Registrar compra 26px, monto 42px. Barra inferior sin "Compras". Títulos de indicadores sin salto de línea. Verificado con captura headless |
| `b597c65` | Inicio Admin Negocio: etiqueta "Administrador de negocio" (texto informativo, no es botón ni diálogo): fondo `#FFEDD5`, borde `#FED7AA`, texto `#C2410C` 14px negrita; va en la misma columna que el robot, encima, así no se cruzan en ningún ancho |
| `d895a03` | Registro de cliente y de negocio: tras el captcha, casilla obligatoria "He leído y acepto los Términos y Condiciones y la Política de Privacidad de Kipu." con nota pequeña de tratamiento de datos; cada enlace abre un panel (`Sheet`) con su texto. Componente `src/features/auth/AceptarTerminos.tsx` (textos del usuario), validación `terminos` en `registro-schemas.ts` |
| `cc6133f` | Registrar compra con diseño de quipu: `QuipuStepper` rediseñado (cuerda trenzada y nudos recortados del mockup `public/nudo-activo.webp`/`nudo-pendiente.webp`; hechos y actual en verde, actual más grande con brillo, pendientes pálidos; tramo recorrido de la cuerda en verde). Paso Cliente: botón "Nuevo cliente" que abre el formulario de cliente y, al guardar, vuelve a la compra en Ítems con ese cliente elegido (`state.desdeCompra`); filas con chip En mora junto al nombre y flecha |
| `efe66c9` | **Cuentas de cliente por DNI** (regla del usuario): el cliente crea su cuenta en `/registro/cliente` ("Crear cuenta" ya guarda; aviso "Cuenta creada" → login). Un DNI tiene como máximo una cuenta por rol: puede ser admin de una tienda y cliente a la vez. La tienda registra al cliente con su DNI y condiciones, **sin contraseña** (se quitó "Acceso de consulta" del formulario); el mismo DNI puede estar en varias tiendas. Al ingresar como cliente ve todo lo que las tiendas registraron con su DNI: Mi cuenta muestra una tarjeta de deuda + disponible + datos por tienda (vacío: "Aún no tienes deudas"); Compras muestra la tienda en cada compra; Plan la incluye en el selector; Estado de cuenta muestra uno por tienda. Login: si el DNI y la contraseña coinciden con cuenta de negocio y de cliente, aparece "¿Cómo quieres ingresar?" (Como negocio / Como cliente; `ApiError` `ELEGIR_ROL`, `Credenciales.rol`). **Cliente en mora no puede comprar en esa tienda** hasta pagar: el mock rechaza (`CLIENTE_EN_MORA`), en Registrar compra su fila queda deshabilitada con "Debe pagar su deuda vencida para comprar" y en el detalle del cliente el botón "Registrar compra" se deshabilita. Modelo: `Sesion` sin `clienteId`; `ResumenCliente.cuentas`, `EstadoCuentaTienda`, `Compra.tienda` (solo en consultas del cliente), `RegistroClienteInput`; `ClienteInput` sin `passwordAcceso`. Mock `DB_VERSION = 6`. Prueba `src/services/mock/cuentas.test.ts`. Verificado con capturas headless |
| `acc4a52` | **Admin = también cliente**: al crearse el acceso de un admin de negocio (aceptar postulación, crear tienda o asignar credenciales) se le crea su cuenta de cliente con el mismo DNI y contraseña (`crearAdmin` en el mock). Si el DNI ya era cliente (se registró antes), conserva su cuenta y contraseña de cliente: para tener ambos roles debe solicitar el registro de su negocio. Registro de negocio: nota en DNI ("ingresarás como negocio y como cliente; si ya eres cliente usa el mismo"). Seed con cuentas de cliente para Carla y Pedro, `DB_VERSION = 7`. Cuentas de prueba del login: Admin sistema, Admin negocio (y cliente) Rosa, Cliente Juan |
| (sin commit) | **Clientes (Admin Negocio)**: sin botón "Registrar" (FAB) ni "Registrar cliente" en la lista vacía; los clientes nuevos se registran desde Registrar compra → "Nuevo cliente". Estrella ámbar (`#F59E0B`) junto al nombre del cliente **cumplido**: al día y con al menos una compra ya pagada en esa tienda (`Cliente.cumplido`, calculado en el mock). Buscador "Nombre o DNI" (también en el paso Cliente de la compra). Seed: Luis Ramos con compra pagada (cumplido), `DB_VERSION = 8`. Verificado con capturas headless |

## Decisiones tomadas

- **Diseño**: paleta Kipu (#16E085, #00B86B, #064E3B, #A7F3D0, #ECFDF5, #FAFCF8, #17211C), Plus Jakarta Sans. Botón primario = esmeralda con **texto verde oscuro** (blanco sobre verde no pasa contraste AA).
- Títulos grandes de pantallas raíz en verde oscuro extrabold (todas, por coherencia).
- Encabezado `AppBar` en todas las pantallas con sesión (no en bienvenida ni login). "Cerrar sesión" salió del menú "Más".
- Botones con carga: el texto no se mueve (spinner en el lugar del icono o superpuesto).
- Montos y tasas como **string** (sin floats); tasas con ≥7 decimales, dinero con 2. El frontend **no calcula** finanzas: el mock usa valores ilustrativos (no es método francés).
- Acceso del cliente: se registra solo (`/registro/cliente`) con DNI + contraseña. Las tiendas lo registran con su DNI (sin contraseña) y él ve sus deudas en todas. Un DNI: una cuenta de cliente; puede además ser admin de tienda (al ingresar elige rol si ambas contraseñas coinciden).
- Admin de negocio: siempre tiene cuenta de cliente con su DNI (se crea con la misma contraseña al aceptarse su negocio). Un cliente que quiera ser admin envía la solicitud de negocio con su DNI; al aceptarse conserva su contraseña de cliente y la de negocio es la de la solicitud.
- Clientes se registran solo desde Registrar compra ("Nuevo cliente"), no desde la pantalla Clientes.
- Bloqueo de compras: solo si el cliente está **en mora** en esa tienda (cuota vencida sin pagar). Con deuda al día sigue comprando hasta su límite.
- Registro de cliente guarda solo DNI, nombre y contraseña; correo, celular y fecha de nacimiento aún no se guardan (marcado `ponytail:` en el mock).
- Admin Negocio: barra inferior solo con Inicio, Clientes y Productos (sin "Más" ni "Compras"); Cuentas por cobrar y Registrar compra se abren desde el inicio.
- Modalidad de compra: solo se ofrecen las modalidades que permiten todos los ítems.
- Tiendas: tarjeta "INACTIVAS / Dadas de baja" (no "Pausa"). Rubro con icono por tipo.
- Stock: umbral "Poco stock" = 10 en `src/features/business/catalogo/stock.ts`. Colores propios `stock-out`/`stock-low` (no se tocaron mora/vencido).
- Imagen del producto: se pide al registrar (brief lo exige), no al editar.
- Eliminar ítem: compras previas conservan nombre y precio (snapshot).
- Bienvenida: textos redactados por Claude para los mensajes 2–4 (el 1 es del usuario). Imágenes del usuario convertidas a WebP (~100 KB).
- Azul de acento (solo inicio del Admin Sistema, según mockup): texto `#1D4ED8`, fondo `#DBEAFE`. Verde de botones = el del login.
- Acento naranja del rol Admin Negocio: texto `#C2410C` sobre `#FFEDD5`. Inicio del Admin Negocio usa el verde del login (`#16E085` con texto `#064E3B`), no verde oscuro.
- Acento morado del rol Cliente: texto `#5B21B6`, decorativo `#C4B5FD`/`#DDD6FE`, con el verde del login en el fondo.
- Commits sin coautor; mensajes en español, estilo `feat:`/`chore:`.
- Login solo con DNI: todas las cuentas usan DNI como usuario (mock `DB_VERSION = 2`, reinicia datos guardados). El admin del negocio se registra con DNI de 8 dígitos en el formulario de tienda. Login acepta 8–12 porque el documento del cliente admite 8–12.
- Registro de usuarios: el usuario lo pidió (antes figuraba "auto-registro" como fuera de alcance). Todos los campos del registro son obligatorios, captcha incluido. Botones sin flecha. DNI 8 dígitos, celular 9 dígitos que empieza con 9 (solo números), correo con formato válido, RUC opcional de 11 dígitos, contraseña mínimo 6. Nombres y apellidos en campos separados. Fecha de nacimiento solo para cliente, edad mínima 18 (supuesto: compra a crédito). El dueño del negocio ingresará con su DNI.
- Login: fondo `#DBF3E7` (color del mockup). Captcha es requisito de la profesora; hoy no bloquea el ingreso.

## Checkpoint 2026-10-01

- Todo con commit (último `acc4a52`), sin cambios pendientes. Sin push.
- Rediseños hechos con mockups del usuario: bienvenida, login, registro (cliente/negocio + términos), inicio Admin Sistema (panel + postulaciones), inicio Admin Negocio (Hola, Registrar compra cuadrado, robot con etiqueta del rol, Por cobrar), inicio Cliente (Mi cuenta), compra con pasos de quipu.
- Colores por rol: verde del login en todo; acento azul `#1D4ED8` (Admin Sistema), naranja `#C2410C` (Admin Negocio), morado `#5B21B6` (Cliente).
- Ilustraciones: robots recortados de los mockups (`public/*-robot.webp`, `public/nudo-*.webp`). Las herramientas usadas (sharp, `@imgly/background-removal-node`, `puppeteer-core` para capturas headless con Edge) se instalaron en el scratchpad de la sesión, que es temporal: reinstalar con `npm i` si se necesitan.
- Siguiente paso natural: lo listado en "Pendiente / por decidir".

## Pendiente / por decidir

- Correos de postulación (aceptada / denegada): pendientes, marcados en `services/mock/index.ts`.
- Hacer funcionales: captcha "No soy un robot" y "¿Olvidaste tu contraseña?".
- Confirmar con el profesor: regla de modalidades mixtas, moneda de la tienda (catálogo muestra PEN fijo).
- Decisiones de backend (ver plan): endpoints, auth definitiva, cálculo financiero real, subida de imágenes, persistencia.
- Mejora opcional: dividir el bundle por rol (Vite avisa >500 kB).

## Convenciones de trabajo

- Actualizar este archivo con cada cambio (sección "Hecho", decisiones y pendientes).
- Verificar en Chrome (claude-in-chrome) y correr typecheck + lint + tests antes de reportar. Si la extensión no conecta: captura headless con `puppeteer-core` + Edge (`shot.mjs` en el scratchpad: login con DNI y screenshot 390×844).
- Commit solo cuando el usuario lo pida.
