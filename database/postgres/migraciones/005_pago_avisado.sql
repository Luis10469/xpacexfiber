-- El cliente avisa que pagó y la factura espera a que la empresa lo confirme.
-- El estado no cambia hasta entonces: lo que solo está avisado no cuenta como cobrado.
-- Solo agrega; las facturas que ya existen quedan sin aviso.
ALTER TABLE facturas
  ADD COLUMN IF NOT EXISTS pago_avisado_en TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS pago_nota VARCHAR(200),
  ADD COLUMN IF NOT EXISTS pago_rechazo VARCHAR(200);
