import { Component, OnInit, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { DocumentoService } from '../../../core/services/documento.service';
import { CategoriaService } from '../../../core/services/categoria.service';
import { ArbolCategoriasComponent } from '../../../shared/components/arbol-categorias/arbol-categorias.component';
import { Documento } from '../../../shared/models/documento.model';
import { CategoriaDocumento } from '../../../shared/models/categoria.model';

@Component({
  standalone: true,
  selector: 'app-lista-documentos',
  templateUrl: './lista-documentos.component.html',
  styleUrls: ['./lista-documentos.component.css'],
  imports: [CommonModule, RouterModule, ArbolCategoriasComponent]
})
export class ListaDocumentosComponent implements OnInit {
  @ViewChild('arbolCategorias') arbolCategorias?: ArbolCategoriasComponent;
  
  documentos = signal<Documento[]>([]);
  categorias = signal<CategoriaDocumento[]>([]);
  categoriaSeleccionada = signal<number | null>(null);
  loading = signal(false);
  error = signal<string | null>(null);

  constructor(
    private documentoService: DocumentoService,
    private categoriaService: CategoriaService
  ) {}

  ngOnInit(): void {
    this.loadCategorias();
  }

  loadCategorias(): void {
    this.categoriaService.getAll().subscribe({
      next: (data) => {
        this.categorias.set(data);
      },
      error: (err) => {
        console.error('Error al cargar categorías:', err);
      }
    });
  }

  loadDocumentos(): void {
    this.loading.set(true);
    this.error.set(null);
    
    this.documentoService.list().subscribe({
      next: (data) => {
        this.documentos.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar documentos: ' + err.message);
        this.loading.set(false);
      }
    });
  }

  loadDocumentosPorCategoria(categoriaId: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.categoriaSeleccionada.set(categoriaId);
    
    this.documentoService.getByCategoria(categoriaId).subscribe({
      next: (data) => {
        this.documentos.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar documentos: ' + err.message);
        this.loading.set(false);
      }
    });
  }

  onCategoriaSeleccionada(categoriaId: number): void {
    this.loadDocumentosPorCategoria(categoriaId);
  }

  verTodosLosDocumentos(): void {
    this.categoriaSeleccionada.set(null);
    this.documentos.set([]);
    this.arbolCategorias?.limpiarSeleccion();
  }

  getDocumentosFiltrados(): Documento[] {
    return this.documentos();
  }

  getNombreCategoria(categoriaId?: number): string {
    if (!categoriaId) return 'Sin categoría';
    const categoria = this.categorias().find(c => c.id === categoriaId);
    return categoria?.nombre || 'Desconocida';
  }

  puedeSubirVersion(doc: Documento): boolean {
    return (doc.estado ?? '').toLowerCase() === 'abierto';
  }

  getClaseEstado(doc: Documento): string {
    const estado = (doc.estado ?? '').toLowerCase();

    if (estado === 'abierto') return 'badge bg-success';
    if (estado === 'cerrado') return 'badge bg-dark';
    if (estado === 'borrador') return 'badge bg-secondary';
    if (estado === 'enrevision') return 'badge bg-warning';
    if (estado === 'validado') return 'badge bg-success';
    if (estado === 'rechazado') return 'badge bg-danger';

    return 'badge bg-secondary';
  }

  delete(id: number | undefined): void {
    if (!id) return;
    
    const confirmMessage = '¿Está seguro de que desea eliminar este documento?\n\nEsta acción eliminará:\n• El documento completo\n• Todas las versiones del documento\n• Los archivos físicos asociados\n\nEsta acción NO se puede deshacer.';
    
    if (!confirm(confirmMessage)) return;
    
    this.documentoService.delete(id).subscribe({
      next: () => {
        // Si hay una categoría seleccionada, recargar documentos de esa categoría
        if (this.categoriaSeleccionada()) {
          this.loadDocumentosPorCategoria(this.categoriaSeleccionada()!);
        }
      },
      error: (err) => this.error.set('Error al eliminar documento: ' + err.message)
    });
  }
}