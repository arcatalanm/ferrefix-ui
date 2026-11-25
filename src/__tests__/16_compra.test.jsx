import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';

import Carrito from '../pages/Carrito';

const datos = vi.hoisted(() => ({
  sesion: null, crearOrden: vi.fn(), actualizarCantidad: vi.fn(),
  iniciarPagoWebpay: vi.fn(), enviarAWebpay: vi.fn(),
}));

const producto = { idProducto: '1', nombre: 'Taladro', marca: 'Bosch', cantidad: 15, stock: 250, precioVenta: 1000 };
vi.mock('../data/carrito', () => ({
  obtenerCarrito: () => [producto], obtenerTotalesCarrito: () => ({ totalArticulos: 15, subtotal: 15000, despacho: 3990, total: 18990 }),
  useEstadoCarrito: () => ({ cargando: false, error: '' }), EVENTO_CARRITO_ACTUALIZADO: 'carrito-prueba',
  actualizarCantidad: (...args) => datos.actualizarCantidad(...args), eliminarDelCarrito: vi.fn(), vaciarCarrito: vi.fn(), cargarCarrito: vi.fn(),
}));
vi.mock('../data/auth', () => ({ 
  useSesion: () => datos.sesion, obtenerSesionActiva: () => datos.sesion, EVENTO_SESION_ACTUALIZADA: 'sesion-prueba' }));

  vi.mock('../data/ordenes', () => ({
  crearOrden: (...args) => datos.crearOrden(...args),
  iniciarPagoWebpay: (...args) => datos.iniciarPagoWebpay(...args),
  enviarAWebpay: (...args) => datos.enviarAWebpay(...args),
}));

beforeEach(() => { datos.sesion = null; vi.clearAllMocks(); vi.spyOn(window, 'scrollTo').mockImplementation(() => {}); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function Ubicacion() { const location = useLocation(); return <output data-testid="ubicacion">{location.pathname}{location.search}</output>; }
const mostrarCarrito = (ruta = '/carrito') => render(<MemoryRouter initialEntries={[ruta]}><Carrito /><Ubicacion /></MemoryRouter>);

test('envía al cliente con datos incompletos a Mi cuenta antes de la entrega', () => {
  datos.sesion = { nombre: 'Pedro', apellidoPaterno: 'González', rut: '12.345.678-5', email: 'pedro@example.com' };
  mostrarCarrito('/carrito?paso=entrega');
  fireEvent.click(screen.getByRole('button', { name: /^Continuar$/ }));
  expect(screen.getByTestId('ubicacion').textContent).toBe('/cuenta?tab=datos&completar=1&volver=%2Fcarrito%3Fpaso%3Dentrega');
  expect(datos.crearOrden).not.toHaveBeenCalled();
});

test('con Webpay crea el pedido, pide el pago y redirige sin mostrar la boleta', async () => {
  datos.sesion = { nombre: 'Pedro', apellidoPaterno: 'González', rut: '12.345.678-5', email: 'pedro@example.com', telefono: '+56 9 1234 5678', direccion: 'Providencia 123', region: 'Metropolitana de Santiago', comuna: 'Providencia' };
  datos.crearOrden.mockResolvedValue({ ok: true, orden: { idOrden: 'ORD-9', estado: 'Pendiente de pago' } });
  datos.iniciarPagoWebpay.mockResolvedValue({ ok: true, url: 'https://webpay3gint.transbank.cl/webpayserver/initTransaction', token: 'tok-123' });
  mostrarCarrito('/carrito?paso=entrega');
  fireEvent.click(screen.getByRole('button', { name: 'Continuar al pago' }));
  fireEvent.click(screen.getByRole('button', { name: 'Pagar con Webpay' }));
  await waitFor(() => expect(datos.enviarAWebpay).toHaveBeenCalledWith(
    expect.objectContaining({ token: 'tok-123', url: expect.stringContaining('webpay3gint.transbank.cl') })));
  expect(datos.crearOrden).toHaveBeenCalledWith(expect.objectContaining({ metodoPago: 'WebPay Plus (Débito)' }));
  expect(datos.iniciarPagoWebpay).toHaveBeenCalledWith('ORD-9');
  expect(screen.queryByText('Detalle de la boleta')).toBeNull();
});

