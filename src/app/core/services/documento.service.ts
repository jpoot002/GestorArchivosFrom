import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Documento } from '../../shared/models/documento.model';
import { SubirDocumentoRespuestaDto } from '../../shared/models/subir-documento-respuesta.dto';
import { environment } from '../../../environments/environment';
import { normalizeMimeType } from '../../shared/utils/file.utils';

export interface DocumentoBusquedaFiltro {
  estado?: string;
  categoriaId?: number;
  titulo?: string;
  [key: string]: unknown;
}

export interface CatalogoDocumentoItem {
  codigo: string;
  descripcion: string;
  nombre?: string;
}

@Injectable({ providedIn: 'root' })
export class DocumentoService {
  private base = `${environment.apiUrl}/api/documentos`;
  private catalogoBase = `${environment.apiUrl}/api/catalogo-documento`;

  constructor(private http: HttpClient) {}

  list(): Observable<Documento[]> {
    return this.http.get<Documento[]>(this.base);
  }

  getByCategoria(categoriaId: number): Observable<Documento[]> {
    return this.http.get<Documento[]>(`${this.base}/categoria/${categoriaId}`);
  }

  getAbiertos(): Observable<Documento[]> {
    return this.http.get<Documento[]>(`${this.base}/abiertos`);
  }

  buscar(filtro: DocumentoBusquedaFiltro): Observable<unknown> {
    return this.http.post<unknown>(`${this.base}/buscar`, filtro);
  }

  get(id: number): Observable<Documento> {
    return this.http.get<Documento>(`${this.base}/${id}`);
  }

  getTiposDocumento(): Observable<CatalogoDocumentoItem[]> {
    return this.http.get<CatalogoDocumentoItem[]>(`${this.catalogoBase}/tipos-documento`);
  }

  getInstituciones(): Observable<CatalogoDocumentoItem[]> {
    return this.http.get<CatalogoDocumentoItem[]>(`${this.catalogoBase}/instituciones`);
  }

  getDepartamentos(): Observable<CatalogoDocumentoItem[]> {
    return this.http.get<CatalogoDocumentoItem[]>(`${this.catalogoBase}/departamentos`);
  }

  getEstadosDocumento(): Observable<CatalogoDocumentoItem[]> {
    return this.http.get<CatalogoDocumentoItem[]>(`${this.catalogoBase}/estados-documento`);
  }

  getEstadosVersion(): Observable<CatalogoDocumentoItem[]> {
    return this.http.get<CatalogoDocumentoItem[]>(`${this.catalogoBase}/estados-version`);
  }

  create(payload: Record<string, unknown>, file?: File | null): Observable<SubirDocumentoRespuestaDto> {
    // Enviar como FormData (multipart/form-data) con los campos del DTO y opcionalmente el archivo
    const formData = new FormData();
    
    // Agregar campos del DTO
    Object.keys(payload).forEach(key => {
      const value = payload[key];
      if (value !== null && value !== undefined) {
        formData.append(key, String(value));
      }
    });
    
    // Agregar archivo si existe
    if (file) {
      formData.append('file', file);
      // Enviar el tipo de archivo normalizado en un campo separado (para evitar errores de truncado)
      const normalizedType = normalizeMimeType(file.type);
      formData.append('tipoArchivo', normalizedType);
      
      console.log('POST /api/documentos - FormData:');
      console.log('Archivo:', `${file.name} (${file.size} bytes)`);
      console.log('MIME Type original:', file.type);
      console.log('MIME Type normalizado (tipoArchivo):', normalizedType);
      console.log('Campos del formulario:', payload);
    } else {
      console.log('POST /api/documentos - Sin archivo');
      console.log('Campos del formulario:', payload);
    }
    
    // Agregar subidoPorId (opcional, por defecto 0)
    formData.append('subidoPorId', '0');
    
    return this.http.post<SubirDocumentoRespuestaDto>(this.base, formData).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('Error HTTP al crear documento:', error);
        const errorMsg = error.error?.mensaje || error.message || 'Error desconocido';
        return throwError(() => new Error(errorMsg));
      })
    );
  }

  update(id: number, payload: Partial<Documento>): Observable<Documento> {
    return this.http.put<Documento>(`${this.base}/${id}`, payload);
  }

  cerrar(id: number): Observable<void> {
    return this.http.post<void>(`${this.base}/${id}/cerrar`, {});
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
