import * as repository from './loginLogs.repository.js';

export const registrarLogin = async ({
  usuario_id = null,
  correo,
  ip,
  navegador,
  estado
}) => {
  try {
    // Recortados al tamaño de su columna: un texto larguísimo no debe dejar el intento sin registrar.
    await repository.registrar(usuario_id, correo.slice(0, 100), ip, navegador?.slice(0, 300), estado);
  } catch (error) {
    console.error("Error registrando login:", error);
  }
};
export const getLoginLogs = async (filtros = {}) => {
  const antes = Number(filtros.antes);
  return repository.listar({
    buscar: typeof filtros.buscar === "string" ? filtros.buscar.trim() : "",
    resultado: filtros.resultado,
    antes: Number.isInteger(antes) && antes > 0 ? antes : null
  });
};
