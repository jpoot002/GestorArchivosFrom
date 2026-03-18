import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { DocumentoService } from '../../../core/services/documento.service';
import { CategoriaService } from '../../../core/services/categoria.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { Documento } from '../../../shared/models/documento.model';
import { CategoriaDocumento, Usuario } from '../../../shared/models/categoria.model';
import { normalizeMimeType } from '../../../shared/utils/file.utils';

interface CatalogOption {
  codigo: string;
  descripcion: string;
}

@Component({
  standalone: true,
  selector: 'app-subir-documento',
  templateUrl: './subir-documento.component.html',
  styleUrls: ['./subir-documento.component.css'],
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterModule]
})
export class SubirDocumentoComponent implements OnInit {
  form!: FormGroup;
  loading = false;
  successError: string | null = null;
  success = false;
  isEditing = false;
  documentoId: number | null = null;
  selectedFile: File | null = null;
  normalizedFileType: string | null = null;
  categorias: CategoriaDocumento[] = [];
  usuarios: Usuario[] = [];
  tiposDocumento = signal<CatalogOption[]>([]);
  instituciones = signal<CatalogOption[]>([]);
  departamentos = signal<CatalogOption[]>([]);
  estadosDocumento = signal<CatalogOption[]>([]);
  estadosVersion = signal<CatalogOption[]>([]);
  successMessage = ''; // Mensaje de éxito del servidor

  constructor(
    private fb: FormBuilder,
    private documentoService: DocumentoService,
    private categoriaService: CategoriaService,
    private usuarioService: UsuarioService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadCategorias();
    this.loadUsuarios();
    this.loadTiposDocumento();
    this.loadInstituciones();
    this.loadDepartamentos();
    this.loadEstadosDocumento();
    this.loadEstadosVersion();
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.isEditing = true;
        this.documentoId = +id;
        this.form.get('estadoVersionInicial')?.clearValidators();
        this.form.get('estadoVersionInicial')?.updateValueAndValidity();
        this.loadDocumento(+id);
      }
    });
  }

  initForm(): void {
    this.form = this.fb.group({
      Titulo: ['', [Validators.required, Validators.minLength(3)]],
      descripcion: ['', [Validators.required, Validators.pattern(/\S+/)]],
      tipoDocumento: ['', Validators.required],
      institucion: ['', Validators.required],
      departamento: ['', Validators.required],
      consecutivoDocumento: ['001', [Validators.required, Validators.maxLength(10)]],
      categoriaId: ['', Validators.required],
      creadoPorId: ['', Validators.required],
      estado: ['', Validators.required],
      estadoVersionInicial: ['', Validators.required]
    });
  }

  loadTiposDocumento(): void {
    this.documentoService.getTiposDocumento().subscribe({
      next: (tipos) => {
        this.tiposDocumento.set(this.mapCatalogOptions(tipos));
      },
      error: (err) => {
        this.tiposDocumento.set([]);
        this.successError = 'Error al cargar tipos de documento: ' + err.message;
      }
    });
  }

  loadInstituciones(): void {
    this.documentoService.getInstituciones().subscribe({
      next: (instituciones) => {
        this.instituciones.set(this.mapCatalogOptions(instituciones));
      },
      error: (err) => {
        this.instituciones.set([]);
        this.successError = 'Error al cargar instituciones: ' + err.message;
      }
    });
  }

  loadDepartamentos(): void {
    this.documentoService.getDepartamentos().subscribe({
      next: (departamentos) => {
        this.departamentos.set(this.mapCatalogOptions(departamentos));
      },
      error: (err) => {
        this.departamentos.set([]);
        this.successError = 'Error al cargar departamentos: ' + err.message;
      }
    });
  }

  loadEstadosDocumento(): void {
    this.documentoService.getEstadosDocumento().subscribe({
      next: (estados) => {
        this.estadosDocumento.set(this.mapCatalogOptions(estados));
      },
      error: (err) => {
        this.estadosDocumento.set([]);
        this.successError = 'Error al cargar estados de documento: ' + err.message;
      }
    });
  }

  loadEstadosVersion(): void {
    this.documentoService.getEstadosVersion().subscribe({
      next: (estados) => {
        this.estadosVersion.set(this.mapCatalogOptions(estados));
      },
      error: (err) => {
        this.estadosVersion.set([]);
        this.successError = 'Error al cargar estados de version: ' + err.message;
      }
    });
  }

  loadDocumento(id: number): void {
    this.documentoService.get(id).subscribe({
      next: (doc) => {
        const docAny = doc as unknown as Record<string, unknown>;
        this.form.patchValue({
          Titulo: this.stringValue(docAny, ['Titulo', 'titulo']),
          descripcion: this.stringValue(docAny, ['descripcion', 'Descripcion']),
          tipoDocumento: this.stringValue(docAny, ['tipoDocumento', 'TipoDocumento']),
          institucion: this.stringValue(docAny, ['institucion', 'Institucion']) || 'MUJ',
          departamento: this.stringValue(docAny, ['departamento', 'Departamento']),
          consecutivoDocumento: this.stringValue(docAny, ['consecutivoDocumento', 'ConsecutivoDocumento']) || '001',
          categoriaId: this.numberValue(docAny, ['categoriaId', 'CategoriaId']),
          creadoPorId: this.numberValue(docAny, ['creadoPorId', 'CreadoPorId']),
          estado: this.stringValue(docAny, ['estado', 'Estado']) || 'Abierto'
        });
      },
      error: (err) => {
        this.successError = 'Error al cargar documento: ' + err.message;
      }
    });
  }

  loadCategorias(): void {
    this.categoriaService.getAll().subscribe({
      next: (categorias) => {
        this.categorias = categorias;
      },
      error: (err) => {
        this.successError = 'Error al cargar categorías: ' + err.message;
      }
    });
  }

  loadUsuarios(): void {
    this.usuarioService.getAll().subscribe({
      next: (usuarios) => {
        this.usuarios = usuarios;
      },
      error: (err) => {
        this.successError = 'Error al cargar usuarios: ' + err.message;
      }
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files;

    if (files && files.length > 0) {
      this.selectedFile = files[0];
      this.normalizedFileType = normalizeMimeType(this.selectedFile.type);
      
      // Auto-rellenar título con el nombre del archivo
      this.form.patchValue({
        Titulo: this.selectedFile.name
      });
    }
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.successError = 'Por favor completa todos los campos requeridos';
      return;
    }

    this.loading = true;
    this.successError = null;
    this.success = false;

    const formValue = this.form.value;
    const descripcionNormalizada =
      typeof formValue.descripcion === 'string' && formValue.descripcion.trim().length > 0
        ? formValue.descripcion
        : ' ';

    const payload = {
      Titulo: formValue.Titulo,
      descripcion: descripcionNormalizada,
      tipoDocumento: formValue.tipoDocumento,
      institucion: formValue.institucion,
      departamento: formValue.departamento,
      consecutivoDocumento: formValue.consecutivoDocumento,
      categoriaId: formValue.categoriaId,
      creadoPorId: formValue.creadoPorId,
      estado: formValue.estado
    } as Partial<Documento> & { Titulo: string };

    if (this.isEditing && this.documentoId) {
      // Editar documento
      this.documentoService.update(this.documentoId, payload).subscribe({
        next: (response) => {
          this.loading = false;
          this.success = true;
          
          setTimeout(() => {
            this.success = false;
          }, 5000);
        },
        error: (err) => {
          this.loading = false;
          this.successError = err.message || 'Error al actualizar el documento';
        }
      });
    } else {
      // Crear documento
      const payloadCreacion = {
        ...payload,
        estadoVersionInicial: formValue.estadoVersionInicial
      };

      this.documentoService.create(payloadCreacion, this.selectedFile).subscribe({
        next: (response: any) => {
          this.loading = false;
          this.success = true;
          // Guardar el mensaje del servidor
          this.successMessage = response?.mensaje || 'Documento guardado correctamente.';
          
          // Limpiar formulario después de guardado exitoso
          this.selectedFile = null;
          this.form.reset({
            tipoDocumento: '',
            institucion: '',
            departamento: '',
            consecutivoDocumento: '001',
            estado: '',
            estadoVersionInicial: '',
            categoriaId: '',
            creadoPorId: ''
          });
          
          // Auto-limpiar el mensaje después de 5 segundos
          setTimeout(() => {
            this.success = false;
            this.successMessage = '';
          }, 5000);
        },
        error: (err: any) => {
          this.loading = false;
          this.successError = err.message || 'Error al guardar el documento';
        }
      });
    }
  }

  private mapCatalogOptions(data: unknown): CatalogOption[] {
    const catalogData = this.extraerColeccion(data);
    if (!Array.isArray(catalogData)) {
      return [];
    }

    const mapped = catalogData
      .map((item) => this.toCatalogOption(item))
      .filter((item): item is CatalogOption => item !== null);

    return mapped;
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

  private toCatalogOption(item: unknown): CatalogOption | null {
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

  private stringValue(data: Record<string, unknown>, keys: string[]): string {
    for (const key of keys) {
      const value = data[key];
      if (typeof value === 'string') {
        return value;
      }
    }

    return '';
  }

  private numberValue(data: Record<string, unknown>, keys: string[]): number | null {
    for (const key of keys) {
      const value = data[key];
      if (typeof value === 'number') {
        return value;
      }

      if (typeof value === 'string' && value.trim() !== '' && !Number.isNaN(Number(value))) {
        return Number(value);
      }
    }

    return null;
  }
}
