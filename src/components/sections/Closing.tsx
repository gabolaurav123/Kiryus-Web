import { Action } from "@/components/ui/Action";
import { Photo } from "@/components/ui/Photo";
import { getImage } from "@/content/images";
import styles from "./Closing.module.css";

const gathering = { ...getImage("comunidad-encuentro"), position: "50% 56%" };

export function Closing({ village }: { village?: string }) {
  const href = village
    ? `/involucrate?aldea=${village}&interes=visita`
    : "/involucrate";

  return (
    <section className={styles.closing} aria-labelledby="closing-title">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className="eyebrow">{village ? "Visita la aldea" : "Participa en Kiryus"}</p>
          <h2 id="closing-title">
            Hay muchas formas <br />de <em>encontrarnos.</em>
          </h2>
          <p>
            {village
              ? "Cuéntanos cuándo te gustaría venir y cuántas personas viajarían contigo. El equipo de la aldea te ayudará a organizar la visita."
              : "¿Quieres visitar una aldea, hacer voluntariado o proponer un proyecto? Cuéntanos qué tienes en mente."}
          </p>
          <Action href={href} light>
            {village ? "Coordinar una visita" : "Conectar con Kiryus"}
          </Action>
        </div>
        <div className={styles.portrait}>
          <Photo
            image={gathering}
            sizes="(max-width: 730px) 100vw, (max-width: 1380px) 43vw, 565px"
          />
        </div>
      </div>
    </section>
  );
}
