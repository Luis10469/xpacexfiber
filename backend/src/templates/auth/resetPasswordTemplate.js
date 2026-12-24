import baseEmail, { boton, parrafo } from "../layouts/baseEmail.js";
import { escapeHtml } from "../../utils/escapeHtml.js";

const resetPasswordTemplate = ({ nombre, link }) =>
  baseEmail({
    titulo: "Cambia tu contraseña",
    contenido: [
      parrafo(`Hola, ${escapeHtml(nombre)}. Pediste cambiar la contraseña de tu cuenta. Entra por este botón y escribe la nueva:`),
      boton(link, "Cambiar contraseña"),
      parrafo("El enlace sirve durante 30 minutos y una sola vez."),
      parrafo("Si no fuiste tú, no hagas nada: tu contraseña sigue igual."),
    ].join("\n"),
  });

export default resetPasswordTemplate;
