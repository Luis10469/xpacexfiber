import * as repository from './loginLogs.repository.js';

export const registrarLogin = async ({
  usuario_id = null,
  correo,
  ip,
  navegador,
  estado
}) => {
  try {
    await repository.registrar(usuario_id, correo, ip, navegador, estado);
  } catch (error) {
    console.error("Error registrando login:", error);
  }
};
export const getLoginLogs = async () => {
  const rows = await repository.listar();
  return rows;
};
