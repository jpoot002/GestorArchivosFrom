export interface VersionDocumentoDetalle {
  id: number;
  documentoId: number;
  numeroVersion: number;
  nombreArchivo: string;
  rutaArchivo: string;
  tipoArchivo: string;
  tamanoBytes: number;
  estado: string;
  subidaPorId: number;
  fechaSubida: string;
  fechaValidacion?: string;
}
