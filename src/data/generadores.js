import {
  TOTAL_TARJETAS_PUBLICIDAD, EVENTO_PUBLICIDADES_ACTUALIZADAS,
  cargarPublicidades, obtenerTarjetasPublicidad, guardarTarjetaPublicidad,
  quitarTarjetaPublicidad, usePublicidades,
} from './publicidades';

export const TOTAL_SLOTS_OFERTA = TOTAL_TARJETAS_PUBLICIDAD;
export const ENLACE_POR_DEFECTO = '/catalogo';
export const EVENTO_GENERADORES_ACTUALIZADOS = EVENTO_PUBLICIDADES_ACTUALIZADAS;
export const useEstadoGeneradores = usePublicidades;
export const cargarOfertas = cargarPublicidades;
export const obtenerOfertasGeneradas = obtenerTarjetasPublicidad;
export const obtenerEnlacesOferta = id => obtenerTarjetasPublicidad(id).map(oferta => oferta?.enlace || null);
export const guardarOfertaGenerada = (indice, datos, publicidad = 'maderas') => guardarTarjetaPublicidad(publicidad, indice, datos);
export const eliminarOfertaGenerada = (indice, publicidad = 'maderas') => quitarTarjetaPublicidad(publicidad, indice);
