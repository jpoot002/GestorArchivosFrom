import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { DocumentoService } from '../../../core/services/documento.service';
import { Documento } from '../../../shared/models/documento.model';

@Component({
  standalone: true,
  selector: 'app-detalle-documento',
  templateUrl: './detalle-documento.component.html',
  styleUrls: ['./detalle-documento.component.css'],
  imports: [CommonModule, RouterModule]
})
export class DetalleDocumentoComponent implements OnInit {
  documento: Documento | null = null;
  loading = false;
  error: string | null = null;
  documentoId: number | null = null;

  constructor(
    private documentoService: DocumentoService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      if (id) {
        this.documentoId = +id;
        this.loadDocumento(+id);
      }
    });
  }

  loadDocumento(id: number): void {
    this.loading = true;
    this.error = null;
    this.documentoService.get(id).subscribe({
      next: (doc) => {
        this.documento = doc;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Error al cargar documento: ' + err.message;
        this.loading = false;
      }
    });
  }

  delete(): void {
    if (!this.documentoId || !confirm('¿Confirmar eliminación?')) return;
    this.documentoService.delete(this.documentoId).subscribe({
      next: () => {
        this.router.navigate(['/documentos']);
      },
      error: (err) => {
        this.error = 'Error al eliminar: ' + err.message;
      }
    });
  }
}
