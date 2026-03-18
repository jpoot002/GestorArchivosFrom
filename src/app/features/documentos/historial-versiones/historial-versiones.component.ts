import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { DocumentoService } from '../../../core/services/documento.service';
import { VersionDocumentoService } from '../../../core/services/version-documento.service';
import { Documento } from '../../../shared/models/documento.model';
import { VersionDocumentoDetalle } from '../../../shared/models/version-documento-detalle.model';

@Component({
  standalone: true,
  selector: 'app-historial-versiones',
  templateUrl: './historial-versiones.component.html',
  styleUrls: ['./historial-versiones.component.css'],
  imports: [CommonModule, RouterModule]
})
export class HistorialVersionesComponent implements OnInit {
  documento = signal<Documento | null>(null);
  versiones = signal<VersionDocumentoDetalle[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);
  desdePendientes = signal(false);
  documentoId: number | null = null;
  versionValidadaMasAlta = computed<VersionDocumentoDetalle | null>(() => {
    const candidatas = this.versiones().filter((version) => this.esEstadoValidado(version.estado));
    if (candidatas.length === 0) {
      return null;
    }

    return candidatas.reduce((actualMasAlta, actual) => {
      return this.obtenerNumeroVersion(actual) > this.obtenerNumeroVersion(actualMasAlta)
        ? actual
        : actualMasAlta;
    });
  });

  constructor(
    private documentoService: DocumentoService,
    private versionService: VersionDocumentoService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((params) => {
      this.desdePendientes.set((params.get('from') ?? '').toLowerCase() === 'pendientes');
    });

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
    if (!this.puedeDescargarVersion(version)) {
      this.error.set('Documento cerrado: solo se puede descargar la version validada mas alta.');
      return;
    }

    console.log('Descargando versión:', version.nombreArchivo);
    
    this.versionService.downloadVersion(version.id).subscribe({
      next: (blob) => {
        // Crear URL temporal del blob
        const url = window.URL.createObjectURL(blob);
        
        // Crear elemento <a> temporal para disparar la descarga
        const link = document.createElement('a');
        link.href = url;
        link.download = version.nombreArchivo; // Nombre del archivo a descargar
        document.body.appendChild(link);
        link.click(); // Simular click para iniciar descarga
        
        // Limpiar: remover el link y revocar la URL temporal
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        console.log('✅ Descarga iniciada:', version.nombreArchivo);
      },
      error: (err) => {
        console.error('❌ Error al descargar archivo:', err);
        this.error.set('Error al descargar el archivo: ' + (err.message || 'Error desconocido'));
      }
    });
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

  puedeSubirVersion(doc: Documento | null): boolean {
    return (doc?.estado ?? '').toLowerCase() === 'abierto';
  }

  puedeDescargarVersion(version: VersionDocumentoDetalle): boolean {
    if (!this.esDocumentoCerrado()) {
      return true;
    }

    const versionMasAlta = this.versionValidadaMasAlta();
    return versionMasAlta !== null && versionMasAlta.id === version.id;
  }

  getTooltipDescarga(version: VersionDocumentoDetalle): string {
    if (this.puedeDescargarVersion(version)) {
      return 'Descargar version';
    }

    return 'Documento cerrado: solo se puede descargar la version validada mas alta';
  }

  private esDocumentoCerrado(): boolean {
    return (this.documento()?.estado ?? '').toLowerCase() === 'cerrado';
  }

  private esEstadoValidado(estado: string): boolean {
    return (estado ?? '').trim().toLowerCase() === 'validado';
  }

  private obtenerNumeroVersion(version: VersionDocumentoDetalle): number {
    const valor = String(version.numeroVersion ?? '').trim().toUpperCase();
    const coincidencia = valor.match(/(\d+)/);

    if (!coincidencia) {
      return Number.NEGATIVE_INFINITY;
    }

    return Number.parseInt(coincidencia[1], 10);
  }
}