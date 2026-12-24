import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react/dist/ssr';
import { Brand } from '@/components/layout/Brand';
import { BrandWordmark } from '@/components/layout/BrandWordmark';
import { Hero } from '@/components/landing/Hero';
import { Levels } from '@/components/landing/Levels';
import { Steps } from '@/components/landing/Steps';
import { Questions } from '@/components/landing/Questions';
import { Seen } from '@/components/landing/Seen';
import { LampDisc } from '@/components/ui/Lamp';
import ana from '@/lib/demo/ana.json';
import { t } from '@/lib/i18n/dict';
import type { FigureName } from '@/types';
import styles from '@/components/landing/Landing.module.css';

const readings: { href: string; figure: FigureName; title: string; text: string }[] = [
  { href: '/guia#pilares', figure: 'answering', title: 'El cuestionario', text: 'Qué son los Big Five y cómo se hace la cuenta.' },
  { href: '/guia#jung', figure: 'imagining', title: 'Las ideas de Jung', text: 'Cuatro maneras de mirar la misma situación.' },
  { href: '/guia#actividades', figure: 'moving', title: 'Las actividades', text: 'Por qué la idea es cerrar la app y probar algo.' },
  { href: '/recorrido', figure: 'talking', title: 'La entrevista', text: 'Probá las preguntas sin crear una cuenta.' },
];
const limits = ['No es terapia.', 'No da diagnósticos.', 'No te pone una etiqueta.'];

export default function LandingPage() {
  return <main className={styles.landing}>
    <header className={styles.header}>
      <Brand />
      <nav aria-label="Navegación principal">
        <a href="#como" className={styles.section}>Cómo funciona</a>
        <a href="#preguntas" className={styles.section}>Preguntas frecuentes</a>
        <Link href="/login">Entrar</Link>
        <Link href="/register" className={styles.register}>Crear mi cuenta</Link>
      </nav>
    </header>
    <Hero />
    <div className={styles.paper}>
      <Levels />
      <Steps proposal={ana.areas[0].actions[0].description} />
      <section className={styles.ana} aria-labelledby="ana-title">
        <Seen className={styles.anaLight}>
          <LampDisc figure="entering" wide />
        </Seen>
        <div>
          <h2 id="ana-title">Ana no existe. <b>Su cuenta, sí.</b></h2>
          <p>La inventamos para que puedas tocar todo sin dejar tus datos: su día, su chat, su perfil y su informe.</p>
          <Link href="/interior" prefetch={false} className={styles.primary}>Entrar a su cuenta <ArrowRight size={20} aria-hidden="true" /></Link>
        </div>
      </section>
      <section className={styles.limits} aria-labelledby="limits-title">
        <h2 id="limits-title" className="sr-only">Lo que Umbra no hace</h2>
        <ul>{limits.map(limit => <Seen as="li" key={limit}>{limit}</Seen>)}</ul>
        <p>Umbra es un proyecto académico para personas adultas y la IA puede equivocarse. Todavía no se demostró que mejore el bienestar.</p>
      </section>
      <section className={styles.readings} aria-labelledby="readings-title">
        <h2 id="readings-title">Para leer <b>con calma</b></h2>
        <ul>{readings.map(({ href, figure, title, text }) => <li key={href}><Link href={href}>
          <LampDisc figure={figure} /><strong>{title}</strong><span>{text}</span><ArrowUpRight size={22} aria-hidden="true" />
        </Link></li>)}</ul>
      </section>
      <Questions />
    </div>
    <footer className={styles.footer}>
      <div className={styles.closing}>
        <p>{t('landing.hero_title_1')} <b>{t('landing.hero_title_2')}</b></p>
        <Link href="/register" className={styles.primary}>Crear mi cuenta <ArrowRight size={20} aria-hidden="true" /></Link>
      </div>
      <div className={styles.wordmark} aria-hidden="true"><BrandWordmark /></div>
      <div className={styles.footerRow}>
        <p>{t('landing.footer_not_therapy')}</p>
        <nav aria-label="Información"><Link href="/guia">Guía</Link><Link href="/privacy">Privacidad</Link><Link href="/terms">Términos</Link><Link href="/login">Entrar</Link></nav>
        <p>Trabajo Final de Graduación · Universidad Siglo 21</p>
      </div>
    </footer>
  </main>;
}
