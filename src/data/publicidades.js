import { useSyncExternalStore } from 'react';
import { clienteApi } from '../services/api';
import { obtenerMensajeApi } from '../services/crearClienteApi';

export const EVENTO_PUBLICIDADES_ACTUALIZADAS = 'ferrefix:publicidades_actualizadas';
export const TOTAL_TARJETAS_PUBLICIDAD = 4;
const RUTA_BLOQUES_HOME = '/catalogo/bloques-home';
let estado = { publicidades: [], cargando: false, cargado: false, error: '' };
let revision = 0;
const mediaBase = (import.meta.env.VITE_MEDIA_URL || '/media').replace(/\/$/, '');
const adaptarOferta = oferta => ({ ...oferta,
  imagen: oferta.imagen?.startsWith('/media/') ? mediaBase + oferta.imagen.slice(6) : oferta.imagen,
});
const adaptar = publicidad => ({ ...publicidad, ofertas: (publicidad.ofertas || []).map(adaptarOferta) });
const ordenar = lista => [...lista].sort((a, b) => a.orden - b.orden || a.id.localeCompare(b.id));
const publicar = cambios => {
  estado = { ...estado, ...cambios };
  window.dispatchEvent(new CustomEvent(EVENTO_PUBLICIDADES_ACTUALIZADAS));
};
const suscribir = callback => {
  window.addEventListener(EVENTO_PUBLICIDADES_ACTUALIZADAS, callback);
  return () => window.removeEventListener(EVENTO_PUBLICIDADES_ACTUALIZADAS, callback);
};
export const usePublicidades = () => useSyncExternalStore(suscribir, () => estado);
export const obtenerPublicidades = () => estado.publicidades;
export const obtenerTarjetasPublicidad = (id = 'maderas') => {
  const tarjetas = Array(TOTAL_TARJETAS_PUBLICIDAD).fill(null);
  estado.publicidades.find(p => p.id === id)?.ofertas.forEach(oferta => { tarjetas[oferta.indice] = oferta; });
  return tarjetas;
};

export async function cargarPublicidades() {
  const actual = ++revision;
  publicar({ cargando: true, error: '' });
  try {
    const { data } = await clienteApi.http.get(RUTA_BLOQUES_HOME, { omitirAuth: true });
    if (actual !== revision) return;
    publicar({ publicidades: ordenar(data.map(adaptar)), cargando: false, cargado: true });
  } catch (error) {
    if (actual === revision) publicar({ cargando: false, error: obtenerMensajeApi(error) });
  }
}

export const datosPublicidad = p => ({
  titulo: p.titulo.trim(), subtitulo: (p.subtitulo ?? '').trim(), enlace: (p.enlace ?? '').trim() || '/catalogo',
  estilo: p.estilo, tamanoTitulo: Number(p.tamanoTitulo), tamanoSubtitulo: Number(p.tamanoSubtitulo),
  activo: p.activo, orden: Number(p.orden),
});

export async function guardarHomeInicial() {
  try {
    const { data } = await clienteApi.http.post(`${RUTA_BLOQUES_HOME}/home-inicial`);
    return data;
  } catch (error) { throw new Error(obtenerMensajeApi(error), { cause: error }); }
}

export async function guardarPublicidad(form, id) {
  try {
    const datos = datosPublicidad(form);
    const { data } = id
      ? await clienteApi.http.put(`${RUTA_BLOQUES_HOME}/${encodeURIComponent(id)}`, datos)
      : await clienteApi.http.post(RUTA_BLOQUES_HOME, datos);
    revision += 1;
    const publicidad = adaptar(data);
    publicar({ publicidades: ordenar([...estado.publicidades.filter(p => p.id !== publicidad.id), publicidad]),
      cargando: false, error: '' });
    return publicidad;
  } catch (error) {
    // No registrar el objeto Axios: puede contener Authorization y el token.
    console.error('Error al guardar la publicidad.', {
      operacion: id ? 'actualizar' : 'crear', estadoHTTP: error.response?.status ?? null,
      tipo: error.name || 'Error', codigo: error.code || null,
    });
    const etiquetas = { titulo: 'Título', subtitulo: 'Subtítulo', enlace: 'Enlace', estilo: 'Diseño',
      tamanoTitulo: 'Tamaño del título', tamanoSubtitulo: 'Tamaño del subtítulo', activo: 'Mostrar en el Home', orden: 'Orden' };
    const campos = Object.entries(error.response?.data?.errores || {})
      .map(([campo, detalle]) => `${etiquetas[campo] || 'Publicidad'}: ${detalle}`).join(' ');
    const mensaje = campos || error.response?.data?.detail
      || (error.response ? 'El servidor no pudo guardar la publicidad. Intenta nuevamente.'
        : error.request ? 'No se pudo conectar con el servidor para guardar la publicidad.'
          : 'No se pudieron preparar los datos de la publicidad. Recarga la página e intenta nuevamente.');
    throw new Error(mensaje, { cause: error });
  }
}

export async function guardarTarjetaPublicidad(id, indice, datos) {
  try {
    const { data } = await clienteApi.http.put(`/catalogo/ofertas/${indice}`, datos, { params: { publicidad: id } });
    actualizarTarjeta(id, indice, adaptarOferta(data));
    return true;
  } catch (error) { throw new Error(obtenerMensajeApi(error), { cause: error }); }
}

export async function quitarTarjetaPublicidad(id, indice) {
  try {
    await clienteApi.http.delete(`/catalogo/ofertas/${indice}`, { params: { publicidad: id } });
    actualizarTarjeta(id, indice, null);
    return true;
  } catch (error) { throw new Error(obtenerMensajeApi(error), { cause: error }); }
}

function actualizarTarjeta(id, indice, tarjeta) {
  revision += 1;
  publicar({ publicidades: estado.publicidades.map(p => p.id !== id ? p : ({ ...p,
    ofertas: [...p.ofertas.filter(o => o.indice !== indice), ...(tarjeta ? [tarjeta] : [])],
  })), cargando: false, error: '' });
}
