import bannerSeguridad from '../assets/banners/banner-seguridad.webp';
import bannerMaderas from '../assets/banners/banner-maderas-estructurales-para-tu-construccion.webp';
import ofertaMelamina from '../assets/sales/oferta-1-cubierta-melamina-cafe-1.webp';
import ofertaOsb from '../assets/sales/oferta-2-osb-multiplac.webp';
import ofertaRanurado from '../assets/sales/oferta-3-terciado-ranurado.webp';
import ofertaEstructural from '../assets/sales/oferta-4-terciado-estructural.webp';
import ofertaGuantes from '../assets/sales/guantes-de-nitrilo-card.webp';
import ofertaLentes from '../assets/sales/lentes-de-protecci-n-card.webp';
import ofertaChaleco from '../assets/sales/chaleco-reflectante-card.webp';
import ofertaCasco from '../assets/sales/casco-de-construcci-n-est-ndar-card.webp';

export const BANNERS_ORIGINALES = { seguridad: bannerSeguridad, maderas: bannerMaderas };
export const TARJETAS_ORIGINALES = {
  seguridad: [['5422223228', ofertaGuantes], ['5422223229', ofertaLentes], ['5422223230', ofertaChaleco], ['5422223231', ofertaCasco]],
  maderas: [['5422223224', ofertaMelamina], ['5422223225', ofertaOsb], ['5422223226', ofertaRanurado], ['5422223227', ofertaEstructural]],
};

export function crearTarjetasPublicidad(publicidad, productos) {
  const base = TARJETAS_ORIGINALES[publicidad.id] || [];
  return Array.from({ length: 4 }, (_, indice) => {
    const [id, imagen] = base[indice] || [];
    const producto = productos.find(p => String(p.idProducto) === id);
    const generada = publicidad.ofertas.find(o => o.indice === indice);
    if (!generada && !producto) return null;
    const enlaceBase = producto ? `/producto/${producto.idProducto}` : '/catalogo';
    return {
      img: generada?.imagen || imagen,
      imgRespaldo: producto ? imagen : undefined,
      linkRespaldo: enlaceBase,
      altRespaldo: producto?.nombre || 'Oferta destacada',
      link: generada?.enlace && generada.enlace !== '/catalogo' ? generada.enlace : enlaceBase,
      alt: generada?.alt || producto?.nombre || 'Oferta destacada',
    };
  }).filter(Boolean);
}
