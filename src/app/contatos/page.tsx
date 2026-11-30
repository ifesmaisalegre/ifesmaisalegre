'use client';

import { useMemo, useState } from 'react';
import { Hero } from '@/components/Hero';

type ContactItem = {
  id: string;
  name: string;
  role: string;
  subtitle: string;
  email: string;
  category: 'CGP' | 'CGAC' | 'Professores';
  tone: string;
};

const CONTACTS_DATA: ContactItem[] = [
  // CGP – Coordenadoria de Gestão Pedagógica
  {
    id: 'cgp-flavia',
    name: 'Flávia Pirovani Arial Bernardo',
    role: 'CGP',
    subtitle: 'Coordenadoria de Gestão Pedagógica',
    email: 'flavia.bernardo@ifes.edu.br',
    category: 'CGP',
    tone: '#5F6DB5',
  },
  {
    id: 'cgp-kenia',
    name: 'Kênia Teixeira Passos Rangel',
    role: 'CGP',
    subtitle: 'Coordenadoria de Gestão Pedagógica',
    email: 'ktrangel@ifes.edu.br',
    category: 'CGP',
    tone: '#5F6DB5',
  },

  // CGAC – Coordenadoria Geral de Assistência a Comunidade
  {
    id: 'cgac-rosana',
    name: 'Rosana Carvalho Dias Valtão',
    role: 'CGAC',
    subtitle: 'Coordenadoria Geral de Assistência a Comunidade',
    email: 'rosanad@ifes.edu.br',
    category: 'CGAC',
    tone: '#0F6B43',
  },

  // Professores
  {
    id: 'prof-adilson',
    name: 'Adilson Silva Santos',
    role: 'Professor(a)',
    subtitle: 'Docente · IFES Campus de Alegre',
    email: 'adilsonsantos@ifes.edu.br',
    category: 'Professores',
    tone: '#F47B20',
  },
  {
    id: 'prof-aline',
    name: 'Aline Prucoli de Souza',
    role: 'Professor(a)',
    subtitle: 'Docente · IFES Campus de Alegre',
    email: 'aline.prucoli@ifes.edu.br',
    category: 'Professores',
    tone: '#F47B20',
  },
  {
    id: 'prof-bernardo',
    name: 'Bernardo Brunoro Dilem',
    role: 'Professor(a)',
    subtitle: 'Docente · IFES Campus de Alegre',
    email: 'bernardob@ifes.edu.br',
    category: 'Professores',
    tone: '#F47B20',
  },
  {
    id: 'prof-bruno',
    name: 'Bruno de Lima Palhares',
    role: 'Professor(a)',
    subtitle: 'Docente · IFES Campus de Alegre',
    email: 'bruno.palhares@ifes.edu.br',
    category: 'Professores',
    tone: '#F47B20',
  },
  {
    id: 'prof-igor',
    name: 'Igor de Oliveira Costa',
    role: 'Professor(a)',
    subtitle: 'Docente · IFES Campus de Alegre',
    email: 'igor.costa@ifes.edu.br',
    category: 'Professores',
    tone: '#F47B20',
  },
  {
    id: 'prof-cleziel',
    name: 'Cleziel Franzoni da Costa',
    role: 'Professor(a)',
    subtitle: 'Docente · IFES Campus de Alegre',
    email: 'cleziel.costa@ifes.edu.br',
    category: 'Professores',
    tone: '#F47B20',
  },
  {
    id: 'prof-danilo',
    name: 'Danilo Alves Lemos de Oliveira',
    role: 'Professor(a)',
    subtitle: 'Docente · IFES Campus de Alegre',
    email: 'daoliveira@ifes.edu.br',
    category: 'Professores',
    tone: '#F47B20',
  },
  {
    id: 'prof-jacyara',
    name: 'Jacyara Conceição Rosa Mardgan',
    role: 'Professor(a)',
    subtitle: 'Docente · IFES Campus de Alegre',
    email: 'jacyara.mardgan@ifes.edu.br',
    category: 'Professores',
    tone: '#F47B20',
  },
  {
    id: 'prof-vanair',
    name: 'Vanair Curti do Nascimento',
    role: 'Professor(a)',
    subtitle: 'Docente · IFES Campus de Alegre',
    email: 'vanaircurti@ifes.edu.br',
    category: 'Professores',
    tone: '#F47B20',
  },
];

const FILTERS = ['Todos', 'CGP', 'CGAC', 'Professores'] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ContatosPage() {
  const [selectedFilter, setSelectedFilter] = useState<(typeof FILTERS)[number]>('Todos');
  const [search, setSearch] = useState('');

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CONTACTS_DATA.filter((item) => {
      const matchesFilter = selectedFilter === 'Todos' || item.category === selectedFilter;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [selectedFilter, search]);

  return (
    <main>
      <Hero
        title="Contatos"
        subtitle="Alunos e professores encontram aqui os meios de contato de forma rápida e prática, para tirar dúvidas, trocar informações e fortalecer a conexão entre todos do IFES · Campus de Alegre."
      />

      <div className="container" style={{ padding: '32px 16px 64px', maxWidth: 1120 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 24,
          }}
        >
          <div role="group" aria-label="Filtrar contatos" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {FILTERS.map((filter) => {
              const active = selectedFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setSelectedFilter(filter)}
                  className={active ? 'btn' : 'btn btn-outline'}
                  style={{ borderRadius: 999, padding: '8px 16px', fontSize: 13 }}
                >
                  {filter}
                </button>
              );
            })}
          </div>

          <input
            type="search"
            className="input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome ou e-mail..."
            aria-label="Buscar por nome ou e-mail"
            style={{ maxWidth: 280, width: '100%' }}
          />
        </div>

        {filteredContacts.length === 0 ? (
          <p className="hint">Nenhum contato encontrado com o filtro atual.</p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
              gap: 18,
            }}
          >
            {filteredContacts.map((contact) => (
              <article
                key={contact.id}
                className="card"
                style={{
                  padding: 18,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 14,
                  minWidth: 0,
                }}
              >
                <div
                  aria-hidden="true"
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: `${contact.tone}1A`,
                    color: contact.tone,
                    fontWeight: 700,
                    fontSize: 14,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {getInitials(contact.name)}
                </div>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      color: contact.tone,
                      marginBottom: 4,
                    }}
                  >
                    {contact.role}
                  </div>

                  <h2
                    style={{
                      fontSize: 16,
                      fontWeight: 700,
                      margin: '0 0 4px',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {contact.name}
                  </h2>

                  <p
                    className="hint"
                    style={{
                      fontSize: 12,
                      margin: '0 0 10px',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {contact.subtitle}
                  </p>

                  <a
                    href={`mailto:${contact.email}`}
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#0F6B43',
                      textDecoration: 'none',
                      overflowWrap: 'anywhere',
                      display: 'inline-block',
                    }}
                  >
                    {contact.email}
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}