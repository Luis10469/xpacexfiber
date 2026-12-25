import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import PublicLayout from './layouts/PublicLayout.jsx';
import PanelLayout from './layouts/PanelLayout.jsx';

import Inicio from '../features/public/pages/Inicio.jsx';
import Cobertura from '../features/public/pages/Cobertura.jsx';
import Planes from '../features/public/pages/Planes.jsx';
import Contacto from '../features/public/pages/Contacto.jsx';
import FAQ from '../features/public/pages/FAQ.jsx';
import NoEncontrada from '../features/public/pages/NoEncontrada.jsx';
import SolicitarServicio from '../features/solicitudes/pages/SolicitarServicio.jsx';

import Login from '../features/auth/pages/Login.jsx';
import Registro from '../features/auth/pages/Registro.jsx';
import ForgotPassword from '../features/auth/pages/ForgotPassword.jsx';
import ResetPassword from '../features/auth/pages/ResetPassword.jsx';
import MiPerfil from '../features/usuarios/pages/MiPerfil.jsx';

import ClienteResumen from '../features/servicio/pages/ClienteResumen.jsx';
import MiServicio from '../features/servicio/pages/ClienteMiServicio.jsx';
import MisFacturas from '../features/facturacion/pages/ClienteFacturas.jsx';
import FacturaPublica from '../features/facturacion/pages/FacturaPublica.jsx';
import ClienteTickets from '../features/tickets/pages/ClienteTickets.jsx';

import TecnicoTickets from '../features/tickets/pages/TecnicoTickets.jsx';

import AdminDashboard from '../features/dashboard/pages/AdminDashboard.jsx';
import AdminSolicitudes from '../features/solicitudes/pages/AdminSolicitudes.jsx';
import AdminClientes from '../features/clientes/pages/AdminClientes.jsx';
import AdminUsuarios from '../features/usuarios/pages/AdminUsuarios.jsx';
import AdminPlanes from '../features/planes/pages/AdminPlanes.jsx';
import AdminZonas from '../features/zonas/pages/AdminZonas.jsx';
import AdminFacturacion from '../features/facturacion/pages/AdminFacturacion.jsx';
import AdminTickets from '../features/tickets/pages/AdminTickets.jsx';
import AdminNoticias from '../features/noticias/pages/AdminNoticias.jsx';
import AdminReportes from '../features/reportes/pages/AdminReportes.jsx';
import AdminConfiguracion from '../features/configuracion/pages/AdminConfiguracion.jsx';
import AdminLoginLogs from '../features/auditoria/pages/AdminLoginLogs.jsx';

const avisos = {
  style: {
    background: 'var(--superficie)',
    color: 'var(--texto)',
    border: '1px solid var(--linea)',
    fontSize: '14px',
  },
};

const App = () => (
  <BrowserRouter>
    <Toaster position="top-right" toastOptions={avisos} />
    <Routes>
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
        <Route path="/factura/:codigo" element={<FacturaPublica />} />
        <Route path="*" element={<NoEncontrada />} />
      </Route>

      <Route path="/cliente" element={<PanelLayout rol="cliente" />}>
        <Route index element={<ClienteResumen />} />
        <Route path="servicio" element={<MiServicio />} />
        <Route path="facturas" element={<MisFacturas />} />
        <Route path="tickets" element={<ClienteTickets />} />
        <Route path="perfil" element={<MiPerfil />} />
      </Route>

      <Route path="/tecnico" element={<PanelLayout rol="tecnico" />}>
        <Route index element={<TecnicoTickets />} />
        <Route path="perfil" element={<MiPerfil />} />
      </Route>

      <Route path="/admin" element={<PanelLayout rol="admin" />}>
        <Route index element={<AdminDashboard />} />
        <Route path="solicitudes" element={<AdminSolicitudes />} />
        <Route path="clientes" element={<AdminClientes />} />
        <Route path="usuarios" element={<AdminUsuarios />} />
        <Route path="planes" element={<AdminPlanes />} />
        <Route path="zonas" element={<AdminZonas />} />
        <Route path="facturacion" element={<AdminFacturacion />} />
        <Route path="tickets" element={<AdminTickets />} />
        <Route path="noticias" element={<AdminNoticias />} />
        <Route path="reportes" element={<AdminReportes />} />
        <Route path="configuracion" element={<AdminConfiguracion />} />
        <Route path="login-logs" element={<AdminLoginLogs />} />
        <Route path="perfil" element={<MiPerfil />} />
      </Route>
    </Routes>
  </BrowserRouter>
);

export default App;
