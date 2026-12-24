import baseEmail, { boton, parrafo } from "../layouts/baseEmail.js";
import { escapeHtml } from "../../utils/escapeHtml.js";

const bienvenidaTemplate = ({ nombre, link }) =>
  baseEmail({
    titulo: "Tu cuenta está lista",
    contenido: [
      parrafo(`Hola, ${escapeHtml(nombre)}. Desde tu cuenta puedes pedir la instalación, ver tus facturas y pedir ayuda cuando algo falle.`),
      boton(link, "Entrar a mi cuenta"),
    ].join("\n"),
  });

export default bienvenidaTemplate;
