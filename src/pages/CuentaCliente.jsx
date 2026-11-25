import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { obtenerSesionActiva, actualizarDatosUsuario, refrescarPerfil, EVENTO_SESION_ACTUALIZADA } from "../data/auth";
import { obtenerOrdenes, EVENTO_ORDENES_ACTUALIZADAS, cargarOrdenes, useEstadoOrdenes } from "../data/ordenes";
import { obtenerContratosArriendo, EVENTO_MAQUINARIAS_ACTUALIZADAS, useEstadoArriendos, cargarContratosArriendo } from "../data/maquinarias";
import { REGIONES_CHILE, normalizarRegion, obtenerComunas } from "../data/chile";
import { validadores, formatearRut, formatearTelefono } from "../data/validaciones";
import { mostrarToast } from "../components/ToastNotificacion";
import { nombreCompleto } from "../utils/usuario";
import HistorialRegistros from '../components/HistorialRegistros';
import { datosClienteCompletos } from '../utils/datosCliente';

export default function CuentaCliente() {
  const estadoOrdenes = useEstadoOrdenes();
  const estadoArriendos = useEstadoArriendos();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabActiva = ["datos", "compras", "arriendos"].includes(searchParams.get("tab")) ? searchParams.get("tab") : "datos";

  const [sesion, setSesion] = useState(obtenerSesionActiva);
  const [ordenes, setOrdenes] = useState([]);
  const [arriendos, setArriendos] = useState([]);

  const [editando, setEditando] = useState(searchParams.get("completar") === "1");
  const [guardando, setGuardando] = useState(false);
  const [formDatos, setFormDatos] = useState({
    nombre: "",
    segNombre: "",
    apellidoPaterno: "",
    apellidoMaterno: "",
    rut: "",
    email: "",
    telefono: "",
    direccion: "",
    region: "",
    comuna: ""
  });
  const [errores, setErrores] = useState({});

  useEffect(() => {
    const handleSesion = () => {
      const s = obtenerSesionActiva();
      setSesion(s);
      if (s) {
        setFormDatos({
          nombre: s.nombre || "",
          segNombre: s.segNombre || "",
          apellidoPaterno: s.apellidoPaterno || "",
          apellidoMaterno: s.apellidoMaterno || "",
          rut: s.rut || "",
          email: s.email || "",
          telefono: s.telefono || "",
          direccion: s.direccion || "",
          region: s.region ? normalizarRegion(s.region) : "",
          comuna: s.comuna || ""
        });
      }
    };

    handleSesion();
    window.addEventListener(EVENTO_SESION_ACTUALIZADA, handleSesion);
    if (obtenerSesionActiva()) {
      refrescarPerfil().then((res) => {
        if (!res.ok) mostrarToast({ titulo: 'No se pudo consultar el perfil', mensaje: res.mensaje, tipo: 'danger' });
      });
    }
    return () => window.removeEventListener(EVENTO_SESION_ACTUALIZADA, handleSesion);
  }, []);

  useEffect(() => {
    if (!sesion) return;

    const cargarCompras = () => {
      const todas = obtenerOrdenes();
      const mias = todas.filter(
        (o) =>
          o.idUsuario === sesion.idUsuario
      );
      setOrdenes(mias);
    };

    const cargarArriendos = () => {
      const todos = obtenerContratosArriendo();
      const mios = todos.filter(
        (c) =>
          c.usuario?.idUsuario === sesion.idUsuario
      );
      setArriendos(mios);
    };

    cargarCompras();
    cargarArriendos();

    window.addEventListener(EVENTO_ORDENES_ACTUALIZADAS, cargarCompras);
    window.addEventListener(EVENTO_MAQUINARIAS_ACTUALIZADAS, cargarArriendos);

    return () => {
      window.removeEventListener(EVENTO_ORDENES_ACTUALIZADAS, cargarCompras);
      window.removeEventListener(EVENTO_MAQUINARIAS_ACTUALIZADAS, cargarArriendos);
    };
  }, [sesion]);

  const cambiarTab = (nuevaTab) => {
    setSearchParams({ tab: nuevaTab });
  };

  const handleGuardarDatos = async (e) => {
    e.preventDefault();
    if (guardando) return;
    const errs = {};

    for (const [campo, etiqueta, obligatorio] of [
      ['nombre', 'El primer nombre', true], ['segNombre', 'El segundo nombre', false],
      ['apellidoPaterno', 'El apellido paterno', true], ['apellidoMaterno', 'El apellido materno', false],
    ]) {
      const error = validadores.nombrePersona(etiqueta, obligatorio)(formDatos[campo]);
      if (error) errs[campo] = error;
    }
    const errRut = validadores.rut(formDatos.rut);
    if (errRut) errs.rut = errRut;
    const errTel = validadores.telefono(formDatos.telefono);
    if (errTel) errs.telefono = errTel;
    const errDireccion = validadores.direccion(formDatos.direccion);
    if (errDireccion) errs.direccion = errDireccion;
    if (!formDatos.region) errs.region = 'Selecciona una región.';
    if (!formDatos.comuna || !obtenerComunas(formDatos.region).includes(formDatos.comuna)) errs.comuna = 'Selecciona una comuna.';

    setErrores(errs);
    if (Object.keys(errs).length > 0) return;

    setGuardando(true);
    const res = await actualizarDatosUsuario(formDatos);
    setGuardando(false);
    if (!res.ok) { setErrores(res.errores || {}); mostrarToast({ titulo: "No se guardaron los datos", mensaje: res.mensaje, tipo: "danger" }); return; }
    if (res.ok) {
      setEditando(false);
      mostrarToast({
        titulo: "¡Datos Actualizados!",
        mensaje: "Tus datos de despacho han sido guardados con éxito para futuras compras.",
        tipo: "success"
      });
    }
  };

  if (!sesion) {
    return (
      <div className="cuenta-cliente-page py-5">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-12 col-md-8 col-lg-6 text-center">
              <div className="auth-card p-5 shadow-sm rounded-1 bg-white border">
                <i className="bi bi-shield-lock text-warning display-4 mb-3 d-block"></i>
                <h1 className="marca-titulo h3 mb-2">Acceso a Mi Cuenta Ferrefix</h1>
                <p className="text-secondary mb-4">
                  Inicia sesión con tu cuenta de cliente para revisar tu historial de compras, contratos de maquinaria y gestionar tus datos de despacho automático.
                </p>
                <div className="d-flex gap-2 justify-content-center">
                  <Link to="/login?volver=/cuenta" className="btn btn-ambar px-4 py-2 rounded-1 fw-bold">
                    Iniciar Sesión
                  </Link>
                  <Link to="/registro" className="btn btn-outline-dark px-4 py-2 rounded-1">
                    Registrarme
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cuenta-cliente-page py-4 py-lg-5">
      <div className="container">

        <nav aria-label="breadcrumb" className="mb-4">
          <ol className="breadcrumb mb-0 small">
            <li className="breadcrumb-item"><Link to="/" className="text-decoration-none text-muted">Inicio</Link></li>
            <li className="breadcrumb-item active" aria-current="page">Mi Cuenta</li>
          </ol>
        </nav>

        <div className="brand-hero rounded-1 p-4 p-md-5 mb-4 shadow-sm">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <h1 className="brand-hero-title mb-1">
                Bienvenido/a, {sesion.nombre}
              </h1>
              <p className="brand-hero-text mb-0">
                Gestiona tus datos de despacho automático para checkout rápido, revisa tus pedidos y supervisa tus equipos arrendados.
              </p>
            </div>
          </div>
        </div>

        <div className="cuenta-tabs-bar mb-4 border-bottom d-flex flex-wrap gap-2">
          <button
            type="button"
            className={`btn rounded-1 px-4 py-2 fw-semibold border-0 ${tabActiva === "datos" ? "btn-ambar shadow-sm" : "btn-light text-secondary"}`}
            onClick={() => cambiarTab("datos")}
          >
            <i className="bi bi-person-vcard me-2"></i>
            Mis Datos y Despacho
          </button>
          <button
            type="button"
            className={`btn rounded-1 px-4 py-2 fw-semibold border-0 ${tabActiva === "compras" ? "btn-ambar shadow-sm" : "btn-light text-secondary"}`}
            onClick={() => cambiarTab("compras")}
          >
            <i className="bi bi-bag-check me-2"></i>
            Historial de Compras ({ordenes.length})
          </button>
          <button
            type="button"
            className={`btn rounded-1 px-4 py-2 fw-semibold border-0 ${tabActiva === "arriendos" ? "btn-ambar shadow-sm" : "btn-light text-secondary"}`}
            onClick={() => cambiarTab("arriendos")}
          >
            <i className="bi bi-tools me-2"></i>
            Mis Arriendos ({arriendos.length})
          </button>
        </div>

        {searchParams.get('completar') === '1' && <div className="alert alert-warning" role="status">
          <p className="mb-2">Completa y guarda tus datos de cliente antes de comprar o arrendar: nombre, apellido paterno, RUT, teléfono y dirección con región y comuna.</p>
          {datosClienteCompletos(sesion) && <Link className="btn btn-dark btn-sm" to={searchParams.get('volver')?.startsWith('/') && !searchParams.get('volver').startsWith('//') ? searchParams.get('volver') : '/catalogo'}>Volver y continuar</Link>}
        </div>}

        {tabActiva === 'datos' && <div className="row g-4">
          <div className="col-12 col-lg-8">
            <section className="info-card shadow-sm p-4 p-md-5">
              <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom gap-2">
                <div><h2 className="info-section-title mb-1">Ficha de Despacho del Cliente</h2><p className="text-muted small mb-0">Guarda tus datos para comprar y arrendar maquinaria.</p></div>
                {!editando && <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => setEditando(true)}>Modificar</button>}
              </div>
              {editando ? <form onSubmit={handleGuardarDatos} noValidate>
                <div className="row g-3">
                  {[
                    ['nombre', 'Primer nombre', true], ['segNombre', 'Segundo nombre', false],
                    ['apellidoPaterno', 'Apellido paterno', true], ['apellidoMaterno', 'Apellido materno', false],
                    ['rut', 'RUN / RUT', true], ['telefono', 'Teléfono de contacto', true],
                    ['direccion', 'Dirección de entrega', true],
                  ].map(([campo, etiqueta, obligatorio]) => <div className={campo === 'direccion' ? 'col-12' : 'col-12 col-md-6'} key={campo}>
                    <label htmlFor={`cuenta-${campo}`} className="form-label small fw-semibold">{etiqueta}{obligatorio ? ' *' : ' (opcional)'}</label>
                    <input id={`cuenta-${campo}`} type={campo === 'telefono' ? 'tel' : 'text'} required={obligatorio}
                      className={`form-control form-control-sm rounded-1 ${errores[campo] ? 'is-invalid' : ''}`}
                      value={formDatos[campo]} maxLength={campo === 'rut' ? 12 : campo === 'telefono' ? 20 : campo === 'direccion' ? 80 : 120}
                      onChange={e => setFormDatos(prev => ({ ...prev, [campo]: campo === 'rut' ? formatearRut(e.target.value) : campo === 'telefono' ? formatearTelefono(e.target.value) : e.target.value }))}
                      aria-invalid={Boolean(errores[campo])} aria-describedby={errores[campo] ? `error-${campo}` : undefined} />
                    {errores[campo] && <div id={`error-${campo}`} className="invalid-feedback">{errores[campo]}</div>}
                  </div>)}
                  <div className="col-12"><label htmlFor="cuenta-email" className="form-label small fw-semibold">Correo electrónico</label><input id="cuenta-email" type="email" className="form-control form-control-sm" value={formDatos.email} disabled /></div>
                  <div className="col-12 col-md-6">
                    <label htmlFor="cuenta-region" className="form-label small fw-semibold">Región de despacho *</label>
                    <select id="cuenta-region" required className={`form-select form-select-sm ${errores.region ? 'is-invalid' : ''}`} value={formDatos.region}
                      onChange={e => setFormDatos(prev => ({ ...prev, region: e.target.value, comuna: '' }))}>
                      <option value="">Selecciona una región</option>{REGIONES_CHILE.map(r => <option key={r.region} value={r.region}>{r.region}</option>)}
                    </select>{errores.region && <div className="invalid-feedback">{errores.region}</div>}
                  </div>
                  <div className="col-12 col-md-6">
                    <label htmlFor="cuenta-comuna" className="form-label small fw-semibold">Comuna de despacho *</label>
                    <select id="cuenta-comuna" required disabled={!formDatos.region} className={`form-select form-select-sm ${errores.comuna ? 'is-invalid' : ''}`} value={formDatos.comuna}
                      onChange={e => setFormDatos(prev => ({ ...prev, comuna: e.target.value }))}>
                      <option value="">Selecciona una comuna</option>{obtenerComunas(formDatos.region).map(c => <option key={c} value={c}>{c}</option>)}
                    </select>{errores.comuna && <div className="invalid-feedback">{errores.comuna}</div>}
                  </div>
                  <div className="col-12 pt-3 border-top d-flex justify-content-end gap-2">
                    <button type="button" className="btn btn-outline-secondary btn-sm" disabled={guardando} onClick={() => setEditando(false)}>Cancelar</button>
                    <button type="submit" className="btn btn-ambar btn-sm" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar datos'}</button>
                  </div>
                </div>
              </form> : <dl className="row mb-0">
                {[['Nombre', nombreCompleto(sesion)], ['RUT', sesion.rut], ['Correo', sesion.email], ['Teléfono', sesion.telefono],
                  ['Dirección', sesion.direccion], ['Región', sesion.region], ['Comuna', sesion.comuna]].map(([etiqueta, valor]) => <div className="col-12 col-sm-6 mb-3" key={etiqueta}><dt className="small text-muted">{etiqueta}</dt><dd>{valor || 'Pendiente de completar'}</dd></div>)}
              </dl>}
            </section>
          </div>
        </div>}

        {tabActiva === 'compras' && <section className="info-card shadow-sm p-4 p-md-5">
          <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom gap-2 flex-wrap">
            <div><h2 className="info-section-title mb-1">Historial de Compras Realizadas</h2><p className="text-muted small mb-0">Selecciona una compra para abrir su boleta completa.</p></div>
            <span className="badge bg-dark">Total compras: {ordenes.length}</span>
          </div>
          {estadoOrdenes.error && <div className="alert alert-danger" role="alert">{estadoOrdenes.error}<button type="button" className="btn btn-outline-dark btn-sm ms-2" onClick={cargarOrdenes}>Reintentar</button></div>}
          {estadoOrdenes.cargando && <p role="status">Actualizando pedidos…</p>}
          {!ordenes.length && !estadoOrdenes.cargando && !estadoOrdenes.error && <div className="text-center py-5"><p>Aún no registras compras con tu cuenta.</p><Link to="/catalogo" className="btn btn-ambar">Explorar catálogo</Link></div>}
          <HistorialRegistros registros={ordenes} />
        </section>}

        {tabActiva === "arriendos" && (
          <div className="info-card shadow-sm p-4 p-md-5">
            <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom flex-wrap gap-2">
              <div>
                <h2 className="info-section-title mb-1">Mis Contratos de Arriendo de Maquinaria</h2>
                <span className="text-muted small">Control de equipos en obra, vigencia de contratos y tarifas diarias</span>
              </div>
              <Link to="/arriendos" className="btn btn-ambar btn-sm rounded-1 px-3 fw-bold">
                <i className="bi bi-plus-circle me-1"></i> Arrendar Nuevo Equipo
              </Link>
            </div>

            {estadoArriendos.errorContratos && <div className="alert alert-danger" role="alert">
              {estadoArriendos.errorContratos}
              <button type="button" className="btn btn-outline-dark btn-sm ms-2" onClick={cargarContratosArriendo}>Reintentar</button>
            </div>}
            {estadoArriendos.cargandoContratos && <p role="status">Actualizando arriendos…</p>}
            {arriendos.length === 0 ? (!estadoArriendos.cargandoContratos && !estadoArriendos.errorContratos &&
              <div className="text-center py-5">
                <i className="bi bi-truck text-muted display-4 mb-3 d-block"></i>
                <h3 className="h5 text-dark mb-2">No tienes maquinarias arrendadas actualmente</h3>
                <p className="text-secondary small mb-4">
                  Contamos con martillos demoledores Bosch, betoneras Ingco, placas compactadoras Husqvarna y generadores Krafter listos para tu faena.
                </p>
                <Link to="/arriendos" className="btn btn-ambar px-4 py-2 rounded-1 fw-bold">
                  Ver Equipos Disponibles
                </Link>
              </div>
            ) : (
              <HistorialRegistros registros={arriendos} arriendos />
            )}
          </div>
        )}

      </div>
    </div>
  );
}
