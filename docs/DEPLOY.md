# 🚀 Despliegue — Backend en Render / Frontend en Vercel

Este documento explica cómo publicar WiFiConnect (SpaceX Fiber) usando:

- **Render** para el backend (Node.js + Express)
- **Vercel** para el frontend (React + Vite)
- **Neon (PostgreSQL)** como base de datos

---

## 0. Antes de empezar

- El repositorio ya tiene `backend/.env` y `frontend/.env` ignorados por Git
  (`.gitignore`). **Ningún secreto se sube al repo** — todas las variables de
  entorno se configuran directamente en los paneles de Render y Vercel.
- La base de datos es PostgreSQL. El esquema completo está en
  `database/postgres/001_esquema.sql` (el servidor Azure SQL anterior ya no existe;
  ver `docs/Migracion_PostgreSQL_2026-12-19.md`).

---

## 1. Backend en Render

1. En Render → **New → Web Service** → conectar el repositorio de GitHub.
2. Configuración del servicio:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Runtime**: Node
3. Variables de entorno (Settings → Environment), con los mismos nombres que
   `backend/.env` pero usando el modo nube:

   | Variable | Valor |
   |---|---|
   | `PORT` | `4000` (Render igual expone su propio puerto público) |
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | cadena *pooled* de Neon (`postgresql://...-pooler.../neondb?sslmode=require`) |
   | `JWT_SECRET` | igual que en `.env` local, o uno nuevo para producción. Cambiarla cierra las sesiones y anula los enlaces de facturas ya enviados |
   | `JWT_EXPIRES_IN` | `2h` |
   | `MAIL_HOST` / `MAIL_PORT` / `MAIL_USER` / `MAIL_PASS` / `MAIL_FROM` | servidor de correo; ver «Correos en el plan gratis» |
   | `RATE_LIMIT_WINDOW` / `RATE_LIMIT_MAX` | `15` / `100` (tickets y mensajes por cuenta) |
   | `AUTH_RATE_LIMIT_WINDOW` / `AUTH_RATE_LIMIT_MAX` | `15` / `10` (por IP: ingresos fallidos, registro y recuperación) |
   | `FRONTEND_URL` | **obligatoria**: URL pública del sitio, sin `/` final (enlaces de correo y CORS) |
   | `TRUST_PROXY` | opcional; por defecto `3` con `NODE_ENV=production` (Cloudflare y dos saltos de la red de Render) |

   **Correos en el plan gratis.** Render [no deja salir](https://render.com/docs/free.md) por los puertos
   25, 465 y 587, así que Gmail no funciona desde ahí. Con Resend sí, sin cambiar código: verificar
   `spefiber.com` en Resend y poner `MAIL_HOST=smtp.resend.com`, `MAIL_PORT=2587`, `MAIL_USER=resend`,
   `MAIL_PASS` con la llave de Resend y `MAIL_FROM=SPEFIBER <no-responder@spefiber.com>`. En un plan pago
   de Render, Gmail por el 587 funciona tal como está. El servidor prueba el correo al encender y cada 5 minutos si
   falla: el botón **Correo** de las facturas se activa solo.

4. **Base de datos en Neon (PostgreSQL)**:
   - En Neon, crear un proyecto y copiar la cadena de conexión **pooled**
     (host con `-pooler`, termina en `?sslmode=require`). Esa cadena va en
     `DATABASE_URL` de Render.
   - Cargar el esquema una sola vez, desde `backend/` en el PC:
     `DATABASE_URL="<cadena de Neon>" npm run db:esquema`
     (se niega si la base ya tiene tablas).
   - Crear el primer administrador (la contraseña no queda en ningún archivo):
     `DATABASE_URL="<cadena>" ADMIN_NOMBRE="..." ADMIN_CORREO="..." ADMIN_CLAVE="..." npm run crear-admin`
   - Neon no necesita reglas de firewall para Render.

5. Al desplegar, Render entrega una URL pública tipo
   `https://spacexfiber-backend.onrender.com`. Verifica que responda:
   `GET https://spacexfiber-backend.onrender.com/` → `{"message": "API Spacex-fiber funcionando ✅"}`

---

## 2. Frontend en Vercel

1. En Vercel → **Add New → Project** → importar el mismo repositorio.
2. Configuración:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Vite (autodetectado)
   - **Build Command**: `npm run build` (por defecto)
   - **Output Directory**: `dist` (por defecto)
3. Variable de entorno:

   | Variable | Valor |
   |---|---|
   | `VITE_API_URL` | `https://spacexfiber-backend.onrender.com/api` (la URL de Render del paso anterior) |

   El frontend ya está preparado para esto —
   `frontend/src/shared/services/api.js` usa
   `import.meta.env.VITE_API_URL || 'http://localhost:4000/api'`,
   así que en local sigue apuntando a `localhost` sin tocar nada.

4. Deploy. Vercel entrega una URL pública tipo
   `https://spacexfiber.vercel.app`.

### Si el frontend se despliega como Static Site en Render (en vez de Vercel)

Al recargar o entrar directo a una ruta como `/planes` o `/admin/dashboard`,
Render busca ese archivo físico en `dist/` y devuelve `404 Not Found` — es una
SPA con React Router, todas las rutas deben servir `index.html` y dejar que
el router las resuelva en el navegador. Hay que agregar una regla de rewrite:

- Panel del servicio (Static Site) → **Redirects/Rewrites** → agregar:
  - **Source**: `/*`
  - **Destination**: `/index.html`
  - **Action**: `Rewrite`

Sin esta regla, solo la ruta `/` funciona; cualquier otra ruta accedida
directamente (o recargada con F5) da 404.

En el mismo panel → **Headers**, agregar para `/*` lo que no se puede poner
dentro de la página:

| Cabecera | Valor | Para qué |
|---|---|---|
| `X-Frame-Options` | `DENY` | Que nadie meta el sitio dentro de otro para engañar con los clics |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | No contar a otros sitios qué página se veía |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | La app no usa nada de eso |

La política de contenido (qué scripts corren y a dónde se conecta la página) ya
va dentro del HTML: la agrega `frontend/vite.config.js` al compilar con el
dominio de `VITE_API_URL`. Si la API cambia de dirección hay que volver a
compilar el sitio, o el navegador bloqueará las peticiones.

---

### Dominio spefiber.com

Desde el 24 de diciembre de 2026 es de este sitio (`xpacexfiber-frontend` → **Settings → Custom Domains**). Antes
era de la landing de SPEFIBER S.A.S., que sigue en `https://spefiber-landing.onrender.com`.

En Cloudflare, los `CNAME` de `@` y `www` todavía apuntan a `spefiber-landing.onrender.com`. Funciona porque Render
reparte por el nombre del dominio, pero **no hay que borrar ese servicio** hasta cambiarlos a
`xpacexfiber-frontend.onrender.com`.

## 3. CORS

`backend/src/app.js` permite los orígenes de desarrollo y los dominios de
Render/Vercel enumerados en `allowedOrigins`. Si cambia el dominio público,
actualizar esa lista. Las peticiones con un `Origin` distinto son rechazadas.

El contrato de la API se mantiene en `/api`; su registro central está en
`backend/src/routes/index.js` y cada módulo define sus rutas en
`backend/src/modules/<modulo>/<modulo>.routes.js`.

**Retención existente:** `server.js` inicia un trabajo que borra mensajes con
más de siete días, incluidos los de tickets abiertos. Revisar la base destino
antes de iniciar el servicio. La reorganización de arquitectura no cambió esa
política ni implica que se haya realizado un despliegue.

---

## 4. Checklist final

- [ ] Migraciones pendientes aplicadas en Neon (`npm run db:migrar`), **antes** de desplegar
- [ ] Variables de entorno cargadas en Render (backend)
- [ ] `FRONTEND_URL` es la dirección donde el sitio abre **hoy**: si apunta a un dominio que todavía
      no lo muestra, los enlaces de los correos dan 404
- [ ] Zonas creadas en el panel: sin ellas nadie puede enviar «Pedir instalación»
- [ ] Los correos salen (ver «Correos en el plan gratis») y `MAIL_FROM` lleva el nombre `SPEFIBER`
- [ ] `GET /` del backend responde en producción
- [ ] `VITE_API_URL` configurada en el sitio, apuntando al backend de Render
- [ ] Cabeceras del sitio puestas (sección 2)
- [ ] Login funcionando end-to-end contra la URL pública
- [ ] En **Ingresos** sale la IP real de quien entra. Si sale la misma para todos,
      o una de Render o Cloudflare, ajustar `TRUST_PROXY`: con el valor
      equivocado, todos comparten un solo límite de intentos
- [ ] WhatsApp de la empresa y datos para las facturas (nombre, NIT, cómo pagar) guardados en **Configuración**

## Cambios de base de datos (migraciones)

Las bases ya creadas se actualizan con `npm run db:migrar` (desde `backend/`, con `DATABASE_URL` de la base que se quiere actualizar). Aplica en orden los archivos de `database/postgres/migraciones/` que falten y los anota en la tabla `migraciones`; repetirlo no hace nada. Ninguna migración borra datos.

- `002_solicitudes.sql`: solicitudes de instalación y mensajes de contacto del sitio (aplicada en Neon el 21 dic 2026).
- `003_configuracion.sql`: ajustes editables, como el WhatsApp de la empresa (aplicada en Neon el 24 dic 2026).
- `004_ticket_canal.sql`: por dónde pidió el cliente que lo atiendan, en el sitio o por WhatsApp (aplicada en Neon el 24 dic 2026).
- `005_pago_avisado.sql`: cuándo avisó el cliente que pagó, qué escribió y por qué no se confirmó (pendiente en Neon: va antes de publicar esta versión; la anterior funciona igual con ella).
