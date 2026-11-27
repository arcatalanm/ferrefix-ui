import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';

import Carrito from '../pages/Carrito';
import Login from '../pages/Login';

const datos = vi.hoisted(() => ({
  sesion: null, crearOrden: vi.fn(), actualizarCantidad: vi.fn(),
  iniciarPagoWebpay: vi.fn(), enviarAWebpay: vi.fn(),
  iniciarSesion: vi.fn(),
}));

const producto = { idProducto: '1', nombre: 'Taladro', marca: 'Bosch', cantidad: 15, stock: 250, precioVenta: 1000 };
vi.mock('../data/carrito', () => ({
  obtenerCarrito: () => [producto], obtenerTotalesCarrito: () => ({ totalArticulos: 15, subtotal: 15000, despacho: 3990, total: 18990 }),
  useEstadoCarrito: () => ({ cargando: false, error: '' }), EVENTO_CARRITO_ACTUALIZADO: 'carrito-prueba',
  actualizarCantidad: (...args) => datos.actualizarCantidad(...args), eliminarDelCarrito: vi.fn(), vaciarCarrito: vi.fn(), cargarCarrito: vi.fn(),
}));
vi.mock('../data/auth', () => ({ 
  useSesion: () => datos.sesion, obtenerSesionActiva: () => datos.sesion, EVENTO_SESION_ACTUALIZADA: 'sesion-prueba',
  iniciarSesion: (...args) => datos.iniciarSesion(...args), registrarUsuario: vi.fn() }));

  vi.mock('../data/ordenes', () => ({
  crearOrden: (...args) => datos.crearOrden(...args),
  iniciarPagoWebpay: (...args) => datos.iniciarPagoWebpay(...args),
  enviarAWebpay: (...args) => datos.enviarAWebpay(...args),
}));

beforeEach(() => { datos.sesion = null; vi.clearAllMocks(); vi.spyOn(window, 'scrollTo').mockImplementation(() => {}); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function Ubicacion() { const location = useLocation(); return <output data-testid="ubicacion">{location.pathname}{location.search}</output>; }
const mostrarCarrito = (ruta = '/carrito') => render(<MemoryRouter initialEntries={[ruta]}><Carrito /><Ubicacion /></MemoryRouter>);
const completarEntrega = () => {
  fireEvent.change(screen.getByLabelText('Dirección de entrega *'), { target: { value: 'Calle Nueva 123' } });
  fireEvent.change(screen.getByLabelText('Región *'), { target: { value: 'Región Metropolitana' } });
  fireEvent.change(screen.getByLabelText('Comuna *'), { target: { value: 'Providencia' } });
};

test('muestra el carrito con productos cuando randomUUID no esta disponible en HTTP', () => {
  const cryptoOriginal = globalThis.crypto;
  vi.stubGlobal('crypto', { getRandomValues: cryptoOriginal.getRandomValues.bind(cryptoOriginal) });
  try {
    mostrarCarrito();
    expect(screen.getByRole('article', { name: 'Taladro' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Resumen de la compra' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Continuar$/ }));
    expect(screen.getByRole('heading', { name: 'Inicio de sesión' })).toBeTruthy();
    fireEvent(window, new Event('sesion-prueba'));
    expect(screen.getByRole('article', { name: 'Taladro' })).toBeTruthy();
  } finally {
    vi.unstubAllGlobals();
  }
});

test('conserva el identificador del pedido al reintentar la compra sin randomUUID', async () => {
  const cryptoOriginal = globalThis.crypto;
  vi.stubGlobal('crypto', { getRandomValues: cryptoOriginal.getRandomValues.bind(cryptoOriginal) });
  datos.sesion = { nombre: 'Pedro', apellidoPaterno: 'González', rut: '12.345.678-5', email: 'pedro@example.com', telefono: '+56 9 1234 5678', direccion: 'Providencia 123', region: 'Metropolitana de Santiago', comuna: 'Providencia' };
  datos.crearOrden.mockResolvedValue({ ok: false, error: 'Intenta nuevamente.' });
  mostrarCarrito('/carrito?paso=entrega');
  completarEntrega();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar al pago' }));
  fireEvent.click(screen.getByRole('button', { name: 'Pagar con Webpay' }));
  await screen.findByText('Intenta nuevamente.');
  fireEvent.click(screen.getByRole('button', { name: 'Pagar con Webpay' }));
  await waitFor(() => expect(datos.crearOrden).toHaveBeenCalledTimes(2));
  const [primera, segunda] = datos.crearOrden.mock.calls.map(([pedido]) => pedido.idSolicitud);
  expect(primera).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(segunda).toBe(primera);
});

test('abre la entrega dentro del carrito con solo direccion, region y comuna aunque el perfil no tenga direccion', () => {
  datos.sesion = { nombre: 'Pedro', email: 'pedro@example.com' };
  mostrarCarrito();
  fireEvent.click(screen.getByRole('button', { name: /^Continuar$/ }));
  expect(screen.getByTestId('ubicacion').textContent).toBe('/carrito');
  expect(screen.getByRole('heading', { name: 'Datos de entrega' })).toBeTruthy();
  expect(screen.getAllByRole('textbox')).toHaveLength(1);
  expect(screen.getAllByRole('combobox')).toHaveLength(2);
  expect(screen.getByLabelText('Dirección de entrega *')).toBeTruthy();
  expect(screen.getByLabelText('Región *')).toBeTruthy();
  expect(screen.getByLabelText('Comuna *').disabled).toBe(true);
  expect(screen.queryByLabelText(/RUT|Nombre y Apellido|Correo Electrónico|Teléfono de Contacto/)).toBeNull();
  expect(datos.crearOrden).not.toHaveBeenCalled();
});

test('valida la entrega y envia solo sus tres datos sin modificar el perfil', async () => {
  const perfil = { nombre: 'Pedro', email: 'pedro@example.com' };
  datos.sesion = perfil;
  datos.crearOrden.mockResolvedValue({ ok: false, error: 'Error de prueba.' });
  mostrarCarrito('/carrito?paso=entrega');
  fireEvent.click(screen.getByRole('button', { name: 'Continuar al pago' }));
  expect(screen.getByText('La dirección es obligatoria.')).toBeTruthy();
  expect(datos.crearOrden).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Dirección de entrega *'), { target: { value: 'Calle Nueva 123' } });
  fireEvent.change(screen.getByLabelText('Región *'), { target: { value: 'Región Metropolitana' } });
  fireEvent.change(screen.getByLabelText('Comuna *'), { target: { value: 'Providencia' } });
  fireEvent.click(screen.getByRole('button', { name: 'Continuar al pago' }));
  expect(screen.getByRole('heading', { name: 'Método de pago' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Pagar con Webpay' }));
  await waitFor(() => expect(datos.crearOrden).toHaveBeenCalled());
  expect(datos.crearOrden.mock.calls[0][0].cliente).toEqual({ direccion: 'Calle Nueva 123', region: 'Región Metropolitana', comuna: 'Providencia' });
  expect(datos.sesion).toEqual({ nombre: 'Pedro', email: 'pedro@example.com' });
});

test('al cambiar de region borra la comuna anterior y pide elegir una nueva', () => {
  datos.sesion = { nombre: 'Pedro', direccion: 'Calle 123', region: 'Metropolitana de Santiago', comuna: 'Providencia' };
  mostrarCarrito('/carrito?paso=entrega');
  expect(screen.getByLabelText('Dirección de entrega *').value).toBe('');
  expect(screen.getByLabelText('Región *').value).toBe('');
  completarEntrega();
  fireEvent.change(screen.getByLabelText('Región *'), { target: { value: 'Región de Valparaíso' } });
  expect(screen.getByLabelText('Comuna *').disabled).toBe(false);
  expect(screen.getByLabelText('Comuna *').value).toBe('');
  fireEvent.click(screen.getByRole('button', { name: 'Continuar al pago' }));
  expect(screen.getByText('La comuna es obligatorio.')).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Datos de entrega' })).toBeTruthy();
});

test('un invitado inicia sesion y vuelve directamente al formulario corto de entrega', async () => {
  datos.iniciarSesion.mockImplementation(async () => {
    datos.sesion = { nombre: 'Pedro', email: 'pedro@example.com', rol: 'cliente' };
    return { ok: true, usuario: datos.sesion };
  });
  render(<MemoryRouter initialEntries={['/carrito']}><Routes>
    <Route path="/carrito" element={<Carrito />} />
    <Route path="/login" element={<Login />} />
  </Routes></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: /^Continuar$/ }));
  fireEvent.click(screen.getByRole('link', { name: 'Iniciar sesión' }));
  fireEvent.change(screen.getByLabelText('Correo electrónico o RUT'), { target: { value: 'pedro@example.com' } });
  fireEvent.change(screen.getByLabelText(/Contraseña/), { target: { value: 'clave-de-prueba' } });
  fireEvent.submit(screen.getByLabelText(/Contraseña/).closest('form'));
  expect(await screen.findByRole('heading', { name: 'Datos de entrega' })).toBeTruthy();
  expect(screen.getAllByRole('textbox')).toHaveLength(1);
  expect(screen.getAllByRole('combobox')).toHaveLength(2);
});

test('con Webpay crea el pedido, pide el pago y redirige sin mostrar la boleta', async () => {
  datos.sesion = { nombre: 'Pedro', apellidoPaterno: 'González', rut: '12.345.678-5', email: 'pedro@example.com', telefono: '+56 9 1234 5678', direccion: 'Providencia 123', region: 'Metropolitana de Santiago', comuna: 'Providencia' };
  datos.crearOrden.mockResolvedValue({ ok: true, orden: { idOrden: 'ORD-9', estado: 'Pendiente de pago' } });
  datos.iniciarPagoWebpay.mockResolvedValue({ ok: true, url: 'https://webpay3gint.transbank.cl/webpayserver/initTransaction', token: 'tok-123' });
  mostrarCarrito('/carrito?paso=entrega');
  completarEntrega();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar al pago' }));
  fireEvent.click(screen.getByRole('button', { name: 'Pagar con Webpay' }));
  await waitFor(() => expect(datos.enviarAWebpay).toHaveBeenCalledWith(
    expect.objectContaining({ token: 'tok-123', url: expect.stringContaining('webpay3gint.transbank.cl') })));
  expect(datos.crearOrden).toHaveBeenCalledWith(expect.objectContaining({ metodoPago: 'WebPay Plus (Débito)' }));
  expect(datos.iniciarPagoWebpay).toHaveBeenCalledWith('ORD-9');
  expect(screen.queryByText('Detalle de la boleta')).toBeNull();
});

test('registra un pedido por transferencia enviando la entrega y el metodo esperado por el backend', async () => {
  datos.sesion = { nombre: 'Pedro', email: 'pedro@example.com', direccion: 'Calle Nueva 123', region: 'Región Metropolitana', comuna: 'Providencia' };
  datos.crearOrden.mockResolvedValue({ ok: true, orden: {
    idOrden: 'ORD-TRANSFERENCIA', estado: 'Pendiente de pago', fecha: '26-11-2026',
    cliente: { nombre: 'Pedro', email: 'pedro@example.com', rut: '', direccion: 'Calle Nueva 123', region: 'Región Metropolitana', comuna: 'Providencia' },
    items: [{ nombre: 'Taladro', cantidad: 15, precioUnitario: 1000 }],
    subtotal: 15000, despacho: 3990, total: 18990, metodoPago: 'Transferencia Bancaria', metodoEntrega: 'despacho',
  } });
  mostrarCarrito('/carrito?paso=entrega');
  completarEntrega();
  fireEvent.click(screen.getByRole('button', { name: 'Continuar al pago' }));
  fireEvent.click(screen.getByRole('radio', { name: 'Transferencia Electrónica Directa' }));
  fireEvent.click(screen.getByRole('button', { name: 'Registrar pedido' }));
  expect(await screen.findByRole('heading', { name: 'Pedido registrado' })).toBeTruthy();
  expect(datos.crearOrden).toHaveBeenCalledWith(expect.objectContaining({
    metodoPago: 'Transferencia Bancaria', metodoEntrega: 'despacho',
    cliente: { direccion: 'Calle Nueva 123', region: 'Región Metropolitana', comuna: 'Providencia' },
  }));
  expect(datos.iniciarPagoWebpay).not.toHaveBeenCalled();
});

