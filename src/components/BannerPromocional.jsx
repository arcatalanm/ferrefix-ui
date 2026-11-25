import fondoCartel from '../assets/banners/banner-publicitario.webp';

function BannerPromocional({
  imagen, 
  alt = 'Banner promocional', 
  enlace = '', 
  target = '_self',
  titulo,
  subtitulo = '',
  tamanoTitulo = 60,
  tamanoSubtitulo = 24,
  vistaPrevia = false,
}) {
  const contenido = (
    <div className={`banner-tira-wrapper position-relative mx-auto${titulo ? ' banner-cartel' : ''}`}
      style={titulo ? { '--banner-titulo': `${tamanoTitulo / 13}cqw`, '--banner-subtitulo': `${tamanoSubtitulo / 13}cqw`,
        backgroundImage: `url(${fondoCartel})` } : undefined}>
      {titulo ? <div className="banner-cartel-texto">
        <h2 className="banner-cartel-titulo">{titulo}</h2>
        {subtitulo && <p className="banner-cartel-subtitulo">{subtitulo}</p>}
      </div> : <img
        src={imagen}
        alt={alt}
        className="banner-tira-img d-block w-100"
        loading="lazy"
      />}
    </div>
  );

  return (
    <section className="banner-tira-seccion py-3 py-md-4">
      <div className="container">
        {enlace && !vistaPrevia ? (
          <a
            href={enlace}
            target={target}
            rel={target === '_blank' ? 'noopener noreferrer' : undefined}
            className="d-block banner-tira-link"
          >
            {contenido}
          </a>
        ) : (
          contenido
        )}
      </div>
    </section>
  );
}

export default BannerPromocional;
