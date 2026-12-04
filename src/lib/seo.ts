import { type Catalogo, soles } from "./catalogo";
import { SITIO } from "./sitio";

const DIA_SCHEMA = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Datos estructurados (schema.org) con sedes, coordenadas, horarios y precios. */
export function datosEstructurados(c: Catalogo) {
  const org = `${SITIO.url}/#academia`;
  const sameAs = [SITIO.instagramUrl, SITIO.tiktokUrl, SITIO.facebookUrl].filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SportsOrganization",
        "@id": org,
        name: SITIO.nombre,
        alternateName: "Futbol Elite AQP",
        url: SITIO.url,
        logo: `${SITIO.url}/brand/escudo.svg`,
        description: SITIO.descripcion,
        sport: "Fútbol",
        telephone: `+${SITIO.whatsapp}`,
        sameAs,
        areaServed: { "@type": "City", name: "Arequipa" },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Categorías y mensualidad",
          itemListElement: c.planes.map((p) => ({
            "@type": "Offer",
            name: p.nombre,
            description: `${p.descripcion} ${p.clases} clases al mes. ${soles(p.precio)}.`,
            price: p.precio,
            priceCurrency: "PEN",
          })),
        },
      },
      ...c.sedes.map((s) => ({
        "@type": "SportsActivityLocation",
        "@id": `${SITIO.url}/#sede-${s.id}`,
        name: `${SITIO.nombre} · ${s.nombre} (${s.cancha})`,
        parentOrganization: { "@id": org },
        telephone: `+${SITIO.whatsapp}`,
        url: `${SITIO.url}/#horarios`,
        address: {
          "@type": "PostalAddress",
          streetAddress: `${s.cancha}, ${s.direccion}`,
          addressLocality: s.distrito,
          addressRegion: "Arequipa",
          addressCountry: "PE",
        },
        ...(s.lat != null && s.lng != null ? { geo: { "@type": "GeoCoordinates", latitude: s.lat, longitude: s.lng } } : {}),
        ...(s.maps_url ? { hasMap: s.maps_url } : {}),
        openingHoursSpecification: s.horarios.map((h) => ({
          "@type": "OpeningHoursSpecification",
          dayOfWeek: h.dias.map((d) => `https://schema.org/${DIA_SCHEMA[d]}`),
          opens: h.inicio,
          closes: h.fin,
        })),
      })),
    ],
  };
}
