import { useState } from 'react';
import { Link } from 'react-router-dom';
import BannerPromocional from './BannerPromocional';
import GeneradorProductos from './GeneradorProductos';
import { BANNERS_ORIGINALES } from '../data/publicidadesBase';
import { cargarPublicidades, guardarPublicidad, guardarHomeInicial, usePublicidades } from '../data/publicidades';

const nuevaPublicidad = orden => ({ titulo: '', subtitulo: '', enlace: '/catalogo', estilo: 'cartel',
  tamanoTitulo: 60, tamanoSubtitulo: 24, activo: false, orden });

function EditorBanner({ publicidad, orden, guardando, onGuardar }) {
  const [form, setForm] = useState(() => ({ ...nuevaPublicidad(orden), ...publicidad,
    subtitulo: publicidad?.subtitulo ?? '', enlace: publicidad?.enlace ?? '/catalogo' }));
  const campo = (nombre, valor) => setForm(actual => ({ ...actual, [nombre]: valor }));
  return <section className="admin-box generador-panel" aria-labelledby="banner-editor-titulo">
    <div className="generador-head">
      <div>
        <h2 id="banner-editor-titulo" className="admin-section-title mb-1">{publicidad ? 'Editar banner publicitario' : 'Nuevo banner publicitario'}</h2>
        <p className="generador-hint mb-0">Un cartel y sus productos destacados forman una publicidad del Home.</p>
      </div>
      <Link to="/" className="btn btn-sm btn-outline-dark">Ver Home <i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>
    </div>
    <div className="generador-body row g-4">
      <div className="col-12 col-xl-5">
        <form className="generador-form" onSubmit={event => { event.preventDefault(); onGuardar(form, publicidad?.id); }}>
          <fieldset disabled={guardando} className="publicidad-campos">
            <div>
              <label htmlFor="banner-titulo" className="form-label admin-label">Título del cartel</label>
              <input id="banner-titulo" className="form-control" required maxLength={100} value={form.titulo}
                placeholder="Todo para construir en grande" onChange={e => campo('titulo', e.target.value)} />
            </div>
            <div>
              <label htmlFor="banner-subtitulo" className="form-label admin-label">Subtítulo</label>
              <input id="banner-subtitulo" className="form-control" maxLength={160} value={form.subtitulo}
                placeholder="Herramientas y materiales para tu próximo proyecto" onChange={e => campo('subtitulo', e.target.value)} />
            </div>
            <div>
              <label htmlFor="banner-estilo" className="form-label admin-label">Diseño del banner</label>
              <select id="banner-estilo" className="form-select" value={form.estilo} onChange={e => campo('estilo', e.target.value)}>
                <option value="cartel">Cartel con título y subtítulo</option>
                <option value="seguridad">Protección · diseño original</option>
                <option value="maderas">Maderas · diseño original</option>
              </select>
              {form.estilo !== 'cartel' && <p className="generador-hint mt-1 mb-0">El diseño original conserva su texto en la imagen. Elige «Cartel» para mostrar el título y subtítulo que escribas.</p>}
            </div>
            {form.estilo === 'cartel' && <>
              <div>
                <label htmlFor="banner-tamano-titulo" className="form-label admin-label">Tamaño del título <span className="generador-valor">{form.tamanoTitulo}</span></label>
                <input id="banner-tamano-titulo" type="range" className="form-range" min="28" max="72" value={form.tamanoTitulo} onChange={e => campo('tamanoTitulo', Number(e.target.value))} />
              </div>
              <div>
                <label htmlFor="banner-tamano-subtitulo" className="form-label admin-label">Tamaño del subtítulo <span className="generador-valor">{form.tamanoSubtitulo}</span></label>
                <input id="banner-tamano-subtitulo" type="range" className="form-range" min="14" max="32" value={form.tamanoSubtitulo} onChange={e => campo('tamanoSubtitulo', Number(e.target.value))} />
              </div>
            </>}
            <div>
              <label htmlFor="banner-enlace" className="form-label admin-label">Enlace al pulsar el banner</label>
              <input id="banner-enlace" className="form-control" maxLength={500}
                value={form.enlace} placeholder="/catalogo?categoria=Herramientas" onChange={e => campo('enlace', e.target.value)} />
              <p className="generador-hint mt-1 mb-0">Usa una ruta del sitio. Por ejemplo, /catalogo o /catalogo?categoria=Maderas.</p>
            </div>
            <div>
              <label htmlFor="banner-orden" className="form-label admin-label">Orden en el Home</label>
              <input id="banner-orden" className="form-control" type="number" min="0" max="999" required value={form.orden} onChange={e => campo('orden', e.target.value)} />
              <p className="generador-hint mt-1 mb-0">Los números menores aparecen primero.</p>
            </div>
            <label className="publicidad-activar" htmlFor="banner-activo">
              <input id="banner-activo" type="checkbox" className="form-check-input" checked={form.activo} onChange={e => campo('activo', e.target.checked)} />
              <span><strong>Mostrar en el Home</strong><small>Activa o desactiva el banner y sus cuatro tarjetas al guardar.</small></span>
            </label>
            <button type="submit" className="btn btn-ambar admin-btn-strong" disabled={!form.titulo.trim()}>
              {guardando ? 'Guardando…' : publicidad ? 'Guardar cambios' : 'Crear publicidad'}
            </button>
          </fieldset>
        </form>
      </div>
      <div className="col-12 col-xl-7">
        <div className="generador-preview-sticky">
          <div className="generador-preview-card">
            <div className="generador-preview-head"><h3 className="generador-preview-title">Vista previa del banner</h3></div>
            <div className="generador-preview-stage generador-preview-stage--banner">
              <BannerPromocional vistaPrevia imagen={BANNERS_ORIGINALES[form.estilo]}
                titulo={form.estilo === 'cartel' ? form.titulo || 'Tu próximo proyecto empieza aquí' : undefined}
                subtitulo={form.subtitulo} alt={form.titulo || 'Banner publicitario'}
                tamanoTitulo={form.tamanoTitulo} tamanoSubtitulo={form.tamanoSubtitulo} />
            </div>
          </div>
          <p className="generador-hint mt-2">La vista previa usa el mismo diseño del Home y se adapta al ancho de la pantalla.</p>
          {!publicidad && <p className="publicidad-ayuda">Crea el banner para añadir sus tarjetas de producto. Puedes mantenerlo desactivado mientras lo preparas.</p>}
        </div>
      </div>
    </div>
  </section>;
}

export default function GeneradorPublicidades({ productos = [] }) {
  const { publicidades, cargando, cargado, error } = usePublicidades();
  const [seleccion, setSeleccion] = useState('maderas');
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const publicidad = publicidades.find(p => p.id === seleccion);
  const siguienteOrden = Math.min(999, Math.max(-1, ...publicidades.map(p => p.orden)) + 1);
  const elegir = id => { setSeleccion(id); setMensaje(null); };
  const guardar = async (form, id) => {
    setGuardando(true);
    setMensaje(null);
    try {
      const guardada = await guardarPublicidad(form, id);
      setSeleccion(guardada.id);
      setMensaje({ tipo: 'ok', texto: guardada.activo ? 'Publicidad guardada y activa en el Home.' : 'Publicidad guardada. Está desactivada y no aparece en el Home.' });
    } catch (fallo) { setMensaje({ tipo: 'error', texto: fallo.message }); }
    finally { setGuardando(false); }
  };
  const guardarInicial = async () => {
    setGuardando(true);
    setMensaje(null);
    try {
      const resultado = await guardarHomeInicial();
      setMensaje({ tipo: 'ok', texto: `Home inicial guardado en ${resultado.archivo}. Incluye ${resultado.publicidades} publicidades y las referencias a sus tarjetas. Conserva la carpeta media para incluirlo en el proyecto.` });
    } catch (fallo) { setMensaje({ tipo: 'error', texto: fallo.message }); }
    finally { setGuardando(false); }
  };

  return <div className="publicidades-admin">
    <section className="admin-box publicidad-listado" aria-labelledby="publicidades-titulo">
      <div className="generador-head">
        <div><h2 id="publicidades-titulo" className="admin-section-title mb-1">Publicidades del Home</h2>
          <p className="generador-hint mb-0">Administra los carteles y las ofertas que acompañan a cada uno.</p></div>
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline-dark" disabled={guardando || cargando || !cargado} onClick={guardarInicial}>Guardar como Home inicial</button>
          <button type="button" className="btn btn-ambar" disabled={guardando || !cargado} onClick={() => elegir(null)}><i className="bi bi-plus-lg me-2" aria-hidden="true" />Nueva publicidad</button>
        </div>
      </div>
      {error && <div className="alert alert-danger m-3" role="alert">{error}<button className="btn btn-sm btn-outline-dark ms-2" type="button" onClick={cargarPublicidades} disabled={cargando}>Reintentar</button></div>}
      {cargando && !cargado && <p className="p-3 mb-0" role="status">Cargando publicidades…</p>}
      <div className="publicidad-lista">
        {publicidades.map(p => <button key={p.id} type="button" className={`publicidad-opcion${seleccion === p.id ? ' activa' : ''}`}
          aria-pressed={seleccion === p.id} disabled={guardando} onClick={() => elegir(p.id)}>
          <span className={`publicidad-estado${p.activo ? ' publicada' : ''}`}>{p.activo ? 'Activa' : 'Desactivada'}</span>
          <strong>{p.titulo}</strong><small>Orden {p.orden} · {p.ofertas.length} de 4 tarjetas personalizadas</small>
        </button>)}
      </div>
      {cargado && !publicidades.length && <p className="px-3 pb-3 mb-0">Crea tu primera publicidad para mostrarla en el Home.</p>}
      {cargado && <p className="generador-hint px-3 pb-3 mb-0">«Guardar como Home inicial» conserva todas las publicidades y tarjetas ya guardadas para una instalación nueva. Primero guarda los cambios de cada banner y tarjeta.</p>}
    </section>
    {mensaje && <div className={`generador-alert generador-alert--${mensaje.tipo}`} role={mensaje.tipo === 'error' ? 'alert' : 'status'}>{mensaje.texto}</div>}
    {cargado && <EditorBanner key={`banner-${publicidad?.id || 'nueva'}`} publicidad={publicidad} orden={siguienteOrden} guardando={guardando} onGuardar={guardar} />}
    {publicidad && <GeneradorProductos key={`tarjetas-${publicidad.id}`} publicidadId={publicidad.id} productos={productos} />}
  </div>;
}
