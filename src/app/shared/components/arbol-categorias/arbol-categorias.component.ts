import { ChangeDetectionStrategy, Component, OnInit, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CategoriaService } from '../../../core/services/categoria.service';
import { CategoriaDocumento } from '../../models/categoria.model';

@Component({
  selector: 'app-arbol-categorias',
  imports: [CommonModule],
  templateUrl: './arbol-categorias.component.html',
  styleUrl: './arbol-categorias.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ArbolCategoriasComponent implements OnInit {
  private readonly categoriaService = inject(CategoriaService);
  mostrarControlesEdicion = input(true);
  ocultarInactivos = input(false);

  carpetas = signal<CategoriaDocumento[]>([]);
  cargando = signal(false);
  error = signal<string | null>(null);
  mensaje = signal<string | null>(null);
  operando = signal(false);
  categoriaSeleccionada = signal<number | null>(null);
  modoEdicion = signal(false);
  mostrarFormularioNuevaCategoria = signal(false);
  nuevaCategoriaNombre = signal('');
  nuevaCategoriaDescripcion = signal('');
  nuevaCategoriaPadreId = signal<number | null>(null);
  
  // Output event para notificar selección de categoría
  onCategoriaSeleccionada = output<number>();

  ngOnInit(): void {
    this.cargarArbol();
  }

  cargarArbol(keepState = true): void {
    const expandedIds = keepState ? this.collectExpandedIds(this.carpetas()) : [];
    const selectedId = keepState ? this.categoriaSeleccionada() : null;

    this.cargando.set(true);
    this.error.set(null);
    
    this.categoriaService.getAll().subscribe({
      next: (data) => {
        const categoriasVisibles = this.ocultarInactivos()
          ? data.filter((categoria) => categoria.activo !== false)
          : data;

        const arbol = this.buildTree(categoriasVisibles);
        if (expandedIds.length > 0) {
          this.applyExpandedState(arbol, new Set(expandedIds));
        }

        if (selectedId && !this.existsNode(arbol, selectedId)) {
          this.categoriaSeleccionada.set(null);
        }

        this.carpetas.set(arbol);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error('Error al cargar categorías:', err);
        this.error.set('Error al cargar las categorías');
        this.cargando.set(false);
      }
    });
  }

  buildTree(data: CategoriaDocumento[]): CategoriaDocumento[] {
    const map = new Map<number, CategoriaDocumento>();
    const roots: CategoriaDocumento[] = [];

    // Inicializar nodos
    data.forEach(c => {
      c.subcategorias = [];
      c.expandido = false;
      map.set(c.id, c);
    });

    // Construir árbol
    data.forEach(c => {
      if (c.categoriaPadreId) {
        const parent = map.get(c.categoriaPadreId);
        if (parent) {
          parent.subcategorias?.push(c);
        }
      } else {
        roots.push(c);
      }
    });

    return roots;
  }

  private collectExpandedIds(nodes: CategoriaDocumento[]): number[] {
    const expandedIds: number[] = [];
    for (const node of nodes) {
      if (node.expandido) {
        expandedIds.push(node.id);
      }
      if (node.subcategorias?.length) {
        expandedIds.push(...this.collectExpandedIds(node.subcategorias));
      }
    }
    return expandedIds;
  }

  private applyExpandedState(nodes: CategoriaDocumento[], expandedIds: Set<number>): void {
    for (const node of nodes) {
      node.expandido = expandedIds.has(node.id);
      if (node.subcategorias?.length) {
        this.applyExpandedState(node.subcategorias, expandedIds);
      }
    }
  }

  private existsNode(nodes: CategoriaDocumento[], id: number): boolean {
    for (const node of nodes) {
      if (node.id === id) {
        return true;
      }

      if (node.subcategorias?.length && this.existsNode(node.subcategorias, id)) {
        return true;
      }
    }

    return false;
  }

  private findNodeById(nodes: CategoriaDocumento[], id: number): CategoriaDocumento | null {
    for (const node of nodes) {
      if (node.id === id) {
        return node;
      }

      if (node.subcategorias?.length) {
        const match = this.findNodeById(node.subcategorias, id);
        if (match) {
          return match;
        }
      }
    }

    return null;
  }

  getCategoriaById(id: number): CategoriaDocumento | null {
    return this.findNodeById(this.carpetas(), id);
  }

  toggle(carpeta: CategoriaDocumento, event?: Event): void {
    event?.stopPropagation();
    carpeta.expandido = !carpeta.expandido;
  }

  seleccionarCategoria(carpeta: CategoriaDocumento, event?: Event): void {
    event?.stopPropagation();
    this.categoriaSeleccionada.set(carpeta.id);
    this.onCategoriaSeleccionada.emit(carpeta.id);
  }

  limpiarSeleccion(): void {
    this.categoriaSeleccionada.set(null);
  }

  toggleModoEdicion(): void {
    this.modoEdicion.update((valorActual) => !valorActual);
    this.mensaje.set(null);
    if (!this.modoEdicion()) {
      this.cancelarNuevaCategoria();
    }
  }

  iniciarNuevaCategoriaRaiz(event?: Event): void {
    event?.stopPropagation();
    this.mensaje.set(null);
    this.nuevaCategoriaPadreId.set(null);
    this.mostrarFormularioNuevaCategoria.set(true);
  }

  iniciarNuevaCategoriaHijo(carpeta: CategoriaDocumento, event?: Event): void {
    event?.stopPropagation();
    carpeta.expandido = true;
    this.mensaje.set(null);
    this.nuevaCategoriaPadreId.set(carpeta.id);
    this.mostrarFormularioNuevaCategoria.set(true);
  }

  onNombreInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.nuevaCategoriaNombre.set(input.value);
  }

  onDescripcionInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.nuevaCategoriaDescripcion.set(input.value);
  }

  cancelarNuevaCategoria(event?: Event): void {
    event?.stopPropagation();
    this.nuevaCategoriaNombre.set('');
    this.nuevaCategoriaDescripcion.set('');
    this.nuevaCategoriaPadreId.set(null);
    this.mostrarFormularioNuevaCategoria.set(false);
  }

  guardarNuevaCategoria(event?: Event): void {
    event?.stopPropagation();
    const nombre = this.nuevaCategoriaNombre().trim();
    const descripcion = this.nuevaCategoriaDescripcion().trim();

    if (!nombre) {
      this.error.set('El nombre de la categoría es obligatorio.');
      return;
    }

    this.operando.set(true);
    this.error.set(null);

    this.categoriaService.create({
      nombre,
      descripcion: descripcion || undefined,
      categoriaPadreId: this.nuevaCategoriaPadreId()
    }).subscribe({
      next: () => {
        this.mensaje.set('Categoría guardada correctamente.');
        this.cancelarNuevaCategoria();
        this.cargarArbol(true);
        this.operando.set(false);
      },
      error: (err) => {
        console.error('Error al guardar categoría:', err);
        this.error.set(err?.error?.error ?? err?.error?.mensaje ?? 'No se pudo guardar la categoría.');
        this.operando.set(false);
      }
    });
  }

  eliminarCategoria(carpeta: CategoriaDocumento, event?: Event): void {
    event?.stopPropagation();

    const tieneHijos = !!carpeta.subcategorias?.length;
    const mensajeConfirmacion = tieneHijos
      ? `La categoría "${carpeta.nombre}" tiene subniveles. ¿Seguro que deseas inactivarla?`
      : `¿Seguro que deseas inactivar la categoría "${carpeta.nombre}"?`;

    if (!confirm(mensajeConfirmacion)) {
      return;
    }

    this.operando.set(true);
    this.error.set(null);
    this.mensaje.set(null);

    this.categoriaService.delete(carpeta.id).subscribe({
      next: () => {
        if (this.categoriaSeleccionada() === carpeta.id) {
          this.categoriaSeleccionada.set(null);
        }
        this.mensaje.set('Categoría inactivada correctamente.');
        this.cargarArbol(true);
        this.operando.set(false);
      },
      error: (err) => {
        console.error('Error al eliminar categoría:', err);
        this.error.set(err?.error?.error ?? err?.error?.mensaje ?? 'No se pudo eliminar la categoría.');
        this.operando.set(false);
      }
    });
  }

  seedEstructuraBase(): void {
    if (confirm('¿Deseas generar la estructura base de categorías?')) {
      this.cargando.set(true);
      this.error.set(null);
      this.mensaje.set(null);
      this.categoriaService.seedEstructuraBase().subscribe({
        next: () => {
          this.mensaje.set('Estructura base generada correctamente.');
          this.cargarArbol(true);
        },
        error: (err) => {
          console.error('Error al generar estructura base:', err);
          this.error.set('Error al generar la estructura base');
          this.cargando.set(false);
        }
      });
    }
  }
}
