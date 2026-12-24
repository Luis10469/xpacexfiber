const PANELES = { admin: '/admin', tecnico: '/tecnico', cliente: '/cliente' };

/** Panel de entrada de cada rol. Con un rol desconocido, el inicio del sitio. */
export const panelDe = (rol) => PANELES[rol] || '/';
