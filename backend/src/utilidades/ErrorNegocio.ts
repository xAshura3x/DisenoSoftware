export class ErrorNegocio extends Error {
  constructor(
    mensaje: string,
    public readonly estado: number = 400,
  ) {
    super(mensaje);
    this.name = 'ErrorNegocio';
  }
}
