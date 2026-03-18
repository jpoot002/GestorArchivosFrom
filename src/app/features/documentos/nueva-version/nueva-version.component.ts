import { Component, OnInit,signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { DocumentoService } from '../../../core/services/documento.service';
import { VersionDocumentoService } from '../../../core/services/version-documento.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { Documento } from '../../../shared/models/documento.model';
import { SubirVersionDto } from '../../../shared/models/subir-version.dto';
import { Usuario } from '../../../shared/models/categoria.model';
import { normalizeMimeType } from '../../../shared/utils/file.utils';

@Component({
  standalone: true,
  selector: 'app-nueva-version',
  templateUrl: './nueva-version.component.html',
  styleUrls: ['./nueva-version.component.css'],
  imports: [CommonModule, ReactiveFormsModule, RouterModule]
})
export class NuevaVersionComponent implements OnInit {
  form!: FormGroup;
  documento = signal<Documento | null>(null);
  loading = false;
  error: string | null = null;
  success = false;
  documentoId: number | null = null;
  selectedFile: File | null = null;
  normalizedFileType: string | null = null;
  usuarios: Usuario[] = [];
  successMessage = '';
  subidaBloqueada = signal(false);

  constructor(
    private fb: FormBuilder,
    private documentoService: DocumentoService,
    private versionDocumentoService: VersionDocumentoService,
    private usuarioService: UsuarioService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadUsuarios();
    this.route.paramMap.subscribe((params) => {
      const idFromCurrentRoute = params.get('id');
      const idFromParentRoute = this.route.parent?.snapshot.paramMap.get('id');
      const id = idFromCurrentRoute ?? idFromParentRoute;

      if (!id) {
        this.error = 'No se encontró el ID del documento en la ruta';
        return;
      }

      const parsedId = Number(id);
      if (Number.isNaN(parsedId) || parsedId <= 0) {
        this.error = 'ID de documento inválido';
        return;
      }

      this.documentoId = parsedId;
      this.loadDocumento(parsedId);
    });
  }




  initForm(): void {
    this.form = this.fb.group({
      archivo: [null, Validators.required],
      subidaPorId: [null, Validators.required]
    });
  }

  loadDocumento(id: number): void {
    this.error = null;
    this.documentoService.get(id).subscribe({
      next: (doc) => {
        this.documento.set(doc);
        const estadoDocumento = (doc.estado ?? '').toLowerCase();
        const permitido = estadoDocumento === 'abierto';
        this.subidaBloqueada.set(!permitido);

        if (!permitido) {
          this.error = 'Este documento está cerrado. Solo documentos en estado Abierto permiten subir nuevas versiones.';
        }
        console.log('✅ Documento cargado:', doc);
      },
      error: (err) => {
        this.error = 'Error al cargar documento: ' + err.message;
      }
    });
  }


  
  
  loadUsuarios(): void {
    this.usuarioService.getAll().subscribe({
      next: (usuarios) => {
        this.usuarios = usuarios;
      },
      error: (err) => {
        this.error = 'Error al cargar usuarios: ' + err.message;
      }
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile = input.files[0];
      this.normalizedFileType = normalizeMimeType(this.selectedFile.type);
      this.form.patchValue({ archivo: this.selectedFile });
      this.form.get('archivo')?.updateValueAndValidity();
    }
  }

  onSubmit(): void {
    if (this.subidaBloqueada()) {
      this.error = 'No se puede subir una versión: el documento está cerrado.';
      return;
    }

    if (!this.form.valid || !this.documentoId || !this.selectedFile) {
      this.error = 'Por favor completa todos los campos requeridos';
      return;
    }

    this.loading = true;
    this.error = null;
    this.success = false;

    // Obtener el ID del usuario del formulario
    const usuarioId = this.form.value.subidaPorId;

    const dto: SubirVersionDto = {
      documentoId: this.documentoId,
      subidaPorId: usuarioId,
      // Regla de negocio: toda version nueva inicia en Pendiente.
      estado: 'Pendiente',
      fechaSubida: new Date()
    };

    this.versionDocumentoService.subirVersion(dto, this.selectedFile)
      .pipe(
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe({
        next: (response: any) => {
          this.success = true;
          this.successMessage = response?.mensaje || 'Nueva versión subida correctamente.';
          console.log('Respuesta del servidor:', response);
          // Limpiar formulario después de guardado exitoso
          this.selectedFile = null;
          this.normalizedFileType = null;
          this.form.reset({ subidaPorId: null });
          // Auto-limpiar el mensaje después de 5 segundos
          setTimeout(() => {
            this.success = false;
            this.successMessage = '';
          }, 5000);
        },
        error: (err: any) => {
          console.error('Error al subir versión:', err);
          this.error = err.message || 'Error al subir la nueva versión';
        }
      });
  }
}
