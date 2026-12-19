# Reorganización de arquitectura del proyecto

Se reorganizó la copia de trabajo `C:\Users\aleja\OneDrive\Documentos\APP`, conectada a `Luis10469/xpacexfiber`, sobre el commit base `7cd069a8c38a16d4a507a1f9f4b17b44a8c290ff`. El trabajo está en la rama local `refactor/arquitectura-modular`.

## Cambio aplicado

Antes, los archivos de cada función estaban repartidos entre carpetas generales, siete controladores mezclaban HTTP y SQL, y quedaban un repositorio MySQL obsoleto y archivos duplicados o vacíos. Ahora los 11 módulos del backend reúnen rutas, controladores, servicios y repositorios. El frontend reúne sus funcionalidades en `features`, su composición en `app` y sus piezas genéricas en `shared`.

| Ubicación anterior | Ubicación actual |
|---|---|
| `backend/src/controllers/<modulo>.controller.js` | `backend/src/modules/<modulo>/<modulo>.controller.js` |
| `backend/src/routes/<modulo>.routes.js` | `backend/src/modules/<modulo>/<modulo>.routes.js` |
| `backend/src/services/<modulo>.service.js` | `backend/src/modules/<modulo>/<modulo>.service.js` |
| SQL dentro de controladores o servicios | `backend/src/modules/<modulo>/<modulo>.repository.js` |
| Programación dentro de `ticketRetention.service.js` | `backend/src/jobs/ticketRetention.job.js` |
| `frontend/src/App.jsx` y `layouts` | `frontend/src/app/` |
| `frontend/src/pages/Admin` y `pages/Cliente` | `frontend/src/features/<funcionalidad>/pages/` |
| Componentes propios del negocio | `frontend/src/features/<funcionalidad>/components/` |
| `frontend/src/services/api.js` | `frontend/src/shared/services/api.js` |
| Navbar y Sidebar | `frontend/src/app/components/` |
| Componentes UI genéricos | `frontend/src/shared/components/` |

Se quitó el punto de entrada duplicado `frontend/main.jsx`, el hook de tickets sin consumidores que importaba un archivo inexistente, los archivos vacíos sin referencias y el repositorio heredado de MySQL sin uso. El punto de entrada real sigue siendo `frontend/src/main.jsx`.

El `package.json` raíz se usa para comandos de desarrollo y verificación; las aplicaciones conservan sus propios paquetes y lockfiles. Se retiró el script `docs` del backend, que intentaba ejecutar `swagger-ui-express` como CLI sin configurar una documentación HTTP. Se añadieron ejemplos de entorno sin credenciales y reglas para excluir artefactos temporales.

## Compatibilidad

Se conservan métodos y URL de la API, middlewares de acceso, códigos HTTP, estructuras JSON, consultas parametrizadas, esquema SQL y URL del frontend. El registro de accesos ahora se invoca como servicio, eliminando la dependencia entre controladores. Los errores de negocio de los controladores extraídos usan `AppError` y conservan su respuesta pública.

La reorganización no activa generación automática de facturas ni cambia la política de retención. No se modificaron archivos `.env`, registros reales, migraciones ni servicios de producción. Los antiguos imports internos dejan de existir: cualquier script externo que importara archivos internos debe usar la nueva ubicación.

## Validación

- Las 34 pruebas HTTP de regresión pasaron tanto contra una copia temporal del código base como contra la arquitectura reorganizada, con SQL, correo y dotenv simulados.
- La verificación final `npm run verify` pasó con 36 pruebas: las 34 HTTP y dos pruebas aisladas de la separación entre tarea, servicio y repositorio de retención.
- Las 49 definiciones de rutas conservaron métodos, rutas relativas y middlewares al comparar sus árboles de sintaxis antes y después.
- Se verificaron autenticación, bloqueo por intentos, RBAC, filtros de propiedad, duplicados, auditoría, parámetros de consultas, errores y resultados vacíos de reportes.
- La revisión automática de arquitectura comprobó 152 archivos: imports, nombres de archivos, dependencias, ciclos, dirección de capas y sintaxis del backend.
- La compilación del frontend pasó antes y después del traslado. La comparación SHA-256 del build final confirmó JavaScript y CSS idénticos al build del código base.

Estas comprobaciones son locales. No se ejecutaron consultas contra SQL Server ni pruebas E2E sobre producción. Permanece la advertencia del bundle superior a 500 kB, ya presente antes del cambio.

## Reversión y riesgos residuales

La reversión afecta únicamente al código: una vez confirmado el cambio, se puede revertir su commit y volver a la estructura anterior, sin migración inversa de base de datos. Durante la revisión se deben conservar los archivos nuevos junto con sus eliminaciones correspondientes; publicar solamente una parte de los movimientos rompería imports.

La nueva estructura no resuelve los riesgos previos de operaciones con múltiples consultas sin transacción, la instalación incompleta del esquema ni la ejecución automática de la retención. Están detallados en [la guía de arquitectura](ARQUITECTURA.md).
