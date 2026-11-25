import { afterEach, expect, test } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import HistorialRegistros from '../components/HistorialRegistros';

afterEach(cleanup);
const cliente = { nombre: 'Pedro', apellidoPaterno: 'González', rut: '12.345.678-5', email: 'pedro@example.com',
  telefono: '+56 9 1234 5678', direccion: 'Providencia 123', region: 'Metropolitana de Santiago', comuna: 'Providencia' };

test('abre y cierra la boleta desde una fila que solo muestra ID, fecha y total', () => {
  const orden = { idOrden: 'ORD-1', fecha: '21-11-2026', estado: 'Pendiente de pago', cliente,
    subtotal: 10000, despacho: 3990, total: 13990, metodoPago: 'Transferencia Bancaria',
    items: [{ nombre: 'Taladro', cantidad: 2, precioUnitario: 5000 }] };
  render(<MemoryRouter><HistorialRegistros registros={[orden]} /></MemoryRouter>);
  const fila = screen.getByLabelText('Ver boleta de compra ORD-1');
  const detalle = fila.closest('details');
  expect(detalle.open).toBe(false);
  expect(fila.textContent).toContain('ORD-1');
  expect(fila.textContent).not.toContain('Pedro');
  fireEvent.click(fila);
  expect(detalle.open).toBe(true);
  expect(screen.getByText('Taladro')).toBeTruthy();
  expect(screen.getByText('Estado: Pendiente de pago')).toBeTruthy();
  expect(screen.queryByText('Pago procesado')).toBeNull();
  expect(screen.getByText('Total', { selector: 'dt' }).parentElement.textContent).toContain('$13.990');
  fireEvent.click(fila);
  expect(detalle.open).toBe(false);
});

