export interface CategoriaDocumento {
  id: number;
  nombre: string;
  codigo?: string;
  descripcion?: string;
  categoriaPadreId?: number | null;
  activo?: boolean;
  subcategorias?: CategoriaDocumento[];
  expandido?: boolean;
}

export interface Usuario {
  id: number;
  nombre: string;
  email?: string;
  rol?: string;
}