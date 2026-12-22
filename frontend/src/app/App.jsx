import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import PublicLayout from './layouts/PublicLayout.jsx';
import PanelLayout from './layouts/PanelLayout.jsx';
import Usuarios from '../features/usuarios/pages/AdminUsuarios.jsx';
import Inicio from '../features/public/pages/Inicio.jsx';
import Cobertura from '../features/public/pages/Cobertura.jsx';
import Planes from '../features/public/pages/Planes.jsx';
import Contacto from '../features/public/pages/Contacto.jsx';
import FAQ from '../features/public/pages/FAQ.jsx';
import Login from '../features/auth/pages/Login.jsx';
import Registro from '../features/auth/pages/Registro.jsx';
import LoginLogs from "../features/auditoria/pages/AdminLoginLogs.jsx";
import Dashboard from '../features/servicio/pages/ClienteDashboard.jsx';
import MiServicio from '../features/servicio/pages/ClienteMiServicio.jsx';
import Facturas from '../features/facturacion/pages/ClienteFacturas.jsx';
import Tickets from '../features/tickets/pages/ClienteTickets.jsx';
import Perfil from '../features/usuarios/pages/ClientePerfil.jsx';
import AdminDashboard from '../features/dashboard/pages/AdminDashboard.jsx';
import Clientes from '../features/clientes/pages/AdminClientes.jsx';
import PlanesAdmin from '../features/planes/pages/AdminPlanes.jsx';
import Zonas from '../features/zonas/pages/AdminZonas.jsx';
import AdminTickets from '../features/tickets/pages/AdminTickets.jsx';
import Noticias from '../features/noticias/pages/AdminNoticias.jsx';
import Reportes from '../features/reportes/pages/AdminReportes.jsx';
import Facturacion from '../features/facturacion/pages/AdminFacturacion.jsx';
import ForgotPassword from '../features/auth/pages/ForgotPassword.jsx';
import ResetPassword from '../features/auth/pages/ResetPassword.jsx';
import SolicitarServicio from '../features/solicitudes/pages/SolicitarServicio.jsx';
import AdminSolicitudes from '../features/solicitudes/pages/AdminSolicitudes.jsx';
import Configuracion from '../features/configuracion/pages/AdminConfiguracion.jsx';
function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--superficie)',
            color: 'var(--texto)',
            border: '1px solid var(--linea)',
            fontSize: '14px',
          },
        }}
      />
      <Routes>
        {/* Rutas públicas */}
              <Route element={<PublicLayout />}>

              <Route path="/" element={<Inicio />} />
              <Route path="/cobertura" element={<Cobertura />} />
              <Route path="/planes" element={<Planes />} />
              <Route path="/contacto" element={<Contacto />} />
              <Route path="/solicitar" element={<SolicitarServicio />} />
              <Route path="/faq" element={<FAQ />} />
              <Route path="/login" element={<Login />} />
              <Route path="/registro" element={<Registro />} />

              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password/:token" element={<ResetPassword />} />

            </Route>

        {/* Rutas cliente */}
        <Route path="/cliente" element={<PanelLayout rol="cliente" />}>
          <Route index element={<Dashboard />} />
          <Route path="servicio" element={<MiServicio />} />
          <Route path="facturas" element={<Facturas />} />
          <Route path="tickets" element={<Tickets />} />
          <Route path="perfil" element={<Perfil />} />
        </Route>

        {/* Rutas admin */}
           <Route path="/admin" element={<PanelLayout rol="admin" />}>
            <Route index element={<AdminDashboard />} />
            <Route path="solicitudes" element={<AdminSolicitudes />} />
            <Route path="clientes" element={<Clientes />} />
            <Route path="usuarios" element={<Usuarios />} />
            <Route path="planes" element={<PlanesAdmin />} />
            <Route path="zonas" element={<Zonas />} />
            <Route path="facturacion" element={<Facturacion />} />
            <Route path="tickets" element={<AdminTickets />} />
            <Route path="noticias" element={<Noticias />} />
            <Route path="reportes" element={<Reportes />} />
            <Route path="configuracion" element={<Configuracion />} />
            <Route path="login-logs" element={<LoginLogs />}/>
          </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
