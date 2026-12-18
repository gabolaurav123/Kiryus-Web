import Link from "next/link";
import { VisitPreference } from "@/components/VisitTracker";
import { pageMetadata } from "@/lib/metadata";
import { directWhatsapp } from "@/lib/config";
import { isCrmConfigured } from "@/lib/crm/server";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "Privacidad",
  "Cómo funciona el formulario de consulta, qué datos se utilizan y cuándo se abren los canales externos de Comunidad Kiryus.",
  "/privacidad",
);
export default function PrivacyPage() {
  const crmEnabled = isCrmConfigured();
  return (
    <>
      <section className="page-hero container">
        <p className="eyebrow">Información / Privacidad</p>
        <h1>
          Tu consulta,
          <br />
          <em>con claridad.</em>
        </h1>
        <p className="page-hero-intro">
          Información sobre el funcionamiento de esta web y sus canales de
          contacto.
        </p>
      </section>
      <article className="prose legal-page container">
        <p>Última actualización el 18 de diciembre de 2026.</p>
        <h2>Qué ocurre con el formulario</h2>
        <p>
          {crmEnabled ? "El formulario prepara una consulta para que puedas revisarla. Al aceptar el tratamiento para contacto y elegir Enviar consulta a Kiryus, se guardan tus datos y tu mensaje en el sistema privado de seguimiento de la comunidad. El equipo administrativo podrá revisarlos, anotar el seguimiento y responderte. Esto no crea una reserva ni confirma disponibilidad." : "El formulario prepara un mensaje en tu navegador. Mientras el sistema de recepción no esté activado, no lo envía a un servidor de Kiryus ni crea una reserva. Los datos permanecen en la página mientras preparas la consulta y no se guardan en una base de datos ni en el almacenamiento persistente de tu navegador."}
        </p>
        <p>
          Al elegir abrir WhatsApp, los datos incluidos en el mensaje se
          incorporan al enlace de ese servicio. Allí puedes revisarlos,
          editarlos y decidir si los envías. Abrir el enlace no significa que la
          comunidad haya recibido tu consulta.
        </p>
        <h2>Qué datos puedes incluir</h2>
        <p>
          El motivo de contacto, la aldea, tu nombre, apellido, correo y mensaje
          permiten contextualizar la consulta. El teléfono y las fechas
          orientativas son opcionales. No se solicita fecha de nacimiento ni
          documentación de identidad.
        </p>
        <p>
          Evita incluir información sensible que no sea necesaria para la
          consulta. Puedes modificar el mensaje antes de enviarlo.
        </p>
        <h2>Conversaciones y compras</h2>
        <p>Cuando nos escribes por WhatsApp, Messenger o Instagram o completas un formulario de Meta, los datos de contacto que compartes pueden completar tu ficha en el CRM. Administración y ventas usan el nombre, el correo, el teléfono, el país y otros datos de tu consulta para atenderte y hacer seguimiento. Puedes solicitar la corrección o eliminación de tu ficha.</p>
        <p>Cuando la comunidad vincula su WhatsApp al panel, el equipo de administración puede leer y responder los mensajes de texto individuales. La bandeja muestra hasta 100 mensajes recientes por conversación y depura los mensajes de más de 90 días al reiniciar el servicio.</p>
        <p>Para gestionar una compra, el equipo comercial puede registrar tu nombre, correo o teléfono, producto, cantidad, importe y fecha. Los pagos en plataformas externas se procesan allí. No envíes contraseñas ni datos de tu tarjeta por el formulario o el chat.</p>
        <h2>Canales externos</h2>
        <p>
          WhatsApp, Instagram, TikTok y los mapas tienen sus propias condiciones
          y políticas de privacidad. Se abren cuando eliges seguir un enlace; no
          se cargan sus reproductores, mapas o contenidos incrustados dentro de
          esta web.
        </p>
        <h2>Cookies y medición</h2>
        <p>
          Puedes elegir si compartes estadísticas de visitas. Las fuentes y fotografías se
          sirven desde el propio sitio. El proveedor de alojamiento puede
          procesar información técnica necesaria para prestar y proteger el
          servicio.
        </p>
        <p>El acceso administrativo utiliza una cookie de sesión necesaria, protegida y con caducidad. No se utiliza para publicidad ni seguimiento de visitantes.</p>
        <VisitPreference />
        {crmEnabled && <><h2>Conservación y acceso</h2><p>El equipo de administración y ventas puede consultar los mensajes del formulario para responder y hacer seguimiento. Las notas internas son privadas. Puedes solicitar la corrección o eliminación de tus datos por el canal oficial. La consulta incluye la fecha de consentimiento y no te suscribe a publicidad.</p></>}
        <h2>Consultas sobre información enviada</h2>
        <p>
          Si ya compartiste datos con la comunidad, puedes
          solicitar información sobre su uso o pedir su corrección mediante el
          mismo canal.{" "}
          <a href={directWhatsapp} target="_blank" rel="noopener noreferrer">
            Contactar a Comunidad Kiryus
          </a>
          .
        </p>
        <p>
          Para conocer el funcionamiento antes de comenzar, visita{" "}
          <Link href="/involucrate">la página de participación</Link>.
        </p>
      </article>
    </>
  );
}
