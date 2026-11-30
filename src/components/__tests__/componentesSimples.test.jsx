// Pruebas de componentes pequeños (tarjetas, controles, avisos) con React Testing Library.
import { screen, within, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderConRouter } from '../../test/utilidades.jsx'
import { render } from '@testing-library/react'
import { DESTINOS_PRUEBA, VUELOS_PRUEBA, HOTELES_PRUEBA } from '../../test/fixtures.js'
import { ErrorApi } from '../../servicios/api.js'
import { peticionIniciada, peticionTerminada } from '../../servicios/estadoCarga.js'
import Estrellas from '../Estrellas.jsx'
import InsigniaDisponibilidad from '../InsigniaDisponibilidad.jsx'
import EstadoVacio from '../EstadoVacio.jsx'
import ControlCantidad from '../ControlCantidad.jsx'
import FiltroChips from '../FiltroChips.jsx'
import Cargando from '../Cargando.jsx'
import IndicadorCarga from '../IndicadorCarga.jsx'
import AvisoRespaldo from '../AvisoRespaldo.jsx'
import MensajeError from '../MensajeError.jsx'
import Peticion from '../Peticion.jsx'
import TarjetaDestino from '../TarjetaDestino.jsx'
import TarjetaVuelo from '../TarjetaVuelo.jsx'
import TarjetaHotel from '../TarjetaHotel.jsx'

describe('Estrellas e InsigniaDisponibilidad', () => {
  test('Estrellas describe la categoría para lectores de pantalla', () => {
    render(<Estrellas cantidad={4} />)
    expect(screen.getByRole('img', { name: '4 estrellas' })).toBeInTheDocument()
  })

  test('InsigniaDisponibilidad muestra Disponible o Agotado', () => {
    const { rerender } = render(<InsigniaDisponibilidad disponible />)
    expect(screen.getByText('Disponible')).toBeInTheDocument()
    rerender(<InsigniaDisponibilidad disponible={false} />)
    expect(screen.getByText('Agotado')).toBeInTheDocument()
  })
})

describe('EstadoVacio', () => {
  test('muestra título, texto y contenido adicional (children)', () => {
    render(<EstadoVacio titulo="Nada por aquí" texto="Vuelve pronto"><button>Ir al inicio</button></EstadoVacio>)
    expect(screen.getByRole('heading', { name: 'Nada por aquí' })).toBeInTheDocument()
    expect(screen.getByText('Vuelve pronto')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ir al inicio' })).toBeInTheDocument()
  })

  test('el texto y los botones son opcionales', () => {
    render(<EstadoVacio titulo="Solo título" />)
    expect(screen.getByRole('heading', { name: 'Solo título' })).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('ControlCantidad', () => {
  test('los botones llaman a onRestar y onSumar', async () => {
    const usuario = userEvent.setup()
    const onRestar = jest.fn()
    const onSumar = jest.fn()
    render(<ControlCantidad valor={5} etiqueta="Noches de hotel" onRestar={onRestar} onSumar={onSumar} />)
    expect(screen.getByText('5')).toBeInTheDocument()
    await usuario.click(screen.getByRole('button', { name: /Sumar uno/ }))
    await usuario.click(screen.getByRole('button', { name: /Restar uno/ }))
    expect(onSumar).toHaveBeenCalledTimes(1)
    expect(onRestar).toHaveBeenCalledTimes(1)
  })

  test('se pueden deshabilitar los botones', async () => {
    const onRestar = jest.fn()
    render(<ControlCantidad valor={1} etiqueta="Noches" onRestar={onRestar} onSumar={jest.fn()} restarDeshabilitado sumarDeshabilitado />)
    expect(screen.getByRole('button', { name: /Restar uno/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Sumar uno/ })).toBeDisabled()
    await userEvent.setup().click(screen.getByRole('button', { name: /Restar uno/ }))
    expect(onRestar).not.toHaveBeenCalled()
  })
})

describe('FiltroChips', () => {
  const opciones = [{ nombre: 'Todos', cantidad: 6 }, { nombre: 'Europa', cantidad: 2 }]

  test('marca la opción activa y muestra la cantidad de cada una', () => {
    render(<FiltroChips opciones={opciones} activa="Europa" onCambiar={() => {}} etiqueta="Filtrar" />)
    expect(screen.getByRole('button', { name: /Europa/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Todos/ })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('(6)')).toBeInTheDocument()
  })

  test('avisa qué opción se tocó', async () => {
    const onCambiar = jest.fn()
    render(<FiltroChips opciones={opciones} activa="Todos" onCambiar={onCambiar} etiqueta="Filtrar" />)
    await userEvent.setup().click(screen.getByRole('button', { name: /Europa/ }))
    expect(onCambiar).toHaveBeenCalledWith('Europa')
  })
})

describe('Indicadores de carga', () => {
  test('Cargando muestra el texto y la cantidad de esqueletos pedida', () => {
    const { container } = render(<Cargando texto="Cargando destinos..." cantidad={4} />)
    expect(screen.getByRole('status')).toHaveTextContent('Cargando destinos...')
    expect(container.querySelectorAll('.animate-pulse')).toHaveLength(4)
  })

  test('Cargando usa valores por defecto', () => {
    render(<Cargando />)
    expect(screen.getByText('Cargando...')).toBeInTheDocument()
  })

  test('IndicadorCarga solo muestra la barra mientras hay peticiones en curso', () => {
    const { container } = render(<IndicadorCarga />)
    expect(container.querySelector('.barra-carga')).toBeNull()
    act(() => peticionIniciada())
    expect(container.querySelector('.barra-carga')).not.toBeNull()
    expect(screen.getByText(/1 petición en curso/)).toBeInTheDocument()
    act(() => peticionIniciada())
    expect(screen.getByText(/2 peticiones en curso/)).toBeInTheDocument()
    act(() => { peticionTerminada(); peticionTerminada() })
    expect(container.querySelector('.barra-carga')).toBeNull()
  })
})

describe('AvisoRespaldo y MensajeError', () => {
  test('AvisoRespaldo explica que son datos guardados y permite reintentar', async () => {
    const onReintentar = jest.fn()
    render(<AvisoRespaldo onReintentar={onReintentar} />)
    expect(screen.getByText(/No pudimos actualizar los datos/)).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onReintentar).toHaveBeenCalled()
  })

  test.each([
    ['red', 'No hay conexión con el servidor'],
    ['tiempo', 'El servidor no responde'],
    ['no-encontrado', 'No encontramos lo que buscas'],
    ['servidor', 'El servidor tuvo un problema'],
    ['graphql', 'El servicio de vuelos y hoteles falló'],
    ['cliente', 'No pudimos cargar la información'],
  ])('MensajeError del tipo "%s" muestra "%s"', (tipo, titulo) => {
    renderConRouter(<MensajeError error={new ErrorApi(tipo, null, 'x')} />)
    expect(screen.getByRole('alert')).toHaveTextContent(titulo)
  })

  test('muestra el código de respuesta cuando existe', () => {
    renderConRouter(<MensajeError error={new ErrorApi('servidor', 500, 'x')} />)
    expect(screen.getByText(/Código de respuesta: 500/)).toBeInTheDocument()
  })

  test('el botón Reintentar aparece y funciona, salvo en un 404', async () => {
    const onReintentar = jest.fn()
    const { unmount } = renderConRouter(<MensajeError error={new ErrorApi('red', null, 'x')} onReintentar={onReintentar} />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onReintentar).toHaveBeenCalledTimes(1)
    unmount()

    renderConRouter(<MensajeError error={new ErrorApi('no-encontrado', 404, 'x')} onReintentar={onReintentar} />)
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument()
  })

  test('muestra los enlaces alternativos recibidos', () => {
    renderConRouter(<MensajeError error={new ErrorApi('red', null, 'x')} alternativas={[{ a: '/destinos', texto: 'Ver destinos' }]} />)
    expect(screen.getByRole('link', { name: 'Ver destinos' })).toHaveAttribute('href', '/destinos')
  })
})

describe('Peticion', () => {
  const api = (cambios) => ({ datos: null, error: null, desdeRespaldo: false, cargando: false, reintentar: jest.fn(), ...cambios })

  test('mientras carga muestra el indicador de carga', () => {
    renderConRouter(<Peticion api={api({ cargando: true })} textoCarga="Cargando cosas...">{() => <p>contenido</p>}</Peticion>)
    expect(screen.getByText('Cargando cosas...')).toBeInTheDocument()
    expect(screen.queryByText('contenido')).not.toBeInTheDocument()
  })

  test('con error y sin datos muestra el mensaje de error', () => {
    renderConRouter(<Peticion api={api({ error: new ErrorApi('servidor', 500, 'x') })}>{() => <p>contenido</p>}</Peticion>)
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  test('con datos entrega los datos a la función hija', () => {
    renderConRouter(<Peticion api={api({ datos: { nombre: 'Cusco' } })}>{(datos) => <p>Hola {datos.nombre}</p>}</Peticion>)
    expect(screen.getByText('Hola Cusco')).toBeInTheDocument()
  })

  test('con datos de respaldo muestra el aviso y los datos', () => {
    renderConRouter(<Peticion api={api({ datos: { nombre: 'Cusco' }, desdeRespaldo: true, error: new ErrorApi('red', null, 'x') })}>{(d) => <p>{d.nombre}</p>}</Peticion>)
    expect(screen.getByText(/No pudimos actualizar/)).toBeInTheDocument()
    expect(screen.getByText('Cusco')).toBeInTheDocument()
  })
})

describe('TarjetaDestino', () => {
  test('muestra nombre, país, 3 actividades y enlaza al destino', () => {
    renderConRouter(<TarjetaDestino destino={DESTINOS_PRUEBA[0]} />)
    expect(screen.getByRole('heading', { name: 'Cusco' })).toBeInTheDocument()
    expect(screen.getByText('Perú')).toBeInTheDocument()
    expect(within(screen.getByLabelText('Actividades populares')).getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByRole('link')).toHaveAttribute('href', '/destinos/1')
  })
})

describe('TarjetaVuelo', () => {
  test('muestra aerolínea, precio, horario y asientos', () => {
    render(<TarjetaVuelo vuelo={VUELOS_PRUEBA[0]} elegido={false} onElegir={() => {}} onQuitar={() => {}} />)
    expect(screen.getByText(/AeroAndes/)).toBeInTheDocument()
    expect(screen.getByText(/289\.990/)).toBeInTheDocument()
    expect(screen.getByText('07:30')).toBeInTheDocument()
    expect(screen.getByText('5 h 30 min')).toBeInTheDocument()
    expect(screen.getByText('1 escala')).toBeInTheDocument()
    expect(screen.getByText('14 asientos disponibles')).toBeInTheDocument()
  })

  test('un vuelo directo y con pocos asientos lo indica', () => {
    render(<TarjetaVuelo vuelo={VUELOS_PRUEBA[1]} elegido={false} onElegir={() => {}} onQuitar={() => {}} />)
    expect(screen.getByText('Directo')).toBeInTheDocument()
    expect(screen.getByText(/3 asientos disponibles · ¡últimos!/)).toBeInTheDocument()
  })

  test('si llega al día siguiente muestra +1', () => {
    render(<TarjetaVuelo vuelo={VUELOS_PRUEBA[1]} elegido={false} onElegir={() => {}} onQuitar={() => {}} />)
    expect(screen.getByTitle('Llega al día siguiente')).toHaveTextContent('+1')
  })

  test('un vuelo agotado tiene el botón deshabilitado', () => {
    render(<TarjetaVuelo vuelo={VUELOS_PRUEBA[2]} elegido={false} onElegir={() => {}} onQuitar={() => {}} />)
    expect(screen.getByText('Sin asientos disponibles')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agotado' })).toBeDisabled()
  })

  test('elegir llama a onElegir', async () => {
    const onElegir = jest.fn()
    render(<TarjetaVuelo vuelo={VUELOS_PRUEBA[0]} elegido={false} onElegir={onElegir} onQuitar={() => {}} />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Elegir este vuelo' }))
    expect(onElegir).toHaveBeenCalledTimes(1)
  })

  test('si está elegido muestra "Quitar" y llama a onQuitar', async () => {
    const onQuitar = jest.fn()
    render(<TarjetaVuelo vuelo={VUELOS_PRUEBA[0]} elegido onElegir={() => {}} onQuitar={onQuitar} />)
    await userEvent.setup().click(screen.getByRole('button', { name: /Vuelo elegido · Quitar/ }))
    expect(onQuitar).toHaveBeenCalledTimes(1)
  })
})

describe('TarjetaHotel', () => {
  test('muestra nombre, estrellas, servicios, fechas y precio por noche', () => {
    render(<TarjetaHotel hotel={HOTELES_PRUEBA[0]} elegido={false} onElegir={() => {}} onQuitar={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Hotel Plaza Inca' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '4 estrellas' })).toBeInTheDocument()
    expect(screen.getByText('Desayuno incluido')).toBeInTheDocument()
    expect(screen.getByText(/Fechas disponibles/)).toBeInTheDocument()
    expect(screen.getByText(/89\.990/)).toBeInTheDocument()
    expect(screen.getByText('8 habitaciones disponibles')).toBeInTheDocument()
  })

  test('una sola habitación se muestra en singular y con aviso de últimas', () => {
    render(<TarjetaHotel hotel={HOTELES_PRUEBA[1]} elegido={false} onElegir={() => {}} onQuitar={() => {}} />)
    expect(screen.getByText(/1 habitación disponible · ¡últimas!/)).toBeInTheDocument()
  })

  test('un hotel agotado tiene el botón deshabilitado', () => {
    render(<TarjetaHotel hotel={HOTELES_PRUEBA[2]} elegido={false} onElegir={() => {}} onQuitar={() => {}} />)
    expect(screen.getByText('Sin habitaciones disponibles')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agotado' })).toBeDisabled()
  })

  test('elegir y quitar llaman a sus funciones', async () => {
    const usuario = userEvent.setup()
    const onElegir = jest.fn()
    const onQuitar = jest.fn()
    const { rerender } = render(<TarjetaHotel hotel={HOTELES_PRUEBA[0]} elegido={false} onElegir={onElegir} onQuitar={onQuitar} />)
    await usuario.click(screen.getByRole('button', { name: 'Elegir este hotel' }))
    expect(onElegir).toHaveBeenCalledTimes(1)
    rerender(<TarjetaHotel hotel={HOTELES_PRUEBA[0]} elegido onElegir={onElegir} onQuitar={onQuitar} />)
    await usuario.click(screen.getByRole('button', { name: /Hotel elegido · Quitar/ }))
    expect(onQuitar).toHaveBeenCalledTimes(1)
  })
})
