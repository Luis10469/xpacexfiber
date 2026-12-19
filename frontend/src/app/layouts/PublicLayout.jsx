import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar/Navbar.jsx';
import Footer from '../../shared/components/Footer/Footer.jsx';

const PublicLayout = () => (
  <div className="min-h-screen flex flex-col bg-fondo text-texto">
    <Navbar />
    <main className="flex-grow">
      <Outlet />
    </main>
    <Footer />
  </div>
);

export default PublicLayout;
