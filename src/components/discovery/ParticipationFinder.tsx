"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Compass, HandHeart, House, Sprout } from "lucide-react";
import { participationVillages, type ParticipationInterest, type ParticipationVillage } from "@/lib/participation";
import styles from "./ParticipationFinder.module.css";

const choices = [
  { value: "visita", label: "Conocer", Icon: Compass, title: "Empieza por una visita.", detail: "Conoce el territorio, las personas y el día a día. Coordina con la aldea cómo y cuándo acercarte." },
  { value: "voluntariado", label: "Voluntariado", Icon: HandHeart, title: "Comparte tu tiempo y tus ganas.", detail: "Cuéntanos qué sabes hacer y qué te gustaría aprender. Las tareas y condiciones se acuerdan con cada comunidad." },
  { value: "estadia", label: "Quedarme", Icon: House, title: "Vive la comunidad de cerca.", detail: "Consulta las posibilidades de estadía, las fechas y los acuerdos de convivencia del territorio que te interesa." },
  { value: "colaboracion", label: "Colaborar", Icon: Sprout, title: "Una idea puede conectar mundos.", detail: "Comparte una propuesta, un conocimiento o un proyecto que aporte al cuidado de la tierra y a la vida en comunidad." },
] as const;

export function ParticipationFinder() {
  const [interest, setInterest] = useState<ParticipationInterest>("visita");
  const [village, setVillage] = useState<ParticipationVillage>("orientacion");
  const selected = choices.find((choice) => choice.value === interest)!;
  const query = new URLSearchParams({ interes: interest, aldea: village });

  return <section className={`container ${styles.finder}`} aria-labelledby="finder-title">
    <div className={styles.intro}>
      <p className="eyebrow">Tu primer paso en Kiryus</p>
      <h2 id="finder-title">Hay una forma<br /><em>de ser parte.</em></h2>
      <p>Elige lo que te mueve. Te ayudamos a empezar la conversación adecuada.</p>
    </div>
    <div className={styles.surface}>
      <fieldset className={styles.choices}>
        <legend><span>01</span> ¿Qué te gustaría hacer?</legend>
        <div className={styles.options}>{choices.map(({ value, label, Icon }) => <label key={value} className={styles.option}>
          <input type="radio" name="participation-intent" value={value} checked={interest === value} onChange={() => setInterest(value)} />
          <span><Icon size={20} strokeWidth={1.6} aria-hidden="true" />{label}</span>
        </label>)}</div>
      </fieldset>
      <div className={styles.destination}>
        <label htmlFor="finder-village"><span>02</span> ¿En qué territorio?</label>
        <select id="finder-village" value={village} onChange={(event) => setVillage(event.target.value as ParticipationVillage)}>
          {participationVillages.map(({ value, label }) => <option value={value} key={value}>{label}</option>)}
        </select>
      </div>
      <div className={styles.result}>
        <div aria-live="polite" aria-atomic="true"><h3>{selected.title}</h3><p>{selected.detail}</p></div>
        <Link className={styles.cta} href={`/involucrate?${query}`} prefetch={false}>Preparar mi consulta<ArrowUpRight size={20} aria-hidden="true" /></Link>
        <small>Esta consulta no confirma una reserva. Disponibilidad y condiciones se coordinan con la comunidad.</small>
      </div>
    </div>
  </section>;
}
