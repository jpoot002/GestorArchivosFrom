import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { DocumentoService } from '../../../core/services/documento.service';
import { VersionDocumentoService } from '../../../core/services/version-documento.service';
import { Documento } from '../../../shared/models/documento.model';
import { VersionDocumentoDetalle } from '../../../shared/models/version-documento-detalle.model';

@Component({
  standalone: true,
  selector: 'app-historial-versiones-pendientes',
  templateUrl: './historial-versiones-pendientes.component.html',
  styleUrls: ['./historial-versiones-pendientes.component.css'],
  imports: [CommonModule, RouterModule]
})
export class HistorialVersionesPendientesComponent implements OnInit {
  documento = signal<Documento | null>(null);
  versiones = signal<VersionDocumentoDetalle[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);
  success = signal<string | null>(null);
  documentoId: number | null = null;

  constructor(
    private documentoService: DocumentoService,
    private versionService: VersionDocumentoService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.documentoId = +id;
        this.loadDocumento(+id);
        this.loadVersiones(+id);
      }
    });
  }

  loadDocumento(id: number): void {
    this.documentoService.get(id).subscribe({
      next: (doc) => {
        this.documento.set(doc);
      },
      error: (err) => {
        this.error.set('Error al cargar documento: ' + err.message);
      }
    });
  }

  loadVersiones(id: number): void {
    this.loading.set(true);
    this.error.set(null);

    this.versionService.getByDocumento(id).subscribe({
      next: (versiones) => {
        this.versiones.set(versiones);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Error al cargar versiones: ' + err.message);
        this.loading.set(false);
      }
    });
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  downloadVersion(version: VersionDocumentoDetalle): void {
    this.versionService.downloadVersion(version.id).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = version.nombreArchivo;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      },
      error: (err) => {
        this.error.set('Error al descargar el archivo: ' + (err.message || 'Error desconocido'));
      }
    });
  }

  seleccionarGanador(version: VersionDocumentoDetalle): void {
    const documentoId = this.documentoId;

    if (!documentoId) {
      this.error.set('No se pudo determinar el documento para seleccionar la version.');
      return;
    }

    this.error.set(null);
    this.success.set(null);

    this.versionService.seleccionarVersion(documentoId, version.id).subscribe({
      next: () => {
        this.success.set(`Version ${version.numeroVersion} seleccionada correctamente.`);
        this.loadDocumento(documentoId);
        this.loadVersiones(documentoId);
      },
      error: (err) => {
        if (err?.status === 404) {
          this.error.set('Documento o version no encontrada, o la version no pertenece al documento.');
          return;
        }

        this.error.set('Error al seleccionar la version ganadora: ' + (err?.message || 'Error desconocido'));
      }
    });
  }

  verDetalles(version: VersionDocumentoDetalle): void {
    this.success.set(`Detalle de la version ${version.numeroVersion} (accion visual).`);
  }

  trackByVersionId(index: number, version: VersionDocumentoDetalle): number {
    return version.id;
  }

  getClaseEstadoVersion(estado: string): string {
    const normalizado = (estado ?? '').toLowerCase();

    if (normalizado === 'pendiente') return 'badge bg-secondary';
    if (normalizado === 'validado') return 'badge bg-success';
    if (normalizado === 'rechazado') return 'badge bg-danger';

    return 'badge bg-secondary';
  }
}
