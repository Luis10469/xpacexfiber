/** Error de negocio que el controlador convierte a la respuesta pública existente. */
export class AppError extends Error {
  constructor(status, payload) {
    const detail = typeof payload === 'string' ? { message: payload } : payload;
    super(detail.message);
    this.name = 'AppError';
    this.status = status;
    this.payload = detail;
  }
}
