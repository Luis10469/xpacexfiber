/** Logo de SPEFIBER: tres hilos de fibra y el nombre. */
const Marca = ({ className = '' }) => (
  <span className={`inline-flex items-center gap-2.5 text-texto ${className}`}>
    <svg width="26" height="18" viewBox="0 0 26 18" aria-hidden="true">
      <path
        d="M2 4h14M2 9h22M2 14h10"
        stroke="var(--acento)"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
    <span className="font-extrabold tracking-[0.08em] text-[17px]">SPEFIBER</span>
  </span>
);

export default Marca;
