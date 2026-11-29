'use client';

import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { extractActivityPhotos, type ActivityItem } from '@/components/ActivityCard';
import { PhotoPlaceholder } from '@/components/PhotoPlaceholder';

export function AdminActivities({
  initialActivities,
}: {
  initialActivities: ActivityItem[];
}) {
  const router = useRouter();
  const editorRef = useRef<HTMLDivElement | null>(null);

  const [activities, setActivities] = useState<ActivityItem[]>(initialActivities);
  const [busca, setBusca] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('Todas');

  const initialCurrent = initialActivities[0] ?? null;
  const [editingSlug, setEditingSlug] = useState<string>(initialCurrent?.slug ?? '');

  const current =
    activities.find((a) => a.slug === editingSlug) ?? activities[0] ?? null;

  const [name, setName] = useState<string>(initialCurrent?.name ?? '');
  const [category, setCategory] = useState<string>(initialCurrent?.category ?? 'Esporte');
  const [tone, setTone] = useState<string>(initialCurrent?.tone ?? '#E6E9F8');
  const [requiresRegistration, setRequiresRegistration] = useState<boolean>(
    Boolean(initialCurrent?.requiresRegistration)
  );
  const [photos, setPhotos] = useState<string[]>(
    initialCurrent ? extractActivityPhotos(initialCurrent) : []
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const categoriasDisponiveis = useMemo(() => {
    const set = new Set<string>(['Todas']);
    for (const a of activities) {
      if (a.category && a.category.trim()) {
        set.add(a.category.trim());
      }
    }
    return Array.from(set);
  }, [activities]);

  const atividadesFiltradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return activities.filter((a) => {
      const matchCat =
        categoriaFiltro === 'Todas' ||
        (a.category ?? '').trim().toLowerCase() === categoriaFiltro.toLowerCase();
      const matchBusca =
        !q ||
        a.name.toLowerCase().includes(q) ||
        (a.category ?? '').toLowerCase().includes(q) ||
        a.slug.toLowerCase().includes(q);
      return matchCat && matchBusca;
    });
  }, [activities, busca, categoriaFiltro]);

  function selecionarParaEditar(activity: ActivityItem, scrollToEditor = true) {
    setEditingSlug(activity.slug);
    setName(activity.name);
    setCategory(activity.category ?? 'Esporte');
    setTone(activity.tone ?? '#E6E9F8');
    setRequiresRegistration(Boolean(activity.requiresRegistration));
    setPhotos(extractActivityPhotos(activity));
    setMessage('');
    setError('');

    if (scrollToEditor && editorRef.current) {
      editorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  async function handleFilesChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploading(true);
    setError('');
    setMessage('');

    const uploadedUrls: string[] = [];

    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        const data = (await res.json().catch(() => ({}))) as {
          url?: string;
          error?: string;
        };

        if (!res.ok || !data.url) {
          throw new Error(data.error ?? `Falha ao enviar ${file.name}`);
        }

        uploadedUrls.push(data.url);
      }

      setPhotos((prev) => {
        const next = [...prev];
        for (const u of uploadedUrls) {
          if (!next.includes(u)) next.push(u);
        }
        return next;
      });

      setMessage(
        `${uploadedUrls.length} foto(s) anexada(s). A primeira da lista é a capa. Clique em "Salvar alterações" para gravar.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro no upload das fotos.');
    } finally {
      setUploading(false);
    }
  }

  function tornarCapa(index: number) {
    if (index <= 0 || index >= photos.length) return;
    setPhotos((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.unshift(item);
      return next;
    });
  }

  function removerFoto(index: number) {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!current) return;

    setSaving(true);
    setError('');
    setMessage('');

    const coverUrl = photos[0] ?? null;
    const updatedName = name.trim() || current.name;
    const updatedCategory = category.trim() || current.category || 'Geral';

    const payload = {
      id: current.id,
      slug: current.slug,
      name: updatedName,
      category: updatedCategory,
      tone,
      requiresRegistration,
      photos,
      images: photos,
      imageUrl: coverUrl,
      photoUrl: coverUrl,
      coverUrl,
    };

    try {
      const endpoints = ['/api/atividades', '/api/docente/atividades'];
      let saved = false;
      let lastError = 'Não foi possível salvar a atividade.';

      for (const url of endpoints) {
        const res = await fetch(url, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          saved = true;
          break;
        }

        if (res.status !== 404 && res.status !== 405) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          lastError = data.error ?? lastError;
        }
      }

      if (!saved) {
        throw new Error(lastError);
      }

      setActivities((prev) =>
        prev.map((a) =>
          a.slug === current.slug
            ? {
                ...a,
                name: updatedName,
                category: updatedCategory,
                tone,
                requiresRegistration,
                photos,
                images: photos,
                imageUrl: coverUrl,
                photoUrl: coverUrl,
                coverUrl,
              }
            : a
        )
      );

      setMessage(`Atividade "${updatedName}" salva com sucesso!`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar alterações.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="container" style={{ padding: '24px 16px 64px', maxWidth: 1120 }}>
      {/* Barra superior igual Gerenciar monitorias */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Link href="/docente" className="btn btn-ghost" style={{ fontSize: 13 }}>
            ← Voltar ao painel
          </Link>
          <Link href="/docente/monitorias" className="btn btn-ghost" style={{ fontSize: 13 }}>
            Gerenciar monitorias →
          </Link>
        </div>

        <Link href="/atividades" className="btn btn-outline" style={{ fontSize: 13 }}>
          Ver página /atividades
        </Link>
      </div>

      {/* Filtros e listagem/tabela de atividades */}
      <div className="card" style={{ padding: 20, marginBottom: 28 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 12,
            alignItems: 'end',
            marginBottom: 16,
          }}
        >
          <div className="field">
            <label htmlFor="busca-atividade">Buscar atividade</label>
            <input
              id="busca-atividade"
              type="text"
              className="input"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Nome ou categoria..."
            />
          </div>

          <div className="field">
            <label htmlFor="filtro-cat-atividade">Categoria</label>
            <select
              id="filtro-cat-atividade"
              className="input"
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
            >
              {categoriasDisponiveis.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <p className="hint" style={{ margin: 0, textAlign: 'right', fontSize: 13 }}>
            {atividadesFiltradas.length} de {activities.length} atividades
          </p>
        </div>

        {atividadesFiltradas.length === 0 ? (
          <p className="hint" style={{ margin: 0 }}>
            Nenhuma atividade encontrada com os filtros atuais.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: 14,
              }}
            >
              <thead>
                <tr
                  style={{
                    borderBottom: '1px solid rgba(0,0,0,0.1)',
                    textAlign: 'left',
                  }}
                >
                  <th style={{ padding: '10px 8px' }}>ATIVIDADE</th>
                  <th style={{ padding: '10px 8px' }}>CATEGORIA</th>
                  <th style={{ padding: '10px 8px' }}>FOTOS</th>
                  <th style={{ padding: '10px 8px' }}>INSCRIÇÃO</th>
                  <th style={{ padding: '10px 8px', textAlign: 'right' }}>AÇÕES</th>
                </tr>
              </thead>
              <tbody>
                {atividadesFiltradas.map((act) => {
                  const isSelected = current?.slug === act.slug;
                  const actPhotos = extractActivityPhotos(act);
                  return (
                    <tr
                      key={act.slug}
                      style={{
                        borderBottom: '1px solid rgba(0,0,0,0.06)',
                        background: isSelected
                          ? 'rgba(15, 107, 67, 0.06)'
                          : 'transparent',
                      }}
                    >
                      <td style={{ padding: '10px 8px', fontWeight: 600 }}>
                        {act.name}
                      </td>
                      <td style={{ padding: '10px 8px' }}>{act.category || '—'}</td>
                      <td style={{ padding: '10px 8px' }}>
                        {actPhotos.length > 0 ? `${actPhotos.length} foto(s)` : 'Padrão'}
                      </td>
                      <td style={{ padding: '10px 8px' }}>
                        {act.requiresRegistration ? 'Com inscrição' : 'Sem inscrição'}
                      </td>
                      <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                        <button
                          type="button"
                          className={isSelected ? 'btn' : 'btn btn-outline'}
                          style={{ padding: '6px 12px', fontSize: 12 }}
                          onClick={() => selecionarParaEditar(act, true)}
                        >
                          {isSelected ? 'Editando' : 'Editar'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Formulário de edição da atividade selecionada */}
      <div ref={editorRef} className="card" style={{ padding: 24 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 16px' }}>
          {current ? `Editando: ${current.name}` : 'Editar atividade'}
        </h2>

        {!current ? (
          <p className="hint" style={{ margin: 0 }}>
            Nenhuma atividade selecionada.
          </p>
        ) : (
          <form onSubmit={(e) => void handleSave(e)} className="form" style={{ gap: 16 }}>
            <div className="field">
              <label htmlFor="select-activity">Selecionar atividade</label>
              <select
                id="select-activity"
                className="input"
                value={current.slug}
                onChange={(e) => {
                  const found = activities.find((a) => a.slug === e.target.value);
                  if (found) selecionarParaEditar(found, false);
                }}
              >
                {activities.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="act-name">Nome da atividade</label>
              <input
                id="act-name"
                type="text"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: 12,
              }}
            >
              <div className="field">
                <label htmlFor="act-cat">Categoria</label>
                <input
                  id="act-cat"
                  type="text"
                  className="input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="act-tone">Cor de fundo padrão</label>
                <input
                  id="act-tone"
                  type="color"
                  className="input"
                  value={tone.startsWith('#') ? tone : '#E6E9F8'}
                  onChange={(e) => setTone(e.target.value)}
                  style={{ height: 42, padding: 4 }}
                />
              </div>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
              <input
                type="checkbox"
                checked={requiresRegistration}
                onChange={(e) => setRequiresRegistration(e.target.checked)}
              />
              Exige inscrição
            </label>

            <div className="field">
              <label htmlFor="act-photos">Fotos da atividade (opcional)</label>
              <p className="hint" style={{ fontSize: 12, margin: '0 0 8px' }}>
                Você pode escolher várias fotos de uma vez ou adicionar aos poucos. A primeira da lista é a capa. Sem fotos, o site mostra uma imagem padrão com o logo.
              </p>
              <input
                id="act-photos"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                disabled={uploading || saving}
                onChange={(e) => void handleFilesChange(e)}
              />
            </div>

            {photos.length > 0 && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
                  gap: 12,
                }}
              >
                {photos.map((photoUrl, idx) => (
                  <div
                    key={`${idx}-${photoUrl.slice(0, 24)}`}
                    className="card"
                    style={{ padding: 8, minWidth: 0 }}
                  >
                    <PhotoPlaceholder src={photoUrl} alt={`${name} ${idx + 1}`} height={110} />
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 6,
                        marginTop: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span style={{ fontSize: 11, fontWeight: 700 }}>
                        {idx === 0 ? 'Capa' : `Foto ${idx + 1}`}
                      </span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {idx > 0 && (
                          <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => tornarCapa(idx)}
                            style={{ padding: '4px 8px', fontSize: 11 }}
                          >
                            Capa
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => removerFoto(idx)}
                          style={{ padding: '4px 8px', fontSize: 11 }}
                        >
                          Remover
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {uploading && <p className="hint">Enviando fotos...</p>}
            {message && <p className="status">{message}</p>}
            {error && (
              <p role="alert" className="status status-err">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="btn btn-lg"
              disabled={uploading || saving}
            >
              {saving ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}