// Configuración que depende de Vite. Se deja en un solo archivo para que el resto del código
// no use "import.meta.env" directamente (Jest no lo entiende; en las pruebas este archivo se reemplaza
// por src/test/config.js).
// BASE_URL es la carpeta donde está publicado el sitio ('./' en producción).
export const BASE_URL = import.meta.env.BASE_URL
