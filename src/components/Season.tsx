"use client";

import { useSyncExternalStore } from "react";
import s from "./Season.module.css";

function watch(update: () => void) {
  const timer = window.setInterval(update, 3600000);
  return () => window.clearInterval(timer);
}

function holidays() {
  const parts = new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Tucuman", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const month = Number(parts.find(p => p.type === "month")?.value);
  const day = Number(parts.find(p => p.type === "day")?.value);
  if (month === 12) return day <= 25 ? "navidad" : "fiestas";
  return month === 1 && day <= 6 ? "fiestas" : "";
}

function Sprig() {
  return <svg aria-hidden="true" viewBox="0 0 92 50" className={s.sprig}>
    <path d="M4 43Q44 25 88 11M17 38Q31 24 36 4M36 30Q55 27 73 42" fill="none" stroke="#b48946" strokeWidth="1.9"/>
    <g fill="#467355">
      <path d="M15 38Q-1 27 7 10Q23 19 15 38M19 36Q29 8 44 14Q39 31 19 36"/>
      <path d="M38 28Q40 2 62 3Q57 19 38 28M47 26Q70 10 83 27Q65 35 47 26"/>
    </g>
    <g fill="#86a16a"><path d="M56 21Q67 3 89 8Q84 21 56 21M39 31Q62 29 70 44Q45 45 39 31M18 38Q35 30 42 46Q24 49 18 38"/></g>
    <path d="M12 34 8 18M44 22 55 8M58 26 74 26M62 17 83 11M31 22 21 34M44 32 65 42" stroke="#dce4ba" fill="none"/>
    <g fill="#a32626"><circle cx="28" cy="32" r="6"/><circle cx="35" cy="22" r="6"/><circle cx="39" cy="33" r="6"/></g>
    <g fill="#fdad81"><circle cx="26" cy="30" r="1.7"/><circle cx="33" cy="20" r="1.7"/><circle cx="37" cy="31" r="1.7"/></g>
  </svg>;
}

function Star() {
  return <svg viewBox="0 0 70 80" fill="none" aria-hidden="true">
    <path d="M35 2 42 27 61 13 47 33 69 40 47 46 61 67 42 53 35 78 28 53 9 67 23 46 1 40 23 33 9 13 28 27Z" fill="#ffc467" stroke="#ffe5a4"/>
    <path d="M35 2V40L28 27ZM61 13 35 40 42 27ZM69 40H35L47 33ZM61 67 35 40 47 46ZM35 78V40L42 53ZM9 67 35 40 28 53ZM1 40H35L23 46ZM9 13 35 40 23 33Z" fill="#fff3c5"/>
    <path d="M35 12V68M10 40H60M18 23 52 57M18 57 52 23" stroke="#b17637" strokeWidth=".65"/>
    <circle cx="35" cy="40" r="3.6" fill="#fff9da"/>
  </svg>;
}

function Bells() {
  return <svg viewBox="0 0 86 78" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="k-brass" x1="0" x2="1" y1="0" y2=".15">
        <stop stopColor="#8b501e"/><stop offset=".2" stopColor="#e7a94c"/><stop offset=".42" stopColor="#ffefad"/>
        <stop offset=".7" stopColor="#dea047"/><stop offset=".9" stopColor="#97501a"/><stop offset="1" stopColor="#ffdb76"/>
      </linearGradient>
    </defs>
    {[-28,27].map((angle,i)=><g key={angle} transform={`translate(${i ? 47:39} 17) rotate(${angle})`}>
      <path d="M-5 3V0a5 5 0 0 1 10 0V3" stroke="#fcd481" strokeWidth="3"/>
      <path d="M-19 41C-9 27-20 3 0 3S9 27 19 41Z" fill="url(#k-brass)" stroke="#dda14e"/>
      <path d="M-14 34H14" stroke="#a56027" strokeWidth="2"/>
      <ellipse cy="41" rx="19" ry="5" stroke="#ffd581" strokeWidth="3" fill="#643515"/>
      <circle cy="44" r="5" fill="#f8be5e"/>
    </g>)}
    <path d="M43 16C6-16 6 30 40 18L26 35 37 32 44 21 51 34 64 37 46 17C82 30 78-15 43 16" fill="#b71d32" stroke="#f3584d"/>
    <circle cx="43" cy="16" r="5" fill="#e13c35"/>
  </svg>;
}

const motes = [[9,8],[35,12],[46,31],[61,11],[54,45],[48,64],[68,31],[76,7],[65,53],[81,56],[95,47],[88,18],[42,83],[58,89],[93,84],[72,40]];

export function Season({place="brand"}:{place?:"brand"|"landscape"|"footer"}) {
  const season = useSyncExternalStore(watch, holidays, () => "");
  if (!season) return null;
  if (place === "brand") return <span className={s.brand} data-advent={season} aria-hidden="true"><Sprig/></span>;
  if (place === "footer") return <div className={s.goodwill}>
    <Sprig/><span>Que estas fiestas nos encuentren en comunidad.</span><Sprig/>
  </div>;
  return <div className={s.landscape} data-season={season}>
    <div className={s.sunlight} aria-hidden="true"/>
    <div className={s.motes} aria-hidden="true">
      {motes.map(([x,y],i)=><i key={x} style={{ left:x+"%", top:y+"%", animationDelay:-i*1.73+"s" }}/>)}
    </div>
    <div className={s.smallWish}><Star/>{season==="navidad"?"Feliz Navidad":"Felices fiestas"}</div>
    <div className={s.mobile}>
      <div className={s.wreath}>
        <div className={s.salutation}><span>{season==="navidad"?"Feliz":"Felices"}</span> {season==="navidad"?"Navidad":"Fiestas"}</div>
        <div className={s.branches} aria-hidden="true"/>
        <i className={s.glint}/><i className={s.glint}/><i className={s.glint}/>
      </div>
      <div className={s.star}><Star/></div>
      <div className={s.bells}><Bells/></div>
    </div>
  </div>;
}
