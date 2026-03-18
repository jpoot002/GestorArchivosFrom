import { Routes } from '@angular/router';
import { ListaDocumentosComponent } from './features/documentos/lista-documentos/lista-documentos.component';
import { SubirDocumentoComponent } from './features/documentos/subir-documento/subir-documento.component';
import { DetalleDocumentoComponent } from './features/documentos/detalle-documento/detalle-documento.component';
import { NuevaVersionComponent } from './features/documentos/nueva-version/nueva-version.component';
import { PendientesComponent } from './features/documentos/pendientes-validacion/pendientes.component';
import { HistorialVersionesComponent } from './features/documentos/historial-versiones/historial-versiones.component';
import { HistorialVersionesPendientesComponent } from './features/documentos/historial-versiones-pendientes/historial-versiones-pendientes.component';
import { EditarArbolComponent } from './features/documentos/editar-arbol/editar-arbol.component';

export const routes: Routes = [
  { path: 'documentos', component: ListaDocumentosComponent },
  { path: 'documentos/nuevo', component: SubirDocumentoComponent },
  { path: 'documentos/editar-arbol', component: EditarArbolComponent },
  { path: 'documentos/pendientes', component: PendientesComponent },
  { path: 'documentos/:id', component: DetalleDocumentoComponent },
  { path: 'documentos/:id/versiones', component: HistorialVersionesComponent },
  { path: 'documentos/:id/versiones-pendientes', component: HistorialVersionesPendientesComponent },
  { path: 'documentos/:id/editar', component: SubirDocumentoComponent },
  { path: 'documentos/:id/nueva-version', component: NuevaVersionComponent },
  { path: '', redirectTo: '/documentos', pathMatch: 'full' }
];
