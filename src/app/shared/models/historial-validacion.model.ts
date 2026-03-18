export interface HistorialValidacion {
  id?: number;
  documentoId: number;
  usuario: string;
  accion: 'Aprobado' | 'Rechazado' | 'Comentario';
  comentario?: string;
  fecha: string;
}
