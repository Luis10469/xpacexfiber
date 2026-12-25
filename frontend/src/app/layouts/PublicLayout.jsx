import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar/Navbar.jsx';
import Footer from '../../shared/components/Footer/Footer.jsx';

/** Plantilla de las páginas públicas. El pie solo va en la de inicio. */
const PublicLayout = () => {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen flex flex-col bg-fondo text-texto">
      <Navbar />
      <main className="flex-grow">
        <Outlet />
      </main>
      {pathname === '/' && <Footer />}
    </div>
  );
};

export default PublicLayout;
