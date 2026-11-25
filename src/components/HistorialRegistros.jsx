import BoletaCompra from './BoletaCompra';
import BoletaArriendo from './BoletaArriendo';

const moneda = valor => new Intl.NumberFormat('es-CL', {
  style: 'currency', currency: 'CLP', maximumFractionDigits: 0,
}).format(valor || 0);

export default function HistorialRegistros({ registros, arriendos = false }) {
  return <div className="historial-registros">
    <div className="historial-columnas" aria-hidden="true"><span>{arriendos ? 'ID del arriendo' : 'ID de compra'}</span><span>Fecha</span><span>Total</span><span /></div>
    {registros.map(registro => {
      const id = arriendos ? registro.idContrato : registro.idOrden;
      return <details key={id} className="historial-registro">
        <summary className="historial-fila" aria-label={`Ver ${arriendos ? 'comprobante de arriendo' : 'boleta de compra'} ${id}`}>
          <span className="historial-id marca-mono">#{id}</span>
          <span className="historial-fecha">{arriendos ? registro.fechaContrato : registro.fecha}</span>
          <strong className="historial-total marca-mono">{moneda(arriendos ? registro.totalPagar : registro.total)}</strong>
          <i className="bi bi-chevron-down historial-flecha" aria-hidden="true" />
        </summary>
        <div className="historial-documento">
          {arriendos ? <BoletaArriendo contrato={registro} /> : <BoletaCompra orden={registro} embebida mostrarVolver={false} />}
        </div>
      </details>;
    })}
  </div>;
}
