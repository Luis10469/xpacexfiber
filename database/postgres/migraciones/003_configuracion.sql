-- Datos del negocio que el administrador cambia desde el panel (hoy, el WhatsApp).
-- Solo agrega; no modifica ni borra datos existentes.
CREATE TABLE IF NOT EXISTS configuracion (
  clave           VARCHAR(50) PRIMARY KEY,
  valor           TEXT,
  actualizado_por INT REFERENCES usuarios(id) ON DELETE SET NULL,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
