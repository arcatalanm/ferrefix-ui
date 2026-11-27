import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { mostrarToast } from '../components/ToastNotificacion';
import {
  obtenerMaquinarias,
  registrarArriendo,
  EVENTO_MAQUINARIAS_ACTUALIZADAS,
  useEstadoArriendos,
  cargarMaquinarias,
  calcularFechaTermino,
  fechaHoyChile
} from '../data/maquinarias';
import FiltroBusqueda from '../components/FiltroBusqueda';
import TarjetaMaquina from '../components/TarjetaMaquina';
import { contarPor, rangoPrecios, filtrarItems, ordenarItems, leerFiltros, escribirFiltros, hayFiltrosActivos } from '../utils/filtros';
import { obtenerSesionActiva, useSesion, EVENTO_SESION_ACTUALIZADA } from '../data/auth';
import BoletaArriendo from '../components/BoletaArriendo';
import { REGIONES_CHILE, normalizarRegion, obtenerComunas } from '../data/chile';
import {
  validadores,
  validarFormulario
} from '../data/validaciones';

const REGLAS_VALIDACION = {
  direccion: validadores.direccion,
  region: validadores.requerido('La región'),
  comuna: validadores.requerido('La comuna'),
  diasArriendo: (valor) => {
    const dias = Number(valor);
    if (!Number.isInteger(dias) || dias < 1) return 'Ingresa al menos 1 día completo de arriendo.';
    if (dias > 90) return 'El máximo de arriendo es de 90 días.';
    return '';
  },
  fechaInicio: (valor) => !valor || valor < fechaHoyChile() ? 'Selecciona una fecha desde hoy.' : ''
};

function Arriendos() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const sesion = useSesion();
  const estadoArriendos = useEstadoArriendos();
  const [guardando, setGuardando] = useState(false);
  const [maquinarias, setMaquinarias] = useState(obtenerMaquinarias);
  const [maquinaSeleccionada, setMaquinaSeleccionada] = useState(null);
  const [contratoGenerado, setContratoGenerado] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [errores, setErrores] = useState({});
  const [touched, setTouched] = useState({});

  const [regionSeleccionada, setRegionSeleccionada] = useState('');
  const [form, setForm] = useState({
    direccion: '',
    region: '',
    comuna: '',
    diasArriendo: 3,
    fechaInicio: fechaHoyChile()
  });

  useEffect(() => {
    const handleUpdate = () => setMaquinarias(obtenerMaquinarias());
    let idUsuario = obtenerSesionActiva()?.idUsuario;
    const handleSesion = () => {
      const nuevoId = obtenerSesionActiva()?.idUsuario;
      if (nuevoId !== idUsuario) {
        setMaquinaSeleccionada(null);
        setContratoGenerado(null);
        setErrorMsg('');
        idUsuario = nuevoId;
      }
    };
    window.addEventListener(EVENTO_MAQUINARIAS_ACTUALIZADAS, handleUpdate);
    window.addEventListener(EVENTO_SESION_ACTUALIZADA, handleSesion);
    return () => {
      window.removeEventListener(EVENTO_MAQUINARIAS_ACTUALIZADAS, handleUpdate);
      window.removeEventListener(EVENTO_SESION_ACTUALIZADA, handleSesion);
    };
  }, []);

  const filtros = leerFiltros(searchParams);
  const cambiarFiltros = (cambios) => setSearchParams(escribirFiltros(searchParams, cambios), { replace: true });
  const rangoTarifas = useMemo(() => rangoPrecios(maquinarias, 'tarifaDia'), [maquinarias]);
  const maquinasFiltradas = useMemo(() => ordenarItems(
    filtrarItems(maquinarias, filtros, {
      campoPrecio: 'tarifaDia', camposTexto: ['nombre', 'marca', 'categoria', 'idMaquina'], disponible: (m) => m.estado === 'Disponible',
    }), filtros.orden, 'tarifaDia'),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [maquinarias, searchParams]);

  const formatearCLP = (valor) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      maximumFractionDigits: 0
    }).format(valor || 0);
  };

  const abrirModalArriendo = (maq) => {
    const sesionActiva = obtenerSesionActiva();
    if (!sesionActiva) {
      mostrarToast({
        titulo: 'Inicio de Sesión Requerido',
        mensaje: 'Debes iniciar sesión con tu cuenta para arrendar maquinaria en faena.',
        tipo: 'warning'
      });
      navigate('/login?volver=' + encodeURIComponent('/arriendos?arrendar=' + encodeURIComponent(maq.idMaquina)));
      return;
    }
    setMaquinaSeleccionada(maq);

    setForm((prev) => ({
      ...prev,
      direccion: '',
      region: '',
      comuna: ''
    }));
    setRegionSeleccionada('');
    setErrorMsg('');
    setErrores({});
    setTouched({});
  };

  // Al llegar desde la ficha técnica con "Arrendar", se abre el formulario de esa máquina
  useEffect(() => {
    const id = location.state?.arrendar || searchParams.get('arrendar');
    if (!id) return;
    const maq = maquinarias.find((m) => m.idMaquina === id);
    if (!maq) return;
    const cleaned = new URLSearchParams(searchParams);
    cleaned.delete('arrendar');
    navigate({ pathname: location.pathname, search: cleaned.toString() }, { replace: true, state: null });
    queueMicrotask(() => abrirModalArriendo(maq));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maquinarias, location.state, location.search, sesion]);

  const cerrarModal = () => {
    if (guardando) return;
    setMaquinaSeleccionada(null);
    setErrorMsg('');
  };

  const handleChange = (campo, valor) => {
    setForm((prev) => ({ ...prev, [campo]: valor }));
    if (touched[campo]) {
      const validador = REGLAS_VALIDACION[campo];
      if (validador) setErrores((prev) => ({ ...prev, [campo]: validador(valor) }));
    }
  };

  const handleBlur = (campo) => {
    setTouched((prev) => ({ ...prev, [campo]: true }));
    const validador = REGLAS_VALIDACION[campo];
    if (validador) setErrores((prev) => ({ ...prev, [campo]: validador(form[campo]) }));
  };

  const claseCampo = (campo, base = 'form-control form-control-sm rounded-1') =>
    `${base}${errores[campo] ? ' is-invalid' : ''}`;

  const handleCambiarRegion = (nuevaRegion) => {
    const regionNorm = nuevaRegion ? normalizarRegion(nuevaRegion) : '';
    setRegionSeleccionada(regionNorm);
    const comuna = '';
    setForm((prev) => ({ ...prev, region: regionNorm, comuna }));
    setErrores((prev) => ({ ...prev, comuna: '' }));
  };

  const handleConfirmarArriendo = async (e) => {
    e.preventDefault();
    if (guardando) return;
    if (!obtenerSesionActiva()) {
      navigate('/login?volver=' + encodeURIComponent('/arriendos?arrendar=' + encodeURIComponent(maquinaSeleccionada.idMaquina)));
      return;
    }
    setErrorMsg('');

    const nuevosErrores = validarFormulario(REGLAS_VALIDACION, form);
    if (form.comuna && !obtenerComunas(form.region).includes(form.comuna)) nuevosErrores.comuna = 'Selecciona una comuna de la región elegida.';
    setErrores(nuevosErrores);
    setTouched(
      Object.keys(REGLAS_VALIDACION).reduce((acc, campo) => ({ ...acc, [campo]: true }), {})
    );

    if (Object.keys(nuevosErrores).length > 0) {
      return;
    }

    const idUsuario = obtenerSesionActiva()?.idUsuario;
    setGuardando(true);
    const res = await registrarArriendo({
      idMaquina: maquinaSeleccionada.idMaquina,
      direccion: form.direccion,
      region: regionSeleccionada,
      comuna: form.comuna,
      diasArriendo: form.diasArriendo,
      fechaInicio: form.fechaInicio
    });
    setGuardando(false);
    if (idUsuario !== obtenerSesionActiva()?.idUsuario) return;

    if (!res.ok) {
      setErrorMsg(res.error);
      setErrores(res.errores || {});
      return;
    }

    setErrores({});
    setTouched({});
    setContratoGenerado(res.contrato);
    setMaquinaSeleccionada(null);
  };

  return (
    <div className="arriendos-page py-4 py-lg-5">
      <div className="container">

        <nav aria-label="breadcrumb" className="mb-4">
          <ol className="breadcrumb arriendos-breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/">Inicio</Link></li>
            <li className="breadcrumb-item active" aria-current="page">Arriendo de Maquinaria</li>
          </ol>
        </nav>

        <div id="catalogo-maquinas" className="mb-5">
          {estadoArriendos.errorMaquinas && <div className="alert alert-danger" role="alert">
            {estadoArriendos.errorMaquinas}
            <button type="button" className="btn btn-outline-dark btn-sm ms-2" onClick={cargarMaquinarias}>Reintentar</button>
          </div>}
          {estadoArriendos.cargandoMaquinas && maquinarias.length === 0 && <p role="status">Cargando maquinaria…</p>}
          {!estadoArriendos.cargandoMaquinas && !estadoArriendos.errorMaquinas && maquinarias.length === 0 && <p>No hay maquinaria disponible en el catálogo.</p>}

          {maquinarias.length > 0 && (
            <div className="row g-4">
              <div className="col-12 col-lg-3">
                <FiltroBusqueda
                  busqueda={{ valor: filtros.q, onChange: (v) => cambiarFiltros({ q: v }), placeholder: 'Ej: Betonera, generador…', etiqueta: 'Buscar maquinaria' }}
                  categorias={{ opciones: contarPor(maquinarias, 'categoria'), seleccionada: filtros.categoria, onChange: (v) => cambiarFiltros({ categoria: v }) }}
                  disponibilidad={{ activo: filtros.soloDisponibles, onChange: (v) => cambiarFiltros({ soloDisponibles: v }), etiqueta: 'Solo equipos disponibles' }}
                  precio={{ ...rangoTarifas, valorMin: filtros.precioMin, valorMax: filtros.precioMax, titulo: 'Tarifa diaria',
                    onChange: (min, max) => cambiarFiltros({ precioMin: min, precioMax: max }) }}
                  marcas={{ opciones: contarPor(maquinarias, 'marca'), seleccionadas: filtros.marcas, onChange: (v) => cambiarFiltros({ marcas: v }) }}
                  hayFiltros={hayFiltrosActivos(filtros)}
                  onLimpiar={() => setSearchParams({}, { replace: true })}
                />
              </div>

              <div className="col-12 col-lg-9">
                <div className="maq-barra d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <div>
                    <h1 className="arriendos-section-title mb-0">Maquinarias disponibles</h1>
                    <span className="arriendos-section-sub" role="status">
                      Mostrando {maquinasFiltradas.length} de {maquinarias.length} {maquinarias.length === 1 ? 'equipo' : 'equipos'}
                    </span>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <label htmlFor="orden-maquinas" className="marca-label mb-0">Ordenar:</label>
                    <select id="orden-maquinas" className="form-select form-select-sm shadow-none" value={filtros.orden}
                      onChange={(e) => cambiarFiltros({ orden: e.target.value })}>
                      <option value="default">Recomendados</option>
                      <option value="nombre-asc">Nombre: A - Z</option>
                      <option value="precio-asc">Tarifa: menor a mayor</option>
                      <option value="precio-desc">Tarifa: mayor a menor</option>
                    </select>
                  </div>
                </div>

                {maquinasFiltradas.length === 0 ? (
                  <div className="maq-vacio">
                    <i className="bi bi-search" aria-hidden="true"></i>
                    <p className="mb-3">Ninguna maquinaria coincide con los filtros seleccionados.</p>
                    <button type="button" className="btn btn-ambar" onClick={() => setSearchParams({}, { replace: true })}>Restablecer filtros</button>
                  </div>
                ) : (
                  <div className="maq-lista">
                    {maquinasFiltradas.map((maq) => (
                      <TarjetaMaquina key={maq.idMaquina} maquina={maq} onArrendar={abrirModalArriendo} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

      </div>

      {maquinaSeleccionada && (
        <div className="modal modal-backdrop-custom fade show d-block" tabIndex="-1">
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content rounded-1 border-0 shadow">

              <div className="modal-header arriendo-modal-head border-bottom py-2 px-3">
                <h5 className="modal-title arriendo-modal-title mb-0">
                  Solicitud de Arriendo de Equipo: {maquinaSeleccionada.nombre}
                </h5>
                <button type="button" className="btn-close btn-close-sm" onClick={cerrarModal}></button>
              </div>

              <form onSubmit={handleConfirmarArriendo} noValidate>
                <div className="modal-body p-3 p-md-4">

                  <div className="arriendo-summary p-3 mb-4 d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <div>
                      <strong className="arriendo-summary-name d-block">{maquinaSeleccionada.nombre}</strong>
                      <small className="arriendo-summary-meta">Código: {maquinaSeleccionada.idMaquina} | Marca: {maquinaSeleccionada.marca}</small>
                    </div>
                    <div className="arriendo-summary-end">
                      <span className="arriendo-summary-label d-block">Tarifa Diaria:</span>
                      <strong className="arriendo-summary-value">{formatearCLP(maquinaSeleccionada.tarifaDia)}</strong>
                    </div>
                  </div>

                  {errorMsg && (
                    <div className="alert alert-danger arriendo-alert py-2 px-3 rounded-1 mb-3">
                      <i className="bi bi-exclamation-triangle-fill me-1"></i>
                      {errorMsg}
                    </div>
                  )}

                  <h4 className="arriendo-modal-section-title mb-3">Datos de entrega de la maquinaria</h4>
                  <p className="text-muted small">Indica la ubicación de esta faena. Tus datos personales se toman de tu cuenta.</p>

                  <div className="row g-3 mb-4">
                    <div className="col-12 col-md-5">
                      <label htmlFor="arriendo-region" className="form-label arriendo-label mb-1">
                        Región *
                      </label>
                      <select id="arriendo-region"
                        className={claseCampo('region', 'form-select form-select-sm rounded-1')}
                        value={regionSeleccionada}
                        onChange={(e) => handleCambiarRegion(e.target.value)}
                        onBlur={() => handleBlur('region')}
                        required
                      >
                        <option value="">Selecciona una región</option>
                        {REGIONES_CHILE.map((r) => (
                          <option key={r.region} value={r.region}>{r.region}</option>
                        ))}
                      </select>
                      {errores.region && <div className="invalid-feedback">{errores.region}</div>}
                    </div>

                    <div className="col-12 col-md-7">
                      <label htmlFor="arriendo-comuna" className="form-label arriendo-label mb-1">
                        Comuna (Opciones autorizadas) *
                      </label>
                      <div className="input-group input-group-sm">
                        <span className="input-group-text arriendo-input-icon"><i className="bi bi-search"></i></span>
                        <select id="arriendo-comuna"
                          className={`form-select form-select-sm rounded-end-1${errores.comuna ? ' is-invalid' : ''}`}
                          value={form.comuna}
                          disabled={!regionSeleccionada}
                          onChange={(e) => handleChange('comuna', e.target.value)}
                          onBlur={() => handleBlur('comuna')}
                          required
                        >
                          <option value="">Selecciona una comuna</option>
                          {(regionSeleccionada ? obtenerComunas(regionSeleccionada) : []).map((com) => (
                            <option key={com} value={com}>{com}</option>
                          ))}
                        </select>
                      </div>
                      {errores.comuna && <div className="invalid-feedback d-block">{errores.comuna}</div>}
                    </div>

                    <div className="col-12">
                      <label htmlFor="arriendo-direccion" className="form-label arriendo-label mb-1">
                        Dirección Exacta de la Obra *
                      </label>
                      <input id="arriendo-direccion"
                        type="text"
                        className={claseCampo('direccion')}
                        placeholder="Ej: Pasaje Los Aromos 740, Faena Constructora Sur"
                        value={form.direccion}
                        onChange={(e) => handleChange('direccion', e.target.value)}
                        onBlur={() => handleBlur('direccion')}
                        required
                      />
                      {errores.direccion && <div className="invalid-feedback">{errores.direccion}</div>}
                    </div>
                  </div>

                  <h4 className="arriendo-modal-section-title mb-3">
                    Período de Arriendo y Cálculo de Tarifa
                  </h4>

                  <div className="row g-3 mb-3">
                    <div className="col-12 col-md-6">
                      <label htmlFor="arriendo-fecha" className="form-label arriendo-label mb-1">Fecha de Inicio *</label>
                      <input id="arriendo-fecha"
                        type="date"
                        className={claseCampo('fechaInicio')}
                        value={form.fechaInicio}
                        min={fechaHoyChile()}
                        onChange={(e) => handleChange('fechaInicio', e.target.value)}
                        onBlur={() => handleBlur('fechaInicio')}
                        required
                      />
                    </div>

                    <div className="col-12 col-md-6">
                      <label htmlFor="arriendo-dias" className="form-label arriendo-label mb-1">Días de Arriendo *</label>
                      <input id="arriendo-dias"
                        type="number"
                        min="1"
                        max="90"
                        className={claseCampo('diasArriendo', 'form-control form-control-sm rounded-1 arriendo-mono')}
                        value={form.diasArriendo}
                        onChange={(e) => handleChange('diasArriendo', e.target.value)}
                        onBlur={() => handleBlur('diasArriendo')}
                        required
                      />
                      {errores.diasArriendo && <div className="invalid-feedback">{errores.diasArriendo}</div>}
                    </div>
                    <div className="col-12">
                      {errores.fechaInicio && <div className="invalid-feedback d-block">{errores.fechaInicio}</div>}
                      <span className="arriendo-help-text">Fecha de término: {calcularFechaTermino(form.fechaInicio, form.diasArriendo) || 'Selecciona el período'} (día incluido)</span>
                    </div>
                  </div>

                  <div className="arriendo-summary p-3 d-flex justify-content-between align-items-center">
                    <div>
                      <span className="arriendo-total-label d-block">
                        {form.diasArriendo} día(s) × {formatearCLP(maquinaSeleccionada.tarifaDia)}
                      </span>
                      <strong className="arriendo-total-name">Total del Contrato de Arriendo:</strong>
                    </div>
                    <strong className="arriendo-total-value">
                      {formatearCLP(maquinaSeleccionada.tarifaDia * form.diasArriendo)}
                    </strong>
                  </div>

                </div>

                <div className="modal-footer arriendo-modal-foot border-top py-2 px-3">
                  <button type="button" className="btn btn-outline-secondary btn-sm rounded-1" onClick={cerrarModal} disabled={guardando}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-ambar arriendo-btn btn-sm rounded-1 px-4 shadow-sm" disabled={guardando}>
                    {guardando ? 'Confirmando…' : 'Confirmar Arriendo'}
                  </button>
                </div>
              </form>

            </div>
          </div>
        </div>
      )}

      {contratoGenerado && (
        <div className="modal modal-backdrop-custom fade show d-block" tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content rounded-1 border-0 shadow">
              <div className="modal-header arriendo-modal-head border-bottom py-2 px-3">
                <h5 className="modal-title arriendo-modal-title mb-0">
                  Contrato de Arriendo #{contratoGenerado.idContrato}
                </h5>
                <button type="button" className="btn-close btn-close-sm" onClick={() => setContratoGenerado(null)}></button>
              </div>

              <div className="modal-body p-3">
                <BoletaArriendo contrato={contratoGenerado} />
              </div>

              <div className="modal-footer arriendo-modal-foot border-top py-2 px-3">
                <button type="button" className="btn btn-ambar arriendo-btn btn-sm rounded-1" onClick={() => setContratoGenerado(null)}>
                  Aceptar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default Arriendos;
