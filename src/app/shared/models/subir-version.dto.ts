export interface SubirVersionDto {
  documentoId: number;
  numeroVersion?: number | null;
  estado?: string | null;
  subidaPorId: number;
  fechaSubida?: Date | null;
  fechaValidacion?: Date | null;
}
