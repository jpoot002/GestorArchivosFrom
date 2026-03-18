import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { VersionDocumentoDetalle } from '../../shared/models/version-documento-detalle.model';
import { SubirVersionDto } from '../../shared/models/subir-version.dto';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class VersionDocumentoService {
  private base = `${environment.apiUrl}/api/versiondocumento`;

  constructor(private http: HttpClient) {}

  getByDocumento(documentoId: number): Observable<VersionDocumentoDetalle[]> {
    return this.http.get<VersionDocumentoDetalle[]>(`${this.base}/documento/${documentoId}`);
  }

  getById(id: number): Observable<VersionDocumentoDetalle> {
    return this.http.get<VersionDocumentoDetalle>(`${this.base}/${id}`);
  }

  create(payload: Partial<VersionDocumentoDetalle>, file?: File | null): Observable<VersionDocumentoDetalle> {
    const formData = new FormData();
    
    Object.keys(payload).forEach(key => {
      const value = payload[key as keyof VersionDocumentoDetalle];
      if (value !== null && value !== undefined) {
        formData.append(key, String(value));
      }
    });
    
    if (file) {
      formData.append('file', file);
    }
    
    return this.http.post<VersionDocumentoDetalle>(this.base, formData);
  }

  subirVersion(dto: SubirVersionDto, file: File): Observable<{ mensaje: string }> {
    const formData = new FormData();
    
    // Agregar campos del DTO
    formData.append('DocumentoId', dto.documentoId.toString());
    formData.append('SubidaPorId', dto.subidaPorId.toString());
    
    if (dto.numeroVersion !== null && dto.numeroVersion !== undefined) {
      formData.append('NumeroVersion', dto.numeroVersion.toString());
    }
    if (dto.estado) {
      formData.append('Estado', dto.estado);
    }
    if (dto.fechaSubida) {
      formData.append('FechaSubida', dto.fechaSubida.toISOString());
    }
    if (dto.fechaValidacion) {
      formData.append('FechaValidacion', dto.fechaValidacion.toISOString());
    }
    
    // Agregar archivo
    formData.append('file', file);
    
    console.log('Enviando FormData a:', `${this.base}/subir`);
    console.log('Documento ID:', dto.documentoId);
    console.log('Archivo:', file.name, 'Tamaño:', file.size);
    
    return this.http.post<{ mensaje: string }>(`${this.base}/subir`, formData).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('Error HTTP completo:', error);
        let errorMessage = 'Error al subir versión';
        
        if (error.error instanceof ErrorEvent) {
          // Error del lado del cliente
          errorMessage = `Error del cliente: ${error.error.message}`;
        } else {
          // Error del lado del servidor
          errorMessage = error.error?.mensaje || error.message || `Error del servidor: ${error.status}`;
        }
        
        return throwError(() => new Error(errorMessage));
      })
    );
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  seleccionarVersion(documentoId: number, versionId: number): Observable<void> {
    return this.http.put<void>(
      `${this.base}/documento/${documentoId}/version/${versionId}/seleccionar`,
      null
    );
  }

  /**
   * Descarga el archivo de una versión específica
   * @param id ID de la versión a descargar
   * @returns Observable<Blob> con el archivo binario
   */
  downloadVersion(id: number): Observable<Blob> {
    return this.http.get(`${this.base}/${id}/descargar`, {
      responseType: 'blob' // Importante: indica que la respuesta es binaria
    });
  }
}
