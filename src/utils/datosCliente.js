import { validadores } from '../data/validaciones';

export function datosClienteCompletos(usuario) {
  if (!usuario) return false;
  const campos = {
    nombre: validadores.nombrePersona('El nombre'),
    apellidoPaterno: validadores.nombrePersona('El apellido paterno'),
    rut: validadores.rut, email: validadores.email,
    telefono: validadores.telefono,
  };
  return Object.entries(campos).every(([campo, validar]) => !validar(usuario[campo]));
}

export const rutaCompletarDatos = volver => `/cuenta?tab=datos&completar=1&volver=${encodeURIComponent(volver)}`;
