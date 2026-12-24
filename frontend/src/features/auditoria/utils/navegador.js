const NAVEGADORES = [
  [/Edg(A|iOS)?\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];

const SISTEMAS = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Mac OS X/, 'Mac'],
  [/Linux/, 'Linux'],
];

const nombreEn = (lista, texto) => lista.find(([patron]) => patron.test(texto))?.[1];

/** "Chrome en Windows", a partir del texto técnico que manda el navegador. */
export const describirNavegador = (texto) => {
  if (!texto) return 'Sin dato';
  const navegador = nombreEn(NAVEGADORES, texto) || 'Otro programa';
  const sistema = nombreEn(SISTEMAS, texto);
  return sistema ? `${navegador} en ${sistema}` : navegador;
};
