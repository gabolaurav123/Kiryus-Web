import { villages } from "../../content/villages";
import { spainLegacy } from "../../content/legacy";
import { CrmError } from "../crm/errors";
import type { CmsDefinition } from "./types";

type TextField = [key: string, label: string, initial: string, short?: boolean];

function makePage(id: string, label: string, path: string, entries: TextField[]): CmsDefinition {
  return {
    id, label, path,
    fields: entries.map(([key, fieldLabel, , short]) => ({ key, label: fieldLabel, maxLength: short ? 100 : 1500, multiline: !short })),
    defaults: Object.fromEntries(entries.map(([key, , initial]) => [key, initial])),
  };
}

export const cmsDefinitions = [
  makePage("inicio", "Inicio", "/", [
    ["tag", "Texto sobre el título", "Comunidad Kiryus / Ecoaldeas", true],
    ["titleStart", "Título · primera línea", "Otra forma", true],
    ["titleMiddle", "Título · segunda línea", "de habitar", true],
    ["titleEnd", "Título · tercera línea", "la Tierra.", true],
    ["intro", "Presentación de la portada", "Volver a lo esencial. Cuidar el territorio. Construir una vida que se comparte."],
    ["villageButton", "Botón de aldeas", "Descubre las aldeas", true],
    ["participateButton", "Botón de participación", "Encuentra tu lugar", true],
    ["territories", "Sección de aldeas · introducción", "Cada aldea tiene su ritmo y su manera de cuidar la tierra. Elige un territorio y conoce lo que está creciendo allí."],
    ["discovery", "Sección de comunidad · introducción", "Una comunidad se conoce por lo que vive, lo que cuida y lo que comparte. Empieza por lo que te interesa."],
  ]),
  makePage("nosotros", "Nosotros", "/nosotros", [
    ["label", "Texto sobre el título", "Nosotros / Comunidad Kiryus", true],
    ["title", "Título · primera línea", "Una intención", true],
    ["accent", "Título · segunda línea", "que echa raíces.", true],
    ["intro", "Introducción de portada", "Personas que se encuentran para cuidar la tierra, construir autonomía y aprender a vivir juntas. La comunidad empieza en lo que compartimos."],
    ["body", "Origen de la comunidad", "Kiryus se presenta como una iniciativa comunitaria sin fines de lucro iniciada en 2020. Nace del deseo de conectar personas alrededor del cuidado de la tierra, la autonomía y la colaboración."],
    ["history", "La comunidad hoy", "Hoy, ese camino toma forma en dos aldeas: Argentina y Colombia. Cada una tiene su paisaje, su historia y su etapa. Las conecta una forma compartida de aprender y trabajar."],
  ]),
  makePage("red", "Red Kiryus", "/red", [
    ["label", "Texto sobre el título", "La red Kiryus / Argentina + Colombia", true],
    ["title", "Título · primera línea", "Distintas latitudes.", true],
    ["accent", "Título · segunda línea", "El mismo horizonte.", true],
    ["intro", "Introducción de portada", "Cada territorio tiene su ritmo. Nos conecta el cuidado de la tierra y una forma compartida de aprender, colaborar y habitar."],
    ["body", "Presentación de las aldeas", "Argentina y Colombia dan vida a la comunidad hoy. Explora sus proyectos y conoce la etapa de cada aldea antes de participar."],
  ]),
  makePage("regeneracion", "Regeneración", "/regeneracion", [
    ["label", "Texto sobre el título", "Regeneración / El cuidado se vuelve práctica", true],
    ["title", "Título · primera línea", "Pequeñas acciones.", true],
    ["accent", "Título · segunda línea", "Territorios que cambian.", true],
    ["intro", "Introducción de portada", "Recuperar el suelo, construir con responsabilidad y compartir lo que aprendemos. El cuidado empieza en lo que hacemos cada día."],
    ["body", "Presentación de las prácticas", "Las prácticas parten del territorio y del trabajo colectivo. Estos son algunos de los caminos que desarrolla la comunidad."],
  ]),
  makePage("vida-en-comunidad", "Vida en comunidad", "/vida-en-comunidad", [
    ["label", "Texto sobre el título", "La vida en Kiryus / Personas + Tierra", true],
    ["title", "Título · primera línea", "Lo cotidiano", true],
    ["accent", "Título · segunda línea", "también transforma.", true],
    ["intro", "Introducción de portada", "Compartir una tarea. Aprender una habilidad. Encontrarse alrededor de una mesa. La comunidad se construye en esos momentos."],
    ["body", "Presentación de la galería", "Fotografías reales compartidas por Kiryus. Amplía cada imagen para mirar con más calma."],
    ["callout", "Invitación a participar", "Cuéntanos qué te gustaría conocer o aportar. La comunidad podrá orientarte según el territorio y su momento actual."],
  ]),
  makePage("contacto", "Contacto", "/contacto", [
    ["label", "Texto sobre el título", "Contacto / Estamos cerca", true],
    ["title", "Título · primera línea", "Conversemos", true],
    ["accent", "Título · segunda línea", "lo que viene.", true],
    ["intro", "Presentación", "Para conocer una aldea, consultar una experiencia o compartir una idea. El siguiente paso puede ser una conversación."],
    ["help", "Preparación de la consulta", "Prepara una consulta con la sede y el motivo de tu interés. Podrás revisar el mensaje antes de enviarlo por WhatsApp."],
  ]),
  makePage("aldeas", "Directorio de aldeas", "/aldeas", [
    ["label", "Texto sobre el título", "Los territorios / Argentina y Colombia", true],
    ["title", "Título · primera línea", "Lugares para", true],
    ["accent", "Título · segunda línea", "crecer juntos.", true],
    ["intro", "Presentación", "Dos aldeas que se construyen desde las particularidades de cada paisaje, con una intención compartida de cuidar y colaborar."],
    ["note", "Antes de acercarte", "Cada aldea tiene sus propios procesos y condiciones. Las visitas y estadías requieren coordinación previa; una consulta no confirma disponibilidad ni una reserva."],
  ]),
  makePage("espana", "Legado de España", "/legado/espana", [
    ["label", "Texto sobre el título", "La memoria de Kiryus", true],
    ["title", "Título · primera línea", "España,", true],
    ["accent", "Título · segunda línea", "parte de nuestras raíces.", true],
    ["intro", "Presentación", spainLegacy.introduction],
    ["history", "Contexto histórico", spainLegacy.historicalContext],
  ]),
  makePage("involucrate", "Participación", "/involucrate", [
    ["label", "Texto sobre el título", "Involúcrate / Empezar una conversación", true],
    ["title", "Título · primera línea", "Tu intención", true],
    ["accent", "Título · segunda línea", "puede echar raíces.", true],
    ["intro", "Presentación", "No hace falta tener todas las respuestas. Cuéntanos qué te interesa y a qué territorio te gustaría acercarte."],
    ["aside", "Título junto al formulario", "Hay un punto de encuentro.", true],
  ]),
  makePage("blog", "Cuaderno y recursos", "/blog", [
    ["label", "Texto sobre el título", "Conocimiento que se comparte", true],
    ["title", "Título principal", "Cuaderno y recursos", true],
    ["intro", "Introducción", "Lecturas y caminos para acercarte a la vida en comunidad, el cuidado de la tierra y los saberes cotidianos."],
    ["resources", "Sección de recursos · título", "Empieza por lo que te interesa.", true],
    ["resourcesIntro", "Sección de recursos · descripción", "Recursos y páginas que ya puedes explorar."],
  ]),
  makePage("evento", "Archivo del festival", "/evento", [
    ["intro", "Presentación · primera línea", "Naturaleza, música, arte y comunidad.", true],
    ["subtitle", "Presentación · segunda línea", "Un mismo propósito.", true],
    ["notice", "Información de la edición", "Las fechas de esta edición ya pasaron. Aquí podés consultar el programa anunciado y sus protagonistas. Para conocer próximos encuentros, conversá con la comunidad."],
    ["program", "Introducción del programa", "Este es el programa que se anunció para el 14 y 15 de noviembre de 2026. Elegí un día para explorar las actividades."],
    ["people", "Presentación de protagonistas", "Conocé a las personas presentadas en esta edición y seguí explorando su trabajo."],
  ]),
  ...villages.map((village) => makePage(village.slug, "Aldea de " + village.country, "/aldeas/" + village.slug, [
    ["intro", "Presentación del territorio", village.description],
    ["history", "Historia de la aldea", village.introduction],
    ["activitiesIntro", "Introducción de las prácticas", "Las líneas de trabajo conectan el cuidado del entorno con el aprendizaje compartido."],
  ])),
];

export function getDefinition(id: string): CmsDefinition {
  const page = cmsDefinitions.find((entry) => entry.id === id);
  if (!page) throw new CrmError(404, "Esta página no está disponible en el editor.");
  return page;
}
