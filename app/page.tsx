import Link from 'next/link';
import { ArrowRight, ArrowDown } from '@phosphor-icons/react/dist/ssr';
import { Brand } from '@/components/layout/Brand';
import { HeroExperience } from '@/components/landing/HeroExperience';
import { LandingEducation } from '@/components/landing/EducationalSections';
import { t } from '@/lib/i18n/dict';
import styles from '@/components/landing/Landing.module.css';

export default function LandingPage() {
  const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
  return (
    <main className={styles.landing}>
      <div className={styles.darkOpening} id="portada">
        <header className={styles.header}>
          <Brand />
          <nav aria-label="Navegación principal" className={styles.headerNav}>
            <a href="#pilares" className={styles.headerAbout}>Qué hay detrás</a>
            <a href="#preguntas" className={styles.headerAbout}>Preguntas frecuentes</a>
            <Link href="/register" className={styles.register}>Crear mi cuenta</Link>
            <Link href="/login" className={styles.loginLink}>Ingresar <ArrowRight size={18} aria-hidden="true" /></Link>
          </nav>
        </header>
        <section className={styles.hero} aria-labelledby="landing-title">
          <HeroExperience>
            <div className={styles.heroCopy}>
              <h1 id="landing-title">Tu cabeza,{' '}<br /><span>en palabras.</span></h1>
              <p className={styles.heroDescription}>Mirá cómo te describís en 30 frases o explorá qué te importa, cómo decidís y qué buscás en tus vínculos.</p>
              <div className={styles.heroActions}>
                <Link href="/cuestionario" className={styles.primaryAction}>Probar sin cuenta <ArrowRight size={21} aria-hidden="true" /></Link>
                <Link href="/recorrido" className={styles.howLink} prefetch={false}>Explorar la entrevista <ArrowRight size={17} aria-hidden="true" /></Link>
              </div>
              <div className={styles.moreLinks}>
                <a href="#como" className={styles.demoLink}>Ver cómo funciona <ArrowDown size={16} aria-hidden="true" /></a>
                <Link href="/interior" prefetch={false} className={styles.demoLink}>Ver por dentro <ArrowRight size={16} aria-hidden="true" /></Link>
                {isDemo && <Link href="/onboarding" className={styles.demoLink}>Ejemplo local <ArrowRight size={16} aria-hidden="true" /></Link>}
              </div>
              <p className={styles.heroLimit}>Desde los 18 años. La IA puede equivocarse.<br />Proyecto académico. No ofrece terapia ni diagnóstico.</p>
            </div>
          </HeroExperience>
        </section>
      </div>
      <LandingEducation isDemo={isDemo} />
      <footer className={styles.footer}>
        <div className={styles.footerTop}>
          <Brand />
          <nav aria-label="Información"><Link href="/privacy">Privacidad</Link><Link href="/terms">Términos</Link><Link href="/login">Ingresar</Link></nav>
        </div>
        <p className={styles.footerLimit}>{t('landing.footer_not_therapy')}</p>
        <p className={styles.academicCredit}>Umbra · Trabajo Final de Graduación · Universidad Siglo 21</p>
      </footer>
    </main>
  );
}
