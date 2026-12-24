/** Marco de las páginas de cuenta: ingresar, registrarse y recuperar la contraseña. */
const PaginaCuenta = ({ titulo, descripcion, children, pie }) => (
  <div className="px-5 py-14 md:py-24 flex justify-center">
    <div className="w-full max-w-sm">
      <h1 className="font-titulo text-4xl">{titulo}</h1>
      {descripcion && <p className="text-suave mt-2 leading-relaxed">{descripcion}</p>}
      <div className="mt-8">{children}</div>
      {pie && <p className="text-sm text-suave mt-8 pt-6 border-t border-linea">{pie}</p>}
    </div>
  </div>
);

export default PaginaCuenta;
