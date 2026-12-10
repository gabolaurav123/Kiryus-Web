import Link from "next/link";
import { ArrowDown, ArrowUpRight, CalendarDays, Check, ChevronDown, MapPin, Music2 } from "lucide-react";
import { Photo } from "@/components/ui/Photo";
import { SocialIcon } from "@/components/ui/SocialIcon";
import { FestivalProgram } from "./FestivalProgram";
import { festival, festivalExtras, festivalPurchaseConditions, festivalTickets, festivalWorkshops } from "@/content/festival";
import { festivalDuo, festivalPresenters } from "@/content/festival-presenters";
import { enhancedDawn } from "@/content/enhanced-images";
import { festivalNextInquiryUrl } from "@/lib/festival-status";
import styles from "@/app/evento/Evento.module.css";

const duoImage = { src: "/images/evento/alma-qhana.webp", alt: "Marité y Carlos Sat Nam en un concierto de Alma Qhana", width: 2450, height: 1634, position: "50% 80%" };
const price = (value: number) => `$${new Intl.NumberFormat("es-AR").format(value)}`;

function NextEncounterLink() {
  return <a className={styles.button} href={festivalNextInquiryUrl} target="_blank" rel="noopener noreferrer" aria-label="Consultar próximos encuentros por WhatsApp (se abre en otra pestaña)">
    Consultar próximos encuentros<ArrowUpRight size={20} aria-hidden="true" />
  </a>;
}

/** Preserve the announced edition without presenting historical tickets as a live offer. */
export function FestivalArchive() {
  return <div className={styles.page} data-festival-archive>
    <section className={styles.hero} aria-labelledby="festival-title">
      <div className={styles.wrap}>
        <div className={styles.heroTop}><Link href="/">Comunidad Kiryus / Argentina</Link><span>ARCHIVO · CUARTA EDICIÓN</span></div>
        <div className={styles.heroGrid}>
          <div className={styles.heroCopy}>
            <p className={styles.archiveBadge}>Edición 2026 · Fechas finalizadas</p>
            <h1 id="festival-title">Festival<br /><em>TuConexión</em><span>2026</span></h1>
            <p className={styles.heroLead}>Naturaleza, música, arte y comunidad.<br />Un mismo propósito.</p>
            <p className={styles.location}><MapPin size={18} aria-hidden="true" />{festival.location}</p>
            <p className={styles.archiveNotice}>Las fechas de esta edición ya pasaron. Aquí podés consultar el programa anunciado y sus protagonistas. Para conocer próximos encuentros, conversá con la comunidad.</p>
            <div className={styles.heroActions}><NextEncounterLink /><a href="#programa" className={styles.textLink}>Explorar la edición 2026<ArrowDown size={17} aria-hidden="true" /></a></div>
          </div>
          <div className={styles.heroVisual}>
            <Photo image={enhancedDawn} priority quality={85} sizes="(max-width: 760px) 100vw, 45vw" />
            <div className={styles.photoShade} />
            <span className={styles.photoLabel}>{festival.theme.toLocaleUpperCase("es-AR")}</span>
            <p className={styles.photoCaption}>Todos unidos<br /><em>por un mismo propósito.</em></p>
            <span className={styles.edition}>04<small>EDICIÓN</small></span>
          </div>
        </div>
        <div className={styles.heroFacts}>
          <span><CalendarDays size={19} aria-hidden="true" />{festival.dateLabel}</span>
          <span><MapPin size={19} aria-hidden="true" />Burruyacú · Tucumán</span>
          <span>Programa anunciado · Archivo de la edición</span>
        </div>
      </div>
    </section>

    <nav className={styles.sectionNav} aria-label="Secciones de la edición 2026"><div className={styles.wrap}>
      <a href="#programa">Programa</a><a href="#protagonistas">Protagonistas</a><a href="#entradas">Modalidades de 2026</a><a href="#proximos">Seguir conectados</a>
    </div></nav>

    <section id="programa" className={styles.experienceSection} aria-labelledby="program-title"><div className={styles.wrap}>
      <div className={styles.sectionHeading}><div><p className={styles.kicker}>01 / EL RECORRIDO DE 2026</p><h2 id="program-title">Soltar. Encontrarnos.<br /><em>Crear juntos.</em></h2></div><p>Este es el programa que se anunció para el 14 y 15 de noviembre de 2026. Elegí un día para explorar las actividades.</p></div>
      <FestivalProgram archived />
      <details id="talleres" className={`${styles.disclosure} ${styles.archiveExperiences}`}>
        <summary><span><strong>Las experiencias del programa</strong><small>Naturaleza, movimiento, sonido y creación colectiva</small></span><ChevronDown size={21} aria-hidden="true" /></summary>
        <div className={styles.disclosureBody}><div className={styles.workshops}>
          {festivalWorkshops.map((workshop) => <article key={workshop.id} className={styles.archiveWorkshop}>
            <p className={styles.kicker}>{workshop.time}</p><h3>{workshop.title}</h3><p>{workshop.description}</p>
            {workshop.note && <p className={styles.note}>{workshop.id === "mural" ? "El programa publicado no especificaba el nombre del artista invitado." : workshop.note}</p>}
          </article>)}
        </div></div>
      </details>
    </div></section>

    <section id="protagonistas" className={`${styles.staySection} ${styles.wrap}`} aria-labelledby="people-title">
      <div className={styles.sectionHeading}><div><p className={styles.kicker}>02 / PERSONAS Y CAMINOS</p><h2 id="people-title">Quienes dieron forma<br /><em>a la propuesta.</em></h2></div><p>Conocé a las personas presentadas en esta edición y seguí explorando su trabajo.</p></div>
      <div className={styles.peopleGrid}>
        {festivalPresenters.map((presenter) => <article key={presenter.id} className={styles.person}>
          <div className={styles.portrait}><Photo image={presenter.image} sizes="120px" /></div>
          <div><p>{presenter.offering ?? presenter.role}</p><h3>{presenter.name}</h3><small>{presenter.time ?? presenter.shortBio}</small></div>
        </article>)}
        <article className={styles.person}><div className={styles.portrait}><Photo image={duoImage} sizes="120px" /></div><div><p>Concierto meditativo</p><h3>Alma Qhana</h3><small>{festivalDuo.time}</small></div></article>
      </div>
      <details className={styles.disclosure}>
        <summary><span><strong>Biografías, música y redes</strong><small>Los caminos de Marisa, Marité, Carlos y Alma Qhana</small></span><ChevronDown size={21} aria-hidden="true" /></summary>
        <div className={`${styles.disclosureBody} ${styles.bioGrid}`}>
          {festivalPresenters.map((presenter) => <article key={presenter.id}>
            <h3>{presenter.name}</h3><p className={styles.bioRole}>{presenter.role}</p>
            {presenter.fullBio.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {presenter.instagramUrl && <a className={styles.social} href={presenter.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label={`Instagram de ${presenter.name} (se abre en otra pestaña)`}><SocialIcon network="instagram" size={18} />Instagram de {presenter.name}<ArrowUpRight size={16} aria-hidden="true" /></a>}
          </article>)}
          <article><h3>{festivalDuo.name}</h3><p className={styles.bioRole}>{festivalDuo.subtitle}</p><p>{festivalDuo.description}</p>
            {festivalDuo.detail.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            <a className={styles.social} href={festivalDuo.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram de Alma Qhana (se abre en otra pestaña)"><SocialIcon network="instagram" size={18} />Instagram de Alma Qhana<ArrowUpRight size={16} aria-hidden="true" /></a>
            <a className={styles.social} href={festivalDuo.spotifyUrl} target="_blank" rel="noopener noreferrer" aria-label="Escuchar a Carlos en Spotify (se abre en otra pestaña)"><Music2 size={18} aria-hidden="true" />Escuchá a Carlos en Spotify<ArrowUpRight size={16} aria-hidden="true" /></a>
          </article>
        </div>
      </details>
    </section>

    <section id="entradas" className={styles.infoSection} aria-labelledby="reference-title"><div className={styles.wrap}>
      <div className={styles.sectionHeading}><div><p className={styles.kicker}>03 / INFORMACIÓN DE LA EDICIÓN</p><h2 id="reference-title">Dos maneras<br /><em>de habitar el encuentro.</em></h2></div><p>Modalidades y valores publicados para noviembre de 2026. Se conservan como referencia histórica; no son una oferta vigente.</p></div>
      <div className={styles.ticketGrid}>{festivalTickets.map((ticket) => <article key={ticket.id} className={`${styles.ticket} ${ticket.id === "habitacion" ? styles.room : ""}`}>
        <div className={styles.ticketTop}><h3>{ticket.name}</h3><span>EDICIÓN 2026</span></div>
        <p className={styles.price}>{price(ticket.price)}<small>ARS / persona</small></p>
        <p className={styles.ticketCopy}>{ticket.description}</p>
        <ul className={styles.quickIncludes}>{ticket.includes.map((item) => <li key={item}><Check size={17} aria-hidden="true" />{item}</li>)}</ul>
        <p className={styles.ticketNote}><strong>No incluía:</strong> {ticket.notIncluded.join(" ")}</p>
      </article>)}</div>
      <details className={styles.disclosure}>
        <summary><span><strong>Condiciones y servicios publicados para 2026</strong><small>Información de archivo, sin venta ni reservas desde esta página</small></span><ChevronDown size={21} aria-hidden="true" /></summary>
        <div className={styles.disclosureBody}>
          <p className={styles.archiveContext}>Estos textos corresponden a la convocatoria original. Las condiciones de un nuevo encuentro deberán confirmarse con la organización.</p>
          <div className={styles.answers}>{festivalPurchaseConditions.map((condition) => <article key={condition.title}><h3>{condition.title}</h3><p>{condition.description}</p></article>)}</div>
          <div className={styles.archiveExperiences}>{festivalExtras.map((extra) => <article key={extra.id}><h3>{extra.title}</h3><p><strong>{extra.priceLabel}</strong> · Valor publicado para esta edición.</p><p>{extra.description}</p></article>)}</div>
        </div>
      </details>
      <div id="proximos" className={styles.finalCall}>
        <div><p className={styles.kicker}>LA COMUNIDAD SIGUE ABIERTA</p><h3>Sigamos encontrándonos.</h3><p>Consultá por próximas actividades o descubrí cómo acercarte a Kiryus.</p></div>
        <div><NextEncounterLink /><Link className={styles.textLink} href="/involucrate">Explorar formas de participar<ArrowUpRight size={17} aria-hidden="true" /></Link></div>
      </div>
    </div></section>
  </div>;
}
