import { validadores } from '../data/validaciones';
import { normalizarRegion, obtenerComunas } from '../data/chile';

export function datosClienteCompletos(usuario) {
  if (!usuario) return false;
  const campos = {
    nombre: validadores.nombrePersona('El nombre'),
    apellidoPaterno: validadores.nombrePersona('El apellido paterno'),
    rut: validadores.rut, email: validadores.email,
    telefono: validadores.telefono, direccion: validadores.direccion,
  };
  return Object.entries(campos).every(([campo, validar]) => !validar(usuario[campo]))
    && Boolean(usuario.region && usuario.comuna)
    && obtenerComunas(normalizarRegion(usuario.region)).includes(usuario.comuna);
}

export const rutaCompletarDatos = volver => `/cuenta?tab=datos&completar=1&volver=${encodeURIComponent(volver)}`;
