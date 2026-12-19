# Requisitos mínimos de seguridad — WiFiConnect ISP (SpaceX Fiber)

**Fecha:** 19 de diciembre de 2026
**Rama:** `refactor/arquitectura-modular` (cambios locales, sin subir)
**Referencia:** OWASP Top 10 y la auditoría del 24 de agosto de 2026

---

## 1. Estado frente a los requisitos mínimos

| Requisito | Estado | Cómo se cumple |
|---|---|---|
| Contraseñas cifradas | Cumple | bcrypt (costo 10) |
| Autenticación con token | Cumple | JWT con vencimiento (`JWT_EXPIRES_IN`) |
| Sesión validada contra la base | **Corregido** | `verifyToken` confirma que el usuario sigue activo y toma el rol de la base |
| Autorización por roles | Cumple | `checkRole` y filtro por propietario (IDOR corregido en agosto) |
| Fuerza bruta | **Reforzado** | Bloqueo de 15 min tras 5 intentos + 10 peticiones por IP cada 15 min en login, registro y recuperación |
| No revelar qué correos existen | **Corregido** | Login: "Correo o contraseña incorrectos." para ambos casos, con tiempo igualado. Recuperación: respuesta única |
| Recuperación de contraseña | **Corregido** | Enlace con `FRONTEND_URL` (antes fijo a `localhost`), token de un solo uso, 30 min, propósito exclusivo |
| Inyección SQL | Cumple | Consultas parametrizadas (`@param`) |
| Inyección HTML en correos | **Corregido** | `escapeHtml` en el nombre (bienvenida y recuperación) |
| Cabeceras de seguridad | **Corregido** | `helmet` (HSTS, nosniff, sin `X-Powered-By`, etc.) |
| CORS restringido | Cumple | Lista de dominios + `FRONTEND_URL` |
| Subida de archivos | Cumple | 5 MB, solo jpg/png/pdf |
| Auditoría de accesos | Cumple | `login_logs` y panel de historial |
| Secretos fuera del repo | **Corregido** | Se redactaron las claves antiguas que seguían escritas en `docs/` |

## 2. Cambios técnicos

- `backend/src/middleware/auth.js`: rechaza tokens sin rol o con `proposito`; consulta `usuarios` (`estado = 1`); 401 si la cuenta ya no existe o está inactiva; 503 si la base no responde.
- `backend/src/middleware/rateLimit.js`: `crearLimiteAuth()` (un contador por ruta) y respuestas 429 en JSON.
- `backend/src/app.js`: `helmet`, `trust proxy` (1 en producción, para que el límite vea la IP real detrás de Render), `FRONTEND_URL` en CORS, cuerpo JSON máximo de 1 MB.
- `backend/src/modules/auth/auth.service.js`: mensajes genéricos, hash de relleno, correo de recuperación en segundo plano, token con `proposito: "password_reset"`.
- `backend/src/config/frontend.js` y `backend/src/utils/escapeHtml.js`: nuevos.

## 3. Variables de entorno nuevas

| Variable | Valor |
|---|---|
| `FRONTEND_URL` | URL pública del sitio, sin `/` final. **Obligatoria en producción**: sin ella, recuperar contraseña responde error 500 |
| `AUTH_RATE_LIMIT_MAX` / `AUTH_RATE_LIMIT_WINDOW` | `10` / `15` |
| `TRUST_PROXY` | Opcional; por defecto `1` si `NODE_ENV=production` |

## 4. Efectos visibles

- Cualquier enlace de recuperación enviado antes de este cambio deja de servir; hay que pedir uno nuevo.
- Desactivar a un usuario o cambiarle el rol aplica desde su siguiente petición.
- Cada petición autenticada hace una consulta adicional a `usuarios` (por clave primaria).

## 5. Pendiente

- **Historial de git:** el `backend/.env` del primer commit y las claves antiguas siguen en el historial público. Ya fueron rotadas; limpiarlo exige reescribir el historial y hacer *force push*, lo que debe decidir el equipo.
- Configurar `FRONTEND_URL` en Render cuando se defina el dominio.
