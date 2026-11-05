export const categories = [
  {
    name: "Tacos",
    symbol: "🌮",
    color: "peach",
    description: "Siempre se antojan",
  },
  {
    name: "Comida casera",
    symbol: "🍲",
    color: "sage",
    description: "Como en casa",
  },
  {
    name: "Mariscos",
    symbol: "🍤",
    color: "sky",
    description: "Sabor a costa",
  },
  {
    name: "Café y postres",
    symbol: "☕",
    color: "sand",
    description: "Una pausa deliciosa",
  },
  {
    name: "Antojitos",
    symbol: "🫓",
    color: "lavender",
    description: "Nuestros clásicos",
  },
];
// Fixture data for the first prototype. These are not verified businesses.
export const places = [
  {
    id: "1",
    slug: "taquitos-del-barrio",
    name: "Taquitos del Barrio",
    category: "Tacos",
    neighborhood: "Centro",
    city: "Villahermosa",
    price: 1,
    priceRange: "$60–$120",
    rating: 4.8,
    reviewCount: 24,
    image: "/images/tacos.jpg",
    imageAlt: "Tacos con verduras frescas y limón",
    badge: "Para el antojo",
    description:
      "Una taquería de ejemplo con tortillas recién hechas, salsas de la casa y ese sabor que invita a volver.",
    specialty: "Tacos al pastor y agua de jamaica",
    address: "Ubicación de ejemplo en la colonia Centro",
    hours: "Horario de ejemplo: 17:00–23:00",
    tip: "Prueba una combinación de tacos y comparte las salsas.",
    reviewer: "Mariana",
    review:
      "Un lugar sencillo con mucho sabor. Las tortillas y las salsas hacen toda la diferencia.",
  },
  {
    id: "2",
    slug: "la-cocina-de-dona-lupe",
    name: "La Cocina de Doña Lupe",
    category: "Comida casera",
    neighborhood: "Atasta",
    city: "Villahermosa",
    price: 1,
    priceRange: "$80–$140",
    rating: 4.9,
    reviewCount: 18,
    image: "/images/comida.jpg",
    imageAlt: "Plato de comida con vegetales, fotografía ilustrativa",
    badge: "Sabor de casa",
    description:
      "Una fondita de ejemplo para hacer una pausa y disfrutar comida preparada con calma. El menú cambia cada día.",
    specialty: "Menú del día y guisos caseros",
    address: "Ubicación de ejemplo en la colonia Atasta",
    hours: "Horario de ejemplo: 12:00–17:00",
    tip: "Pregunta por el guiso del día antes de elegir.",
    reviewer: "Daniel",
    review:
      "La comida tiene ese toque de casa y las porciones son generosas. Ideal para la hora de la comida.",
  },
  {
    id: "3",
    slug: "cafe-entre-patios",
    name: "Café Entre Patios",
    category: "Café y postres",
    neighborhood: "Tabasco 2000",
    city: "Villahermosa",
    price: 2,
    priceRange: "$100–$200",
    rating: 4.7,
    reviewCount: 31,
    image: "/images/cafe.jpg",
    imageAlt: "Una taza de café caliente, fotografía ilustrativa",
    badge: "Para una pausa",
    description:
      "Un café de ejemplo con mesas para conversar, café recién preparado y algo dulce para acompañar.",
    specialty: "Café de especialidad y pan del día",
    address: "Ubicación de ejemplo en Tabasco 2000",
    hours: "Horario de ejemplo: 08:00–21:00",
    tip: "Tómate un momento para preguntar por los métodos de café.",
    reviewer: "Sofía",
    review:
      "Un café tranquilo para platicar y disfrutar algo dulce. Me encantó la atención.",
  },
  {
    id: "4",
    slug: "mariscos-la-orillita",
    name: "Mariscos La Orillita",
    category: "Mariscos",
    neighborhood: "Gaviotas",
    city: "Villahermosa",
    price: 2,
    priceRange: "$150–$250",
    rating: 4.6,
    reviewCount: 16,
    image: "/images/mariscos.jpg",
    imageAlt: "Plato servido en una mesa, fotografía ilustrativa",
    badge: "Sabor a costa",
    description:
      "Un pequeño restaurante de ejemplo para compartir una comida con sabores de la costa.",
    specialty: "Tostadas y platillos de temporada",
    address: "Ubicación de ejemplo en la colonia Gaviotas",
    hours: "Horario de ejemplo: 11:00–18:00",
    tip: "Pregunta qué ingredientes están disponibles ese día.",
    reviewer: "Andrés",
    review:
      "La opción perfecta para una comida sin prisa. Me gustó que explicaran los platillos.",
  },
  {
    id: "5",
    slug: "el-rincon-del-antojito",
    name: "El Rincón del Antojito",
    category: "Antojitos",
    neighborhood: "Tamulté",
    city: "Villahermosa",
    price: 1,
    priceRange: "$40–$100",
    rating: 4.8,
    reviewCount: 12,
    image: "/images/tacos.jpg",
    imageAlt: "Antojitos acompañados con vegetales, fotografía ilustrativa",
    badge: "Un clásico local",
    description:
      "Un puesto de ejemplo donde se encuentran amigos, antojos y las recetas de siempre.",
    specialty: "Antojitos y salsas de la casa",
    address: "Ubicación de ejemplo en la colonia Tamulté",
    hours: "Horario de ejemplo: 18:00–22:00",
    tip: "Pide distintos antojitos para compartir.",
    reviewer: "Lucía",
    review:
      "De esos rincones que dan ganas de recomendar. Una buena opción para cenar algo sencillo.",
  },
  {
    id: "6",
    slug: "dulce-tarde",
    name: "Dulce Tarde",
    category: "Café y postres",
    neighborhood: "Centro",
    city: "Villahermosa",
    price: 2,
    priceRange: "$80–$180",
    rating: 4.7,
    reviewCount: 20,
    image: "/images/postres.jpg",
    imageAlt: "Postre con frutas, fotografía ilustrativa",
    badge: "Algo dulce",
    description:
      "Una repostería de ejemplo para cerrar una comida con un postre o llevar algo para compartir.",
    specialty: "Postres con fruta y repostería artesanal",
    address: "Ubicación de ejemplo en la colonia Centro",
    hours: "Horario de ejemplo: 10:00–20:00",
    tip: "Elige un postre de temporada y acompáñalo con café.",
    reviewer: "Valeria",
    review:
      "Los postres se disfrutan aún más acompañados. Una buena parada para la tarde.",
  },
];
export function normalize(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
export function filterPlaces(
  items,
  { query = "", category = "", price = "", neighborhood = "" } = {},
) {
  const search = normalize(query);
  return items.filter(
    (place) =>
      (!category || place.category === category) &&
      (!price || place.price === Number(price)) &&
      (!neighborhood || place.neighborhood === neighborhood) &&
      (!search ||
        normalize(
          `${place.name} ${place.category} ${place.neighborhood} ${place.specialty}`,
        ).includes(search)),
  );
}
