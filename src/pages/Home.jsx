import { useState, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Link } from 'react-router-dom';
import CarruselHome from '../components/CarruselHome';
import OfertaDestacada from '../components/OfertaDestacada';
import BannerPromocional from '../components/BannerPromocional';
import { obtenerProductos, EVENTO_PRODUCTOS_ACTUALIZADOS } from '../data/productos';
import { usePublicidades, cargarPublicidades } from '../data/publicidades';
import { BANNERS_ORIGINALES, crearTarjetasPublicidad } from '../data/publicidadesBase';
import construccion from '../assets/categories/construccion.webp';
import maderas from '../assets/categories/maderas.webp';
import herramientas from '../assets/categories/herramientas.webp';
import fijaciones from '../assets/categories/fijaciones.webp';
import gasfiteria from '../assets/categories/gasfiteria.webp';
import electricidad from '../assets/categories/electricidad.webp';
import pinturas from '../assets/categories/pinturas.webp';
import ceramicas from '../assets/categories/ceramicas.webp';
import seguridad from '../assets/categories/seguridad.webp';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const categorias = [['Construcción', construccion], ['Maderas', maderas], ['Herramientas', herramientas], ['Fijaciones', fijaciones], ['Gasfitería', gasfiteria], ['Electricidad', electricidad], ['Pinturas', pinturas], ['Cerámicas', ceramicas], ['Seguridad', seguridad]];

export default function Home() {
  const [productos, setProductos] = useState(obtenerProductos);
  const { publicidades, cargando, error } = usePublicidades();
  const activas = publicidades.filter(p => p.activo);

  useEffect(() => {
    const actualizar = () => {
      setProductos(obtenerProductos());
    };
    window.addEventListener(EVENTO_PRODUCTOS_ACTUALIZADOS, actualizar);
    return () => {
      window.removeEventListener(EVENTO_PRODUCTOS_ACTUALIZADOS, actualizar);
    };
  }, []);

  const contenedor = useRef(null);

  useGSAP(() => {
    if (typeof window.matchMedia !== 'function') return undefined; // entornos sin matchMedia (tests)
    const mm = gsap.matchMedia();
    const refrescar = () => ScrollTrigger.refresh();
    const imagenes = contenedor.current.querySelectorAll('img');
    imagenes.forEach(img => {
      if (!img.complete) img.addEventListener('load', refrescar, { once: true });
    });

    const SIN_REDUCIR = '(prefers-reduced-motion: no-preference)';

    // Todas las animaciones usan fromTo + clearProps: nunca quedan a medias ni dejan estilos puestos
    mm.add(SIN_REDUCIR, () => {
      const unaVez = (trigger, start = 'top 88%') => ({ trigger, start, once: true });

      // Hero y categorías
      gsap.fromTo('.carrousel-banner-card', { opacity: 0, y: 24 },
        { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', clearProps: 'opacity,transform' });
      gsap.fromTo('#categorias-titulo, #categorias-titulo ~ p', { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, ease: 'power2.out', clearProps: 'opacity,transform',
          scrollTrigger: unaVez('#categorias-titulo', 'top 92%') });
      gsap.fromTo('.titulo-linea', { scaleX: 0 },
        { scaleX: 1, duration: 0.8, ease: 'power3.out', scrollTrigger: unaVez('#categorias-titulo', 'top 92%') });
      gsap.fromTo('.categoria-item-enlace', { opacity: 0, y: 24, scale: 0.9 }, {
        opacity: 1, y: 0, scale: 1, duration: 0.45, stagger: 0.05, ease: 'power2.out', clearProps: 'opacity,transform',
        scrollTrigger: unaVez('.category-grid', 'top 90%'),
      });

      // Bloques banner + ofertas
      gsap.utils.toArray('.home-bloque').forEach(bloque => {
        const banner = bloque.querySelector('.banner-tira-wrapper');
        const img = bloque.querySelector('.banner-tira-img');
        const tarjetas = bloque.querySelectorAll('.oferta-col');
        const tl = gsap.timeline({ scrollTrigger: unaVez(bloque, 'top 80%') });
        if (banner) tl.fromTo(banner, { clipPath: 'inset(0 100% 0 0)' },
          { clipPath: 'inset(0 0% 0 0)', duration: 0.9, ease: 'power3.inOut', clearProps: 'clipPath' }, 0);
        if (img) tl.fromTo(img, { scale: 1.15 }, { scale: 1, duration: 1.1, ease: 'power2.out', clearProps: 'transform' }, 0);
        if (tarjetas.length) tl.fromTo(tarjetas, { opacity: 0, x: 60 },
          { opacity: 1, x: 0, duration: 0.55, stagger: 0.12, ease: 'power2.out', clearProps: 'opacity,transform' }, 0.45);
      });
    });

    return () => {
      imagenes.forEach(img => img.removeEventListener('load', refrescar));
      mm.revert();
    };
  }, { scope: contenedor, dependencies: [productos.length > 0, activas.map(p => p.id).join(',')], revertOnUpdate: true });

  // Las tarjetas cargan después del catálogo: recalcular posiciones de ScrollTrigger
  useEffect(() => {
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => window.clearTimeout(id);
  }, [productos.length, publicidades]);

  return (
    <div className="home-content" ref={contenedor}>
      <CarruselHome />
      <section id="catalogo" className="container py-2 mb-3" aria-labelledby="categorias-titulo">
        <div className="marca-centro mb-4">
          <h2 className="cat-title mb-1" id="categorias-titulo">Categorías destacadas</h2>
          <span className="titulo-linea" aria-hidden="true"></span>
          <p className="marca-parrafo mb-0">Todo lo que necesitas para tus proyectos, obras y reparaciones.</p>
        </div>
        <div className="categorias-banner-capsula rounded-4 bg-platino p-3 p-md-4">
          <div className="category-grid">
            {categorias.map(([nombre, imagen]) => (
              <Link className="categoria-item-enlace text-center" key={nombre} to={'/catalogo?categoria=' + encodeURIComponent(nombre)}>
                <div className="categoria-circulo-wrapper rounded-circle overflow-hidden mx-auto shadow-sm">
                  <img src={imagen} alt="" width="120" height="120" loading="lazy" className="w-100 h-100 object-fit-cover" />
                </div>
                <span className="categoria-badge-pill d-block rounded-pill mt-2 p-2 shadow-sm">{nombre}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      {error && <div className="container mb-4" role="status">
        <p>No se pudieron actualizar las publicidades. <button type="button" className="btn btn-sm btn-outline-dark" onClick={cargarPublicidades} disabled={cargando}>Reintentar</button></p>
      </div>}
      {activas.map(publicidad => <div className="home-bloque" key={publicidad.id} data-publicidad={publicidad.id}>
        <BannerPromocional
          imagen={BANNERS_ORIGINALES[publicidad.estilo]}
          titulo={publicidad.estilo === 'cartel' ? publicidad.titulo : undefined}
          subtitulo={publicidad.subtitulo} alt={publicidad.titulo} enlace={publicidad.enlace}
          tamanoTitulo={publicidad.tamanoTitulo} tamanoSubtitulo={publicidad.tamanoSubtitulo} />
        <OfertaDestacada ofertas={crearTarjetasPublicidad(publicidad, productos)} />
      </div>)}
    </div>
  );
}
