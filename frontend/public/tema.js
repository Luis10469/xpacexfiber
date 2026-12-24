// Aplica el modo guardado (o el del sistema) antes de pintar, para que no parpadee.
// Va en su propio archivo porque el sitio publicado no deja correr código dentro del HTML.
(function () {
  try {
    var tema = localStorage.getItem('tema');
    if (tema === 'oscuro' || (!tema && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
