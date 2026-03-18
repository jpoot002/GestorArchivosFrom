import { AfterViewInit, ChangeDetectionStrategy, Component, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CategoriaService } from '../../../core/services/categoria.service';
import { ArbolCategoriasComponent } from '../../../shared/components/arbol-categorias/arbol-categorias.component';
import { CategoriaDocumento } from '../../../shared/models/categoria.model';

@Component({
  selector: 'app-editar-arbol',
  imports: [CommonModule, RouterModule, ArbolCategoriasComponent],
  templateUrl: './editar-arbol.component.html',
  styleUrl: './editar-arbol.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EditarArbolComponent implements AfterViewInit {
  private readonly categoriaService = inject(CategoriaService);
  @ViewChild('arbolCategorias') arbolCategorias?: ArbolCategoriasComponent;

  categoriaSeleccionada = signal<number | null>(null);
  categoriaSeleccionadaDetalle = signal<CategoriaDocumento | null>(null);
  mostrarFormularioAgregar = signal(false);
  mostrarFormularioEditar = signal(false);
  operando = signal(false);
  error = signal<string | null>(null);
  mensaje = signal<string | null>(null);
  nuevaCategoriaNombre = signal('');
  nuevaCategoriaCodigo = signal('');
  nuevaCategoriaDescripcion = signal('');
  nuevaCategoriaEsRaiz = signal(false);
  editarCategoriaNombre = signal('');
  editarCategoriaDescripcion = signal('');
  editarCategoriaActiva = signal(true);

  ngAfterViewInit(): void {
    // Esta pantalla siempre abre el arbol en modo edicion.
    if (this.arbolCategorias && !this.arbolCategorias.modoEdicion()) {
      this.arbolCategorias.toggleModoEdicion();
    }
  }

  onCategoriaSeleccionada(categoriaId: number): void {
    this.categoriaSeleccionada.set(categoriaId);
    this.error.set(null);
    this.mensaje.set(null);
    this.mostrarFormularioAgregar.set(false);
    this.mostrarFormularioEditar.set(false);
    this.categoriaSeleccionadaDetalle.set(this.arbolCategorias?.getCategoriaById(categoriaId) ?? null);

    this.categoriaService.getById(categoriaId).subscribe({
      next: (detalle) => this.categoriaSeleccionadaDetalle.set(detalle),
      error: () => {
        // Keep tree local selection details if API detail request fails.
      }
    });
  }

  onNombreInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.nuevaCategoriaNombre.set(input.value);
  }

  onDescripcionInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.nuevaCategoriaDescripcion.set(input.value);
  }

  onCodigoInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.nuevaCategoriaCodigo.set(input.value);
  }

  onEditarNombreInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.editarCategoriaNombre.set(input.value);
  }

  onEditarDescripcionInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.editarCategoriaDescripcion.set(input.value);
  }

  onEditarEstadoChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.editarCategoriaActiva.set(select.value === 'true');
  }

  abrirFormularioEditar(): void {
    if (!this.categoriaSeleccionada()) {
      this.error.set('Selecciona un catálogo primero.');
      return;
    }

    const detalle = this.arbolCategorias?.getCategoriaById(this.categoriaSeleccionada() as number)
      ?? this.categoriaSeleccionadaDetalle();

    if (!detalle) {
      this.error.set('No se pudo cargar el catálogo seleccionado.');
      return;
    }

    this.error.set(null);
    this.mensaje.set(null);
    this.mostrarFormularioAgregar.set(false);
    this.categoriaSeleccionadaDetalle.set(detalle);
    this.editarCategoriaNombre.set(detalle.nombre ?? '');
    this.editarCategoriaDescripcion.set(detalle.descripcion ?? '');
    this.editarCategoriaActiva.set(detalle.activo ?? true);
    this.mostrarFormularioEditar.set(true);
  }

  abrirFormularioAgregar(): void {
    if (!this.categoriaSeleccionada()) {
      this.error.set('Selecciona un catálogo para agregar un subnivel.');
      return;
    }

    this.error.set(null);
    this.mensaje.set(null);
    this.mostrarFormularioEditar.set(false);
    this.nuevaCategoriaEsRaiz.set(false);
    this.mostrarFormularioAgregar.set(true);
  }

  abrirFormularioAgregarRaiz(): void {
    this.error.set(null);
    this.mensaje.set(null);
    this.mostrarFormularioEditar.set(false);
    this.nuevaCategoriaEsRaiz.set(true);
    this.mostrarFormularioAgregar.set(true);
  }

  cancelarAgregar(): void {
    this.nuevaCategoriaNombre.set('');
    this.nuevaCategoriaCodigo.set('');
    this.nuevaCategoriaDescripcion.set('');
    this.nuevaCategoriaEsRaiz.set(false);
    this.mostrarFormularioAgregar.set(false);
  }

  cancelarEditar(): void {
    this.editarCategoriaNombre.set('');
    this.editarCategoriaDescripcion.set('');
    this.editarCategoriaActiva.set(true);
    this.mostrarFormularioEditar.set(false);
  }

  guardarNuevaCategoria(): void {
    const categoriaPadreId = this.nuevaCategoriaEsRaiz() ? null : this.categoriaSeleccionada();
    const nombre = this.nuevaCategoriaNombre().trim();
    const codigo = this.nuevaCategoriaCodigo().trim();
    const descripcion = this.nuevaCategoriaDescripcion().trim();

    if (!this.nuevaCategoriaEsRaiz() && !categoriaPadreId) {
      this.error.set('Selecciona un catálogo para agregar un subnivel.');
      return;
    }

    if (!nombre) {
      this.error.set('El nombre de la categoría es obligatorio.');
      return;
    }

    if (!codigo) {
      this.error.set('El codigo de la categoría es obligatorio.');
      return;
    }

    this.operando.set(true);
    this.error.set(null);
    this.mensaje.set(null);

    this.categoriaService.create({
      nombre,
      codigo,
      descripcion: descripcion || undefined,
      categoriaPadreId: categoriaPadreId ?? undefined
    }).subscribe({
      next: () => {
        this.operando.set(false);
        this.mensaje.set(
          this.nuevaCategoriaEsRaiz()
            ? `Categoría raíz "${nombre}" creada correctamente.`
            : `Subnivel "${nombre}" agregado correctamente.`
        );
        this.cancelarAgregar();
        this.arbolCategorias?.cargarArbol(true);
      },
      error: (err) => {
        this.operando.set(false);
        this.error.set(err?.error?.error ?? err?.error?.mensaje ?? 'No se pudo agregar la categoría.');
      }
    });
  }

  eliminarSeleccionada(): void {
    const id = this.categoriaSeleccionada();
    const detalle = this.categoriaSeleccionadaDetalle();

    if (!id) {
      this.error.set('Selecciona un catálogo para eliminar.');
      return;
    }

    const nombre = detalle?.nombre ?? `#${id}`;
    if (!confirm(`¿Seguro que deseas inactivar la categoría "${nombre}"?`)) {
      return;
    }

    this.operando.set(true);
    this.error.set(null);
    this.mensaje.set(null);

    this.categoriaService.delete(id).subscribe({
      next: () => {
        this.operando.set(false);
        this.mensaje.set('Categoría inactivada correctamente.');
        this.categoriaSeleccionada.set(null);
        this.categoriaSeleccionadaDetalle.set(null);
        this.cancelarAgregar();
        this.cancelarEditar();
        this.arbolCategorias?.limpiarSeleccion();
        this.arbolCategorias?.cargarArbol(true);
      },
      error: (err) => {
        this.operando.set(false);
        this.error.set(err?.error?.error ?? err?.error?.mensaje ?? 'No se pudo eliminar la categoría.');
      }
    });
  }

  guardarEdicion(): void {
    const id = this.categoriaSeleccionada();
    const detalle = this.categoriaSeleccionadaDetalle();
    const nombre = this.editarCategoriaNombre().trim();
    const descripcion = this.editarCategoriaDescripcion().trim();

    if (!id) {
      this.error.set('Selecciona un catálogo para editar.');
      return;
    }

    if (!nombre) {
      this.error.set('El nombre de la categoría es obligatorio.');
      return;
    }

    this.operando.set(true);
    this.error.set(null);
    this.mensaje.set(null);

    this.categoriaService.update(id, {
      nombre,
      descripcion: descripcion || undefined,
      activo: this.editarCategoriaActiva()
    }).subscribe({
      next: (categoriaActualizada) => {
        this.operando.set(false);
        this.mensaje.set('Categoría actualizada correctamente.');
        this.categoriaSeleccionadaDetalle.set(categoriaActualizada);
        this.cancelarEditar();
        this.arbolCategorias?.cargarArbol(true);
      },
      error: (err) => {
        this.operando.set(false);
        this.error.set(err?.error?.error ?? err?.error?.mensaje ?? 'No se pudo actualizar la categoría.');
      }
    });
  }
}
