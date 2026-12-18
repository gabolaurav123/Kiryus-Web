import { ArrowUpRight, BookOpen, Gift, Leaf } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { Photo } from "@/components/ui/Photo";
import { herbalBook } from "@/content/botiquin-herbal";
import type { Item } from "@/lib/catalog/types";
import { siteConfig } from "@/lib/config";
import styles from "./HerbalBook.module.css";

export function HerbalBook({book}:{book:Item}) {
  const checkout = book.link || "https://wa.me/"+siteConfig.whatsapp+"?text="+encodeURIComponent("Hola, quiero consultar por "+book.title);
  const price = book.price===null ? "Consultar" : (book.currency==="EUR"?"€":"$")+new Intl.NumberFormat("es-CO",{maximumFractionDigits:2}).format(book.price);
  return (
    <section id="botiquin-herbal" className={styles.section} aria-labelledby="herbal-title">
      <div className={`container ${styles.inner}`}>
        <Reveal className={styles.visual}>
          <Photo image={herbalBook.image} quality={85} sizes="(max-width: 760px) 90vw, (max-width: 1100px) 44vw, 520px" />
        </Reveal>
        <Reveal className={styles.copy} delay={0.08}>
          <p className={styles.gift}><Gift size={18} aria-hidden="true" />Una idea para regalar en estas fiestas</p>
          <p className={styles.eyebrow}><Leaf size={16} aria-hidden="true" /> SABERES QUE TE ACOMPAÑAN</p>
          <h2 id="herbal-title">{book.title===herbalBook.name?<>Botiquín<br /><em>Herbal.</em></>:book.title}</h2>
          <p className={styles.lead}>{book.summary}</p>
          <p className={styles.description}>{book.body}</p>
          <p className={styles.format}><BookOpen size={20} aria-hidden="true" /><span><strong>E-book digital</strong><span>Una colección de 5 tomos</span></span></p>
          <div className={styles.purchase}>
            <p className={styles.price}><span>{book.stock===0?"Agotado":price}</span>{book.price!==null && book.stock!==0 && <span>{book.currency}</span>}</p>
            {book.stock!==0 && <a href={checkout} target="_blank" rel="noopener noreferrer" className={styles.buy}>{book.link?"Comprar e-book":"Consultar por WhatsApp"}<ArrowUpRight size={21} aria-hidden="true" /></a>}
          </div>
          {book.stock!==0 && book.link===herbalBook.checkoutUrl && <p className={styles.checkoutNote}>Compra en Hotmart. La moneda y el importe final se muestran según tu país.</p>}
        </Reveal>
      </div>
    </section>
  );
}
