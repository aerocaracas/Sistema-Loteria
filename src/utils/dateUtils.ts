/**
 * Funciones de utilidad para formatear fechas en formato dd/mm/yyyy en todo el sistema.
 */

/**
 * Formatea una cadena de fecha (ej: 'YYYY-MM-DD' o ISO 'YYYY-MM-DDTHH:mm:ss') a 'DD/MM/YYYY'.
 * Si la entrada ya tiene formato o no es válida, la retorna de forma limpia.
 */
export const formatDateToDDMMYYYY = (dateStr: string | null | undefined): string => {
  if (!dateStr) return '';
  const cleanStr = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr.trim();
  const parts = cleanStr.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    const [year, month, day] = parts;
    return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`;
  }
  return dateStr;
};

/**
 * Formatea un objeto Date a 'DD/MM/YYYY'.
 */
export const formatLocalDateToDDMMYYYY = (date: Date = new Date()): string => {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};
