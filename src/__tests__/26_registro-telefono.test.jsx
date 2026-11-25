import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Login from '../pages/Login';

const auth = vi.hoisted(() => ({ registrarUsuario: vi.fn(), iniciarSesion: vi.fn() }));
vi.mock('../data/auth', () => auth);
beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

function mostrarRegistro() {
  render(<MemoryRouter initialEntries={['/registro']}><Login /></MemoryRouter>);
  for (const [nombre, valor] of [
    ['Primer nombre *', 'Pedro'], ['Apellido paterno *', 'González'],
    ['RUN / RUT *', '12345678-5'], ['Correo electrónico *', 'pedro@example.com'],
    ['Contraseña *', 'segura123'],
  ]) fireEvent.change(screen.getByLabelText(nombre), { target: { value: valor } });
}

test('bloquea el registro sin teléfono y con un teléfono incompleto', () => {
  mostrarRegistro();
  expect(screen.getByLabelText('Teléfono de contacto *').required).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: 'Registrarme e Iniciar Sesión' }));
  expect(screen.getByText('El teléfono es obligatorio.')).toBeTruthy();
  expect(auth.registrarUsuario).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Teléfono de contacto *'), { target: { value: '912' } });
  fireEvent.click(screen.getByRole('button', { name: 'Registrarme e Iniciar Sesión' }));
  expect(screen.getByText(/Teléfono chileno inválido/)).toBeTruthy();
  expect(auth.registrarUsuario).not.toHaveBeenCalled();
});

test('envía el teléfono ingresado al registrar la cuenta', async () => {
  auth.registrarUsuario.mockResolvedValue({ ok: true, usuario: { rol: 'cliente' } });
  mostrarRegistro();
  fireEvent.change(screen.getByLabelText('Teléfono de contacto *'), { target: { value: '912345678' } });
  fireEvent.click(screen.getByRole('button', { name: 'Registrarme e Iniciar Sesión' }));
  await waitFor(() => expect(auth.registrarUsuario).toHaveBeenCalledWith(expect.objectContaining({ telefono: '+56 9 1234 5678' })));
});
