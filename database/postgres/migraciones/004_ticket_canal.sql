-- Por dónde pidió el cliente que lo atiendan: en el sitio o por WhatsApp.
-- Solo agrega; los tickets que ya existen quedan en el sitio.
ALTER TABLE tickets
  ADD COLUMN IF NOT EXISTS canal VARCHAR(10) NOT NULL DEFAULT 'app'
  CHECK (canal IN ('app', 'whatsapp'));
