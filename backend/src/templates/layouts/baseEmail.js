const LETRA = "font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;";

/**
 * Marco común de los correos. Va sin imágenes: así pesan poco, llegan rápido
 * y se leen igual aunque el programa de correo las bloquee.
 */
const baseEmail = ({ titulo, contenido }) => `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${titulo}</title>
</head>
<body style="margin:0;padding:0;background:#f5f1e8;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f1e8;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;text-align:left;">
<tr><td style="${LETRA}padding:0 4px 18px;font-size:17px;font-weight:700;letter-spacing:1px;color:#1f6b4f;">SPEFIBER</td></tr>
<tr><td style="${LETRA}background:#ffffff;border:1px solid #e0d9c8;border-radius:12px;padding:30px 26px;font-size:16px;line-height:1.6;color:#1e2a24;">
<h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:27px;line-height:1.25;font-weight:400;">${titulo}</h1>
${contenido}
</td></tr>
<tr><td style="${LETRA}padding:18px 4px 0;font-size:13px;line-height:1.5;color:#4c5a52;">Este correo es automático; no hace falta responderlo.</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

export const parrafo = (html) => `<p style="margin:0 0 16px;">${html}</p>`;

export const boton = (link, texto) =>
  `<p style="margin:24px 0;"><a href="${link}" style="display:inline-block;background:#1f6b4f;color:#ffffff;font-weight:600;text-decoration:none;padding:12px 24px;border-radius:999px;">${texto}</a></p>`;

export default baseEmail;
