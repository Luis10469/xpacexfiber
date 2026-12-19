# Migración de SQL Server a PostgreSQL (Neon) — WiFiConnect ISP

**Fecha:** 19 de diciembre de 2026
**Rama:** `refactor/arquitectura-modular` (cambios locales, sin subir)

## 1. Por qué

- El servidor Azure SQL (`spacexfiber-sql.database.windows.net`) ya no existe: su nombre no resuelve en DNS
  y ninguna de las cuentas de Azure del equipo que se revisaron tiene suscripciones.
- PostgreSQL es código abierto y SQL estándar. Lo ofrecen Neon, Supabase, Render, Railway o cualquier VPS,
  así que cambiar de proveedor es cambiar `DATABASE_URL` y mover los datos con `pg_dump`.
- Neon tiene un plan gratuito sin tarjeta.

Ambos motores son **relacionales**; el modelo de datos no cambió.

## 2. Qué cambió

| Parte | Antes | Ahora |
|---|---|---|
| Driver | `mssql` / `msnodesqlv8` | `pg` |
| Conexión | `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_TRUSTED_CONNECTION` | `DATABASE_URL` |
| Parámetros | `@param0` | Se siguen escribiendo `@param0`; `config/db.js` los traduce a `$1` |
| Esquema | `SQLQuery1.sql` + 7 migraciones + tablas creadas a mano | `database/postgres/001_esquema.sql` (15 tablas, desde cero) |
| Verdadero/falso | `BIT` (`= 1`) | `BOOLEAN` (`= TRUE`); la API sigue devolviendo `true`/`false` |
| Correos | Sin distinguir mayúsculas (collation de SQL Server) | `CITEXT`: igual comportamiento |
| Búsquedas | `LIKE` (sin mayúsculas) | `ILIKE` |
| Fechas | `DATETIME`, `GETDATE()` | `TIMESTAMPTZ`, `NOW()` |

Traducciones puntuales: `OUTPUT INSERTED` → `RETURNING`, `TOP` → `LIMIT`, `ISNULL` → `COALESCE`,
`FORMAT(...,'yyyy-MM')` → `to_char(...,'YYYY-MM')`, `DATEADD` → `make_interval`, `UPDATE ... FROM` de retención,
alias con mayúsculas entre comillas (`"prioridadAlta"`) o en minúscula (`nombre_plan`).
`COUNT`/`SUM` se convierten a número en `config/db.js` para conservar el contrato JSON.

El esquema agrega lo que el código usaba y no estaba en ningún script: `login_logs`, `auditoria_clientes`,
`usuarios.intentos_fallidos` y `usuarios.bloqueado_hasta`. También el rol `tecnico` y los estados de ticket
que usa el código (`Pendiente`, `En proceso`, `Respondido`, `Resuelto`, `Cerrado`).

No se cargan datos de demostración (el `SQLQuery1.sql` antiguo traía usuarios con contraseñas conocidas).
Planes y zonas se crean desde el panel; el administrador, con `npm run crear-admin`.

## 3. Scripts nuevos (`backend/`)

- `npm run db:esquema`: aplica el esquema en la base de `DATABASE_URL`; se niega si ya hay tablas.
- `npm run crear-admin`: crea o reactiva un administrador con `ADMIN_NOMBRE`, `ADMIN_CORREO` y `ADMIN_CLAVE`
  (mínimo 10 caracteres), pasados solo en esa ejecución.

## 4. Pruebas

- `npm run verify`: arquitectura, 45 pruebas automáticas y compilación del frontend, en verde.
- Prueba de humo contra **PostgreSQL 17 real** (base local `wificonnect_dev`): 57 de 57 llamadas a la API
  respondieron lo esperado. Cubrió login (también con el correo en otras mayúsculas), registro, recuperación,
  planes, zonas, clientes, facturas (creación, duplicado 409, búsqueda, pago), tickets con mensajes e historial,
  noticias a todos y a usuarios específicos, notificaciones, reportes con filtros, dashboard, historial de
  accesos y pérdida de sesión de un usuario desactivado.
- Todavía **no** se probó contra Neon, porque el proyecto de Neon aún no existe.

## 5. Desarrollo local

PostgreSQL 17 local (sin Docker). `backend/.env` apunta a `wificonnect_dev`, que quedó vacía con el esquema.
Para entrar, crear un administrador con `npm run crear-admin`.
