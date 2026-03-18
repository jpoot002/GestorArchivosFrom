import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CategoriaDocumento } from '../../shared/models/categoria.model';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class CategoriaService {
  private base = `${environment.apiUrl}/api/categoria`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<CategoriaDocumento[]> {
    return this.http.get<CategoriaDocumento[]>(this.base);
  }

  getById(id: number): Observable<CategoriaDocumento> {
    return this.http.get<CategoriaDocumento>(`${this.base}/${id}`);
  }

  getArbol(): Observable<CategoriaDocumento[]> {
    return this.http.get<CategoriaDocumento[]>(`${this.base}/arbol`);
  }

  create(categoria: Partial<CategoriaDocumento>): Observable<CategoriaDocumento> {
    return this.http.post<CategoriaDocumento>(this.base, categoria);
  }

  update(id: number, categoria: Partial<CategoriaDocumento>): Observable<CategoriaDocumento> {
    return this.http.put<CategoriaDocumento>(`${this.base}/${id}`, categoria);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  seedEstructuraBase(): Observable<any> {
    return this.http.post(`${this.base}/seed-estructura-base`, {});
  }
}