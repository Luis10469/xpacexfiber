import { createContext, useContext, useState } from 'react';

const AuthContext = createContext();

const leerGuardado = () => {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  // Se lee al arrancar, no después: así ninguna pantalla alcanza a verse como si no hubiera sesión.
  const [user, setUser] = useState(leerGuardado);

  const guardar = (datos) => {
    localStorage.setItem('user', JSON.stringify(datos));
    setUser(datos);
  };

  const login = (datos, token) => {
    localStorage.setItem('token', token);
    guardar(datos);
  };

  // Tras editar el perfil, para que el nombre nuevo se vea en todo el panel.
  const actualizarUsuario = (cambios) => guardar({ ...user, ...cambios });

  // Al cambiar la contraseña el servidor cierra las demás sesiones y da un token nuevo para esta.
  const renovarSesion = (token) => localStorage.setItem('token', token);

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, actualizarUsuario, renovarSesion }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
