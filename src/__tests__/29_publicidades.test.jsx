import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import GeneradorPublicidades from '../components/GeneradorPublicidades';
import Home from '../pages/Home';
import { cargarPublicidades, obtenerPublicidades } from '../data/publicidades';

const api = vi.hoisted(() => ({ get:vi.fn(), put:vi.fn(), post:vi.fn() }));
vi.mock('../services/api', () => ({ clienteApi:{http:api} }));
vi.mock('../data/productos', () => ({ obtenerProductos:()=>[], EVENTO_PRODUCTOS_ACTUALIZADOS:'productos-prueba' }));
vi.mock('../components/GeneradorProductos', () => ({default:()=>null}));
vi.mock('../components/CarruselHome', () => ({default:()=>null}));
vi.mock('gsap', () => ({gsap:{registerPlugin:vi.fn()}}));
vi.mock('gsap/ScrollTrigger', () => ({ScrollTrigger:{refresh:vi.fn()}}));
vi.mock('@gsap/react', () => ({useGSAP:vi.fn()}));

let persisted;
beforeEach(async () => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  persisted=[{id:'maderas', titulo:'Oferta de maderas', subtitulo:'', enlace:'/catalogo?categoria=Maderas', estilo:'maderas',
    tamanoTitulo:60, tamanoSubtitulo:24, activo:true, orden:1, ofertas:[]}];
  api.get.mockImplementation(async () => ({data:structuredClone(persisted)}));
  api.put.mockImplementation(async (url, data) => {
    const id=decodeURIComponent(url.split('/').pop());
    const index=persisted.findIndex(p=>p.id===id);
    persisted[index]={...persisted[index],...data};
    return {data:structuredClone(persisted[index])};
  });
  api.post.mockImplementation(async (_url, data) => {
    const result={...data,id:'nueva',ofertas:[]}; persisted.push(result); return {data:structuredClone(result)};
  });
  await cargarPublicidades();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const mostrar = () => render(<MemoryRouter><GeneradorPublicidades /><Home /></MemoryRouter>);

test('desactivar y reactivar guarda activo en la API y actualiza el Home sin recargar', async () => {
  const view=mostrar();
  expect(view.container.querySelector('[data-publicidad="maderas"]')).toBeTruthy();
  fireEvent.click(screen.getByRole('checkbox',{name:/Mostrar en el Home/}));
  fireEvent.click(screen.getByRole('button',{name:'Guardar cambios'}));
  await waitFor(()=>expect(api.put).toHaveBeenCalledWith('/catalogo/bloques-home/maderas',expect.objectContaining({activo:false})));
  await waitFor(()=>expect(view.container.querySelector('[data-publicidad="maderas"]')).toBeNull());
  expect(persisted[0].activo).toBe(false);
  await cargarPublicidades();
  expect(view.container.querySelector('[data-publicidad="maderas"]')).toBeNull();
  fireEvent.click(screen.getByRole('checkbox',{name:/Mostrar en el Home/}));
  fireEvent.click(screen.getByRole('button',{name:'Guardar cambios'}));
  await waitFor(()=>expect(persisted[0].activo).toBe(true));
  expect(await screen.findByText('Publicidad guardada y activa en el Home.')).toBeTruthy();
  expect(view.container.querySelector('[data-publicidad="maderas"]')).toBeTruthy();
});

test('crea una publicidad nueva, la conserva en borrador y permite publicarla', async () => {
  const view=mostrar();
  fireEvent.click(screen.getByRole('button',{name:'Nueva publicidad'}));
  fireEvent.change(screen.getByLabelText('Título del cartel'),{target:{value:'Oferta de herramientas'}});
  fireEvent.click(screen.getByRole('button',{name:'Crear publicidad'}));
  await waitFor(()=>expect(api.post).toHaveBeenCalledWith('/catalogo/bloques-home',expect.objectContaining({titulo:'Oferta de herramientas',activo:false})));
  await screen.findByRole('heading',{name:'Editar banner publicitario'});
  expect(view.container.querySelector('[data-publicidad="nueva"]')).toBeNull();
  fireEvent.click(screen.getByRole('checkbox',{name:/Mostrar en el Home/}));
  fireEvent.click(screen.getByRole('button',{name:'Guardar cambios'}));
  await waitFor(()=>expect(view.container.querySelector('[data-publicidad="nueva"]')).toBeTruthy());
  expect(persisted.find(p=>p.id==='nueva').activo).toBe(true);
});

test('si la API rechaza el cambio conserva el Home y permite reintentar', async () => {
  api.put.mockRejectedValueOnce({response:{status:503,data:{detail:'Autenticación temporalmente no disponible.'}}});
  const view=mostrar();
  fireEvent.click(screen.getByRole('checkbox',{name:/Mostrar en el Home/}));
  fireEvent.click(screen.getByRole('button',{name:'Guardar cambios'}));
  expect((await screen.findByRole('alert')).textContent).toContain('Autenticación temporalmente no disponible.');
  expect(obtenerPublicidades()[0].activo).toBe(true);
  expect(view.container.querySelector('[data-publicidad="maderas"]')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Guardar cambios'}));
  await waitFor(()=>expect(view.container.querySelector('[data-publicidad="maderas"]')).toBeNull());
});

test('informa el campo rechazado sin registrar tokens', async () => {
  api.put.mockRejectedValueOnce({response:{status:400,data:{detail:'Revisa los campos enviados.', errores:{enlace:'Usa una ruta interna del sitio.'}}},
    config:{headers:{Authorization:'Bearer NO_REGISTRAR'}}});
  const view=mostrar();
  fireEvent.click(screen.getByRole('button',{name:'Guardar cambios'}));
  expect((await screen.findByRole('alert')).textContent).toContain('Enlace: Usa una ruta interna del sitio.');
  expect(view.container.querySelector('[data-publicidad="maderas"]')).toBeTruthy();
  expect(console.error).toHaveBeenCalledWith('Error al guardar la publicidad.',
    {operacion:'actualizar',estadoHTTP:400,tipo:'Error',codigo:null});
  expect(JSON.stringify(console.error.mock.calls)).not.toContain('NO_REGISTRAR');
});

test('los campos opcionales vacios no impiden enviar la activacion al servidor', async () => {
  persisted[0].subtitulo=null;
  persisted[0].enlace=null;
  await cargarPublicidades();
  mostrar();
  fireEvent.click(screen.getByRole('checkbox',{name:/Mostrar en el Home/}));
  fireEvent.click(screen.getByRole('button',{name:'Guardar cambios'}));
  await waitFor(()=>expect(api.put).toHaveBeenCalledWith('/catalogo/bloques-home/maderas',
    expect.objectContaining({activo:false,subtitulo:'',enlace:'/catalogo'})));
});
