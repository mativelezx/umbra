'use client';

import { useEffect, useState } from 'react';
import { ChatCircle, MagnifyingGlass, NotePencil, X } from '@phosphor-icons/react';
import { InteriorPrint } from '@/components/portrait/InteriorPrint';
import { NightSky } from '@/components/motion/NightSky';

export interface ConversationsSidebarEntry {
  id: string;
  title: string;
  preview: string;
  createdAt: string;
  lastMessageAt: string;
  messageCount: number;
}

interface ConversationsSidebarProps {
  activeConversationId: string | null;
  revision?: number;
  onSelect: (conversationId: string) => void;
  onNewChat: () => void;
}

export function ConversationsSidebar({
  activeConversationId,
  revision,
  onSelect,
  onNewChat,
}: ConversationsSidebarProps) {
  const [conversations, setConversations] = useState<ConversationsSidebarEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function fetchConversations() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/chat/conversations',{ signal: controller.signal });
        if (controller.signal.aborted) return;
        if (!res.ok) {
          setError('No pudimos cargar tus conversaciones.');
          return;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          data?: { conversations: ConversationsSidebarEntry[] };
          conversations?: ConversationsSidebarEntry[];
        };
        const list =
          data.data?.conversations ?? data.conversations ?? [];
        if (!controller.signal.aborted) setConversations(list);
      } catch {
        if (!controller.signal.aborted) setError('Error de red.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void fetchConversations();
    return () => controller.abort();
  }, [activeConversationId, retry, revision]);

  return <ConversationIndex entries={conversations} loading={loading} error={error}
    retry={() => setRetry(current => current + 1)} activeConversationId={activeConversationId}
    onSelect={onSelect} onNewChat={onNewChat} />;
}

const searchable = (value: string) => value.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('es').trim();

export function ConversationIndex({ entries, activeConversationId, onSelect, onNewChat, example, loading, error, retry }: ConversationsSidebarProps & {
  entries: ConversationsSidebarEntry[];
  example?: boolean;
  loading?: boolean;
  error?: string | null;
  retry?: () => void;
}) {
  const [query,setQuery] = useState('');
  const term = searchable(query);
  const results = term ? entries.filter(item => searchable(item.title + ' ' + item.preview).includes(term)) : entries;
  return <aside aria-label="Historial de conversaciones" className="conversation-list ink-stage">
    <NightSky />
    <button type="button" onClick={() => { setQuery(''); onNewChat(); }} className="chat-start"
      aria-label="Empezar una conversación nueva"><NotePencil size={19} aria-hidden="true" /> Nuevo chat</button>
    <div className="chat-search">
      <MagnifyingGlass size={18} aria-hidden="true" />
      <input type="search" aria-label="Buscar chats" placeholder="Buscar chats" autoComplete="off" maxLength={128}
        value={query} onChange={event => setQuery(event.target.value)} />
      {query && <button type="button" onClick={() => setQuery('')} aria-label="Limpiar búsqueda"><X size={15} /></button>}
    </div>
    <h2>{term ? 'Resultados' : 'Recientes'}</h2>
    {loading && !entries.length && <p role="status">Cargando…</p>}
    {error && <p role="alert">{error} <button type="button" onClick={retry}>Reintentar</button></p>}
    {!loading && !error && !results.length && <p role="status">{term ? 'Sin coincidencias en tus chats recientes.' :
      'Acá vas a encontrar las conversaciones que empieces.'}</p>}
    {results.length > 0 && <ul>{results.map(item => <li key={item.id}>
      <button type="button" onClick={() => { setQuery(''); onSelect(item.id); }}
        aria-current={item.id === activeConversationId ? 'true' : undefined}>
        <ChatCircle size={17} aria-hidden="true" />
        <span>{item.title || 'Conversación'}<small>{item.lastMessageAt && formatRelative(item.lastMessageAt) + ' · '}
          {item.messageCount} {item.messageCount === 1 ? 'mensaje' : 'mensajes'}</small></span>
      </button>
    </li>)}</ul>}
    {entries.length < 3 && !term && <InteriorPrint subject="swallows" className="chat-print" />}
    {example && <p className="chat-temporary">El historial del ejemplo se borra al recargar o cerrar.</p>}
  </aside>;
}

function formatRelative(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const now = Date.now();
  const diff = Math.max(0, now - then);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'ahora';
  if (minutes < 60) return `hace ${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `hace ${days}d`;
  return new Date(iso).toISOString().slice(0, 10);
}
