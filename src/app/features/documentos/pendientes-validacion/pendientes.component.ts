import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CatalogoDocumentoItem, DocumentoService } from '../../../core/services/documento.service';
import { CategoriaService } from '../../../core/services/categoria.service';
import { Documento } from '../../../shared/models/documento.model';
import { CategoriaDocumento } from '../../../shared/models/categoria.model';
import { FormsModule } from '@angular/forms';
import { finalize, timeout } from 'rxjs/operators';

@Component({
  standalone: true,
  selector: 'app-pendientes',
  templateUrl: './pendientes.component.html',
  styleUrls: ['./pendientes.component.css'],
  imports: [CommonModule, RouterModule, FormsModule]
})
export class PendientesComponent implements OnInit {
  documentos = signal<Documento[]>([]);
  categorias = signal<CategoriaDocumento[]>([]);
  estadosDocumento = signal<CatalogoDocumentoItem[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);
  success = signal<string | null>(null);
  buscado = signal(false);

  filtros: {
    estado: string;
    categoriaId: number | null;
    titulo: string;
  } = {
    estado: '',
    categoriaId: null,
    titulo: ''
  };

  constructor(
    private documentoService: DocumentoService,
    private categoriaService: CategoriaService
  ) {}

  ngOnInit(): void {
    this.loadCategorias();
    this.loadEstadosDocumento();
  }

  loadCategorias(): void {
    this.categoriaService.getAll().subscribe({
      next: (items) => {
        this.categorias.set(items);
      },
      error: (err) => {
        this.error.set('Error al cargar categorías: ' + err.message);
      }
    });
  }

  loadEstadosDocumento(): void {
    this.documentoService.getEstadosDocumento().subscribe({
      next: (items) => {
        this.estadosDocumento.set(this.mapEstadosCatalog(items));
      },
      error: () => {
        // Mantener opciones mínimas para no bloquear el filtro si falla el catálogo.
        this.estadosDocumento.set([
          { codigo: 'Abierto', descripcion: 'Abierto' },
          { codigo: 'Cerrado', descripcion: 'Cerrado' }
        ]);
      }
    });
  }

  private mapEstadosCatalog(data: unknown): CatalogoDocumentoItem[] {
    const catalogData = this.extraerColeccion(data);
    if (!Array.isArray(catalogData)) {
      return [];
    }

    return catalogData
      .map((item) => this.toCatalogOption(item))
      .filter((item): item is CatalogoDocumentoItem => item !== null);
  }

  private extraerColeccion(source: unknown): unknown[] {
    if (Array.isArray(source)) {
      return source;
    }

    if (!source || typeof source !== 'object') {
      return [];
    }

    const payload = source as Record<string, unknown>;
    const clavesPosibles = ['items', 'data', 'resultados', 'catalogo', 'catalogos', 'result', 'value'];

    for (const [key, value] of Object.entries(payload)) {
      if (Array.isArray(value) && clavesPosibles.includes(key.toLowerCase())) {
        return value;
      }
    }

    for (const value of Object.values(payload)) {
      const nested = this.extraerColeccion(value);
      if (nested.length > 0) {
        return nested;
      }
    }

    return [];
  }

  private toCatalogOption(item: unknown): CatalogoDocumentoItem | null {
    if (typeof item === 'string') {
      return {
        codigo: item,
        descripcion: item
      };
    }

    if (!item || typeof item !== 'object') {
      return null;
    }

    const record = item as Record<string, unknown>;
    const codigoRaw =
      record['codigo'] ??
      record['Codigo'] ??
      record['valor'] ??
      record['Valor'] ??
      record['value'] ??
      record['Value'] ??
      record['id'] ??
      record['Id'];
    const descripcionRaw =
      record['descripcion'] ??
      record['Descripcion'] ??
      record['nombre'] ??
      record['Nombre'] ??
      record['label'] ??
      record['Label'] ??
      codigoRaw;

    if (codigoRaw === undefined || descripcionRaw === undefined) {
      return null;
    }

    return {
      codigo: String(codigoRaw),
      descripcion: String(descripcionRaw)
    };
  }

  buscar(): void {
    this.loading.set(true);
    this.error.set(null);

    const filtro: Record<string, string | number> = {};

    if (this.filtros.estado) {
      filtro['estado'] = this.filtros.estado;
    }

    if (this.filtros.categoriaId) {
      filtro['categoriaId'] = this.filtros.categoriaId;
    }

    const titulo = this.filtros.titulo.trim();
    if (titulo.length > 0) {
      filtro['titulo'] = titulo;
    }

    this.buscado.set(true);

    this.documentoService.buscar(filtro).pipe(
      timeout(30000),
      finalize(() => {
        this.loading.set(false);
      })
    ).subscribe({
      next: (response) => {
        this.documentos.set(this.extraerDocumentos(response));
      },
      error: (err) => {
        if (err?.name === 'TimeoutError') {
          this.error.set('La búsqueda tardó demasiado en responder. Intente nuevamente.');
        } else {
          this.error.set('Error al buscar documentos: ' + err.message);
        }
        this.documentos.set([]);
      }
    });
  }

  limpiarFiltros(): void {
    this.filtros = {
      estado: '',
      categoriaId: null,
      titulo: ''
    };
    this.documentos.set([]);
    this.buscado.set(false);
    this.error.set(null);
    this.loading.set(false);
  }

  private extraerDocumentos(response: unknown): Documento[] {
    const coleccion = this.buscarColeccion(response);
    return coleccion as Documento[];
  }

  private buscarColeccion(source: unknown): unknown[] {
    if (Array.isArray(source)) {
      return source;
    }

    if (!source || typeof source !== 'object') {
      return [];
    }

    const payload = source as Record<string, unknown>;
    const clavesPosibles = ['items', 'data', 'resultados', 'documentos', 'registros', 'result', 'value'];

    for (const [key, value] of Object.entries(payload)) {
      if (Array.isArray(value) && clavesPosibles.includes(key.toLowerCase())) {
        return value;
      }
    }

    for (const value of Object.values(payload)) {
      const nested = this.buscarColeccion(value);
      if (nested.length > 0) {
        return nested;
      }
    }

    return [];
  }

  puedeSubirVersion(doc: Documento): boolean {
    return (doc.estado ?? '').toLowerCase() === 'abierto';
  }

  getClaseEstado(doc: Documento): string {
    const estado = (doc.estado ?? '').toLowerCase();

    if (estado === 'abierto') return 'badge bg-success';
    if (estado === 'cerrado') return 'badge bg-dark';

    return 'badge bg-secondary';
  }

  alternarEstado(doc: Documento): void {
    const id = doc.id;
    if (!id) return;

    const estaAbierto = (doc.estado ?? '').toLowerCase() === 'abierto';
    const accion = estaAbierto ? 'cerrar' : 'abrir';
    const confirmMessage = `¿Está seguro de que desea ${accion} este documento?`;

    if (!confirm(confirmMessage)) return;

    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);

    this.documentoService.cerrar(id).pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: () => {
        this.success.set(`Documento ${estaAbierto ? 'cerrado' : 'abierto'} correctamente.`);
        if (this.buscado()) {
          this.buscar();
        }
      },
      error: (err) => {
        this.error.set('Error al cambiar estado del documento: ' + err.message);
      }
    });
  }

  delete(id: number | undefined): void {
    if (!id) return;

    const confirmMessage = '¿Está seguro de que desea eliminar este documento?\n\nEsta acción eliminará:\n• El documento completo\n• Todas las versiones del documento\n• Los archivos físicos asociados\n\nEsta acción NO se puede deshacer.';

    if (!confirm(confirmMessage)) return;

    this.documentoService.delete(id).subscribe({
      next: () => {
        if (this.buscado()) {
          this.buscar();
        }
      },
      error: (err) => this.error.set('Error al eliminar documento: ' + err.message)
    });
  }
}
