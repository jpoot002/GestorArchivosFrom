export interface Documento {
  id?: number;
  titulo: string;
  estado: string;
  fechaCreacion?: string;
  descripcion?: string;
  tipoDocumento?: string;
  institucion?: string;
  departamento?: string;
  consecutivoDocumento?: string;
  // Campos para creación/edición
  categoriaId?: number;
  creadoPorId?: number;
  categoria?: {
    id: number;
    nombre: string;
    descripcion?: string;
  };
}
