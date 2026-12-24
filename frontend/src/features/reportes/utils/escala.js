/** Marcas del eje, de 0 hasta cubrir `maximo`, en pasos redondos (1, 2 o 5 por potencia de 10). */
export const escalaLimpia = (maximo) => {
  if (!(maximo > 0)) return [0];
  const minimoPaso = maximo / 3;
  const potencia = 10 ** Math.floor(Math.log10(minimoPaso));
  const paso = Math.max(1, [1, 2, 5, 10].map((m) => m * potencia).find((p) => p >= minimoPaso));
  return Array.from({ length: Math.ceil(maximo / paso) + 1 }, (_, i) => i * paso);
};
