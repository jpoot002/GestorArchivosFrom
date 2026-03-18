/**
 * Normalizar tipo de archivo (MIME type) a una versión más corta
 * para evitar problemas de truncado en la base de datos
 */
export function normalizeMimeType(mimeType: string): string {
  const mimeMap: { [key: string]: string } = {
    'application/pdf': 'pdf',
    'application/msword': 'doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'application/vnd.ms-excel': 'xls',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
    'application/vnd.ms-powerpoint': 'ppt',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
    'text/plain': 'txt',
    'text/csv': 'csv',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/webp': 'webp',
  };

  // Si existe un mapeo, retornar el valor corto
  if (mimeMap[mimeType]) {
    return mimeMap[mimeType];
  }

  // Si no existe, retornar solo la parte después del "/"
  const parts = mimeType.split('/');
  return parts.length > 1 ? parts[1].substring(0, 20) : mimeType.substring(0, 20);
}

/**
 * Obtener tipo de archivo a partir del nombre del archivo
 */
export function getFileTypeFromName(fileName: string): string {
  const extension = fileName.split('.').pop()?.toLowerCase() || 'unknown';
  return extension;
}
