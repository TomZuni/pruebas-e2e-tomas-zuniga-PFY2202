// Datos de ejemplo para las pruebas (pequeños y fáciles de recordar).
export const DESTINOS_PRUEBA = [
  { id: 1, nombre: 'Cusco', pais: 'Perú', continente: 'América del Sur', icono: '🏔️', mejorEpoca: 'Mayo a septiembre', descripcion: 'Antigua capital inca.', actividades: ['Machu Picchu', 'Valle Sagrado', 'Siete Colores', 'Mercado de San Pedro'] },
  { id: 2, nombre: 'Madrid', pais: 'España', continente: 'Europa', icono: '🏰', mejorEpoca: 'Abril a junio', descripcion: 'Capital de España.', actividades: ['Museo del Prado', 'Parque del Retiro', 'Palacio Real', 'Tapas'] },
  { id: 3, nombre: 'Roma', pais: 'Italia', continente: 'Europa', icono: '🏛️', mejorEpoca: 'Septiembre', descripcion: 'La ciudad eterna.', actividades: ['Coliseo', 'Fontana di Trevi', 'Vaticano', 'Trastevere'] },
]

export const VUELOS_PRUEBA = [
  { id: 'v1', destinoId: 1, aerolinea: 'AeroAndes', numero: 'AA 301', origen: 'Santiago (SCL)', destino: 'Cusco (CUZ)', salida: '2027-01-15T07:30:00', llegada: '2027-01-15T13:00:00', duracionMin: 330, escalas: 1, precio: 289990, asientosDisponibles: 14, disponible: true },
  { id: 'v2', destinoId: 1, aerolinea: 'Pacífico Air', numero: 'PA 118', origen: 'Santiago (SCL)', destino: 'Cusco (CUZ)', salida: '2027-01-15T23:10:00', llegada: '2027-01-16T05:10:00', duracionMin: 360, escalas: 0, precio: 254990, asientosDisponibles: 3, disponible: true },
  { id: 'v3', destinoId: 1, aerolinea: 'AeroAndes', numero: 'AA 305', origen: 'Santiago (SCL)', destino: 'Cusco (CUZ)', salida: '2027-01-22T06:45:00', llegada: '2027-01-22T12:15:00', duracionMin: 330, escalas: 2, precio: 312990, asientosDisponibles: 0, disponible: false },
]

export const HOTELES_PRUEBA = [
  { id: 'h1', destinoId: 1, nombre: 'Hotel Plaza Inca', zona: 'Centro histórico', estrellas: 4, valoracion: 4.6, precioNoche: 89990, servicios: ['Wi-Fi', 'Desayuno incluido'], disponibleDesde: '2027-01-01', disponibleHasta: '2027-03-31', habitacionesDisponibles: 8, disponible: true },
  { id: 'h2', destinoId: 1, nombre: 'Posada Valle Sagrado', zona: 'San Blas', estrellas: 3, valoracion: 4.4, precioNoche: 54990, servicios: ['Wi-Fi'], disponibleDesde: '2027-01-01', disponibleHasta: '2027-03-31', habitacionesDisponibles: 1, disponible: true },
  { id: 'h3', destinoId: 1, nombre: 'Mirador Andino Resort', zona: 'Sacsayhuamán', estrellas: 5, valoracion: 4.8, precioNoche: 149990, servicios: ['Spa'], disponibleDesde: '2027-01-01', disponibleHasta: '2027-03-31', habitacionesDisponibles: 0, disponible: false },
]
