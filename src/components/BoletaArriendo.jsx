import BoletaCompra from './BoletaCompra';

export default function BoletaArriendo({ contrato }) {
  const orden = {
    idOrden: contrato.idContrato, fecha: contrato.fechaContrato, cliente: contrato.usuario || {},
    estado: contrato.estado, metodoPago: contrato.metodoPago || 'No registrado',
    subtotal: contrato.totalPagar, total: contrato.totalPagar,
    items: [{ nombre: `${contrato.nombreMaquina} (${contrato.marcaMaquina || contrato.idMaquina})`,
      cantidad: contrato.diasArriendo, precioUnitario: contrato.tarifaDia }],
  };
  return <BoletaCompra orden={orden} titulo="Comprobante de arriendo" embebida mostrarVolver={false}
    etiquetaItems="Arriendo" tituloCantidad="Días" mostrarDespacho={false}
    etiquetaNumero="Número de contrato" subtitulo="Detalle del arriendo">
    <dl className="mt-3 mb-0">
      <dt>Maquinaria</dt><dd>{contrato.nombreMaquina} · Código {contrato.idMaquina}</dd>
      <dt>Período de arriendo</dt><dd>{contrato.fechaInicio} al {contrato.fechaTermino} ({contrato.diasArriendo} días)</dd>
    </dl>
  </BoletaCompra>;
}
