const PANELES = { admin: '/admin', tecnico: '/tecnico', cliente: '/cliente' };

/** Panel de entrada de cada rol. Con un rol desconocido, el inicio del sitio. */
export const panelDe = (rol) => PANELES[rol] || '/';

/** A dónde se llega al ingresar: a la página que pedía la sesión, si es del panel de su rol; si no, a su panel. */
export const alIngresar = (rol, volver) =>
  PANELES[rol] && volver?.startsWith(`${PANELES[rol]}/`) ? volver : panelDe(rol);
