import { ArrowUpRight, Phone } from '@phosphor-icons/react/dist/ssr';
import { crisisResources, type CrisisResource } from '@/lib/chat/crisis-resources';
import styles from './Support.module.css';

const site = (address: string) => address.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];

/** Who to call. The number is the largest thing on the row and dials it. */
export function SupportLines({ resources = crisisResources() }: { resources?: CrisisResource[] }) {
  return <ul className={styles.lines} aria-label="Recursos de apoyo en Argentina">{resources.map(({ type, value, label, region, hours }) => {
    const phone = type === 'phone';
    return <li key={type + value}>
      <a href={phone ? `tel:${value.replace(/[^0-9+]/g, '')}` : value} {...(phone ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>
        <strong>{phone ? value : site(value)}</strong>
        <span>{label}{(region || hours) && <small>{[region, hours].filter(Boolean).join(' · ')}</small>}</span>
        {phone ? <Phone size={21} weight="fill" aria-hidden="true" /> : <ArrowUpRight size={20} aria-hidden="true" />}
      </a>
    </li>;
  })}</ul>;
}
