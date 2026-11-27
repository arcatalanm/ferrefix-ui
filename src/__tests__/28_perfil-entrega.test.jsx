import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CuentaCliente from '../pages/CuentaCliente';
import Arriendos from '../pages/Arriendos';
import Login from '../pages/Login';
import { crearAuthApi } from '../services/crearAuthApi';

const datos = vi.hoisted(() => ({ sesion: null, guardar: vi.fn(), arrendar: vi.fn(), login: vi.fn() }));
vi.mock('../data/auth', () => ({
  obtenerSesionActiva: () => datos.sesion, useSesion: () => datos.sesion,
  EVENTO_SESION_ACTUALIZADA: 'perfil-prueba',
  refrescarPerfil: async () => ({ ok: true }), actualizarDatosUsuario: (...args) => datos.guardar(...args),
  iniciarSesion: (...args) => datos.login(...args), registrarUsuario: vi.fn(),
}));
vi.mock('../data/ordenes', () => ({
  obtenerOrdenes: () => [], useEstadoOrdenes: () => ({}), cargarOrdenes: vi.fn(), EVENTO_ORDENES_ACTUALIZADAS: 'ordenes-prueba',
}));
vi.mock('../data/maquinarias', () => ({
  obtenerMaquinarias: () => [{ idMaquina:'m1', nombre:'Betonera', marca:'Ingco', estado:'Disponible', tarifaDia:10000 }],
  registrarArriendo: (...args) => datos.arrendar(...args),
  obtenerContratosArriendo: () => [], useEstadoArriendos: () => ({}),
  cargarMaquinarias: vi.fn(), cargarContratosArriendo: vi.fn(), EVENTO_MAQUINARIAS_ACTUALIZADAS: 'maquinas-prueba',
  fechaHoyChile: () => '2026-11-27', calcularFechaTermino: () => '2026-11-29',
}));
vi.mock('../components/ToastNotificacion', () => ({ mostrarToast: vi.fn() }));
vi.mock('../components/BoletaArriendo', () => ({ default: () => <p>Contrato confirmado</p> }));

beforeEach(() => {
  vi.clearAllMocks();
  datos.sesion = { idUsuario:'u1', nombre:'Pedro', segNombre:'', apellidoPaterno:'Soto', apellidoMaterno:'',
    email:'pedro@example.com', rut:'12.345.678-5', telefono:'+56 9 1234 5678', rol:'cliente' };
});
afterEach(cleanup);
const mostrarArriendos = () => render(<MemoryRouter initialEntries={['/arriendos']}><Routes>
  <Route path="/arriendos" element={<Arriendos />} /><Route path="/login" element={<Login />} />
</Routes></MemoryRouter>);

test('el perfil guarda los datos personales sin pedir ni enviar entrega', async () => {
  datos.sesion = { ...datos.sesion, direccion:'Direccion anterior', region:'Region anterior', comuna:'Comuna anterior' };
  datos.guardar.mockResolvedValue({ok:true});
  render(<MemoryRouter><CuentaCliente /></MemoryRouter>);
  expect(screen.queryByText('Direccion anterior')).toBeNull();
  fireEvent.click(screen.getByRole('button', {name:'Modificar'}));
  expect(screen.queryByLabelText(/Dirección|Región|Comuna/)).toBeNull();
  fireEvent.click(screen.getByRole('button', {name:'Guardar datos'}));
  await waitFor(() => expect(datos.guardar).toHaveBeenCalledTimes(1));
  expect(datos.guardar.mock.calls[0][0]).toEqual({nombre:'Pedro', segNombre:'', apellidoPaterno:'Soto', apellidoMaterno:'',
    rut:'12.345.678-5', email:'pedro@example.com', telefono:'+56 9 1234 5678'});
});

test('la API del perfil omite entrega incluso si recibe datos de una sesion anterior', async () => {
  const put = vi.fn().mockResolvedValue({data:{idUsuario:'u1'}});
  const api = crearAuthApi({http:{put}});
  await api.actualizarPerfil({...datos.sesion, direccion:'Direccion anterior', region:'Region anterior', comuna:'Comuna anterior'});
  const body = put.mock.calls[0][1];
  expect(body).not.toHaveProperty('direccion');
  expect(body).not.toHaveProperty('region');
  expect(body).not.toHaveProperty('comuna');
});

test('el usuario autenticado arrienda con solo entrega y periodo, sin editar el perfil', async () => {
  datos.arrendar.mockResolvedValue({ok:true, contrato:{idContrato:'c1'}});
  mostrarArriendos();
  fireEvent.click(screen.getByRole('button', {name:'Arrendar'}));
  expect(screen.getByText('Datos de entrega de la maquinaria')).toBeTruthy();
  expect(screen.queryByLabelText(/RUN|RUT|Responsable|Correo|Teléfono/)).toBeNull();
  fireEvent.change(screen.getByLabelText(/Dirección Exacta/), {target:{value:'Obra Nueva 456'}});
  fireEvent.change(screen.getByLabelText('Región *'), {target:{value:'Región Metropolitana'}});
  fireEvent.change(screen.getByLabelText(/Comuna/), {target:{value:'Providencia'}});
  fireEvent.submit(screen.getByLabelText(/Dirección Exacta/).closest('form'));
  expect(await screen.findByText('Contrato confirmado')).toBeTruthy();
  expect(datos.arrendar).toHaveBeenCalledWith({idMaquina:'m1', direccion:'Obra Nueva 456', region:'Región Metropolitana',
    comuna:'Providencia', diasArriendo:3, fechaInicio:'2026-11-27'});
  expect(datos.guardar).not.toHaveBeenCalled();
});

test('un invitado inicia sesion y recupera el formulario de la maquina seleccionada', async () => {
  const cliente = {...datos.sesion};
  datos.sesion = null;
  datos.login.mockImplementation(async () => { datos.sesion=cliente; return {ok:true, usuario:cliente}; });
  mostrarArriendos();
  fireEvent.click(screen.getByRole('button', {name:'Arrendar'}));
  expect(screen.getByRole('heading', {name:'Iniciar Sesión en Ferrefix'})).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Correo electrónico o RUT'), {target:{value:'pedro@example.com'}});
  fireEvent.change(screen.getByLabelText(/Contraseña/), {target:{value:'clave-de-prueba'}});
  fireEvent.submit(screen.getByLabelText(/Contraseña/).closest('form'));
  expect(await screen.findByText('Datos de entrega de la maquinaria')).toBeTruthy();
  expect(screen.getByLabelText(/Dirección Exacta/).value).toBe('');
  expect(screen.getByLabelText('Región *').value).toBe('');
});

test('cambiar region borra la comuna y evita registrar un arriendo con entrega incompleta', async () => {
  mostrarArriendos();
  fireEvent.click(screen.getByRole('button', {name:'Arrendar'}));
  fireEvent.change(screen.getByLabelText('Región *'), {target:{value:'Región Metropolitana'}});
  fireEvent.change(screen.getByLabelText(/Comuna/), {target:{value:'Providencia'}});
  fireEvent.change(screen.getByLabelText('Región *'), {target:{value:'Región de Valparaíso'}});
  expect(screen.getByLabelText(/Comuna/).value).toBe('');
  fireEvent.submit(screen.getByLabelText(/Dirección Exacta/).closest('form'));
  expect(datos.arrendar).not.toHaveBeenCalled();
});
