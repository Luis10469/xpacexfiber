import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes.js';
import clientesRoutes from '../modules/clientes/clientes.routes.js';
import planesRoutes from '../modules/planes/planes.routes.js';
import ticketsRoutes from '../modules/tickets/tickets.routes.js';
import usuariosRoutes from '../modules/usuarios/usuarios.routes.js';
import dashboardRoutes from '../modules/dashboard/dashboard.routes.js';
import zonasRoutes from '../modules/zonas/zonas.routes.js';
import loginLogsRoutes from '../modules/loginLogs/loginLogs.routes.js';
import noticiasRoutes from '../modules/noticias/noticias.routes.js';
import reportesRoutes from '../modules/reportes/reportes.routes.js';
import facturasRoutes from '../modules/facturas/facturas.routes.js';
import solicitudesRoutes from '../modules/solicitudes/solicitudes.routes.js';
import configuracionRoutes from '../modules/configuracion/configuracion.routes.js';

// Punto único de composición. Los módulos conservan sus rutas y middlewares.
const router = Router();
router.use('/dashboard', dashboardRoutes);
router.use('/auth', authRoutes);
router.use('/clientes', clientesRoutes);
router.use('/planes', planesRoutes);
router.use('/tickets', ticketsRoutes);
router.use('/usuarios', usuariosRoutes);
router.use('/zonas', zonasRoutes);
router.use('/login-logs', loginLogsRoutes);
router.use('/noticias', noticiasRoutes);
router.use('/reportes', reportesRoutes);
router.use('/facturas', facturasRoutes);
router.use('/solicitudes', solicitudesRoutes);
router.use('/configuracion', configuracionRoutes);

export default router;
