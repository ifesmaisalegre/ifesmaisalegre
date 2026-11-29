'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { extractActivityPhotos, type ActivityItem } from '@/components/ActivityCard';
import { PhotoPlaceholder } from '@/components/PhotoPlaceholder';

export function AdminActivities({
  initialActivities,
}: {
  initialActivities: ActivityItem[];
}) {
  const router = useRouter();
  const [activities, setActivities] = useState<ActivityItem[]>(initialActivities);
  const [editingSlug, setEditingSlug] = useState<string>(initialActivities[0]?.slug ?? '');

  const current =
    activities.find((a) => a.slug === editingSlug) ?? activities[0] ?? null;

  const [name, setName] = useState<string>(current?.name ?? '');
  const [category, setCategory] = useState<string>(current?.category ?? 'Esporte');
  const [tone, setTone] = useState<string>(current?.tone ?? '#E6E9F8');
  const [requiresRegistration, setRequiresRegistration] = useState<boolean>(
    Boolean(current?.requiresRegistration)
  );
  const [photos, setPhotos] = useState<string[]>(
    current ? extractActivityPhotos(current) : []
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function selectActivity(slug: string) {
    setEditingSlug(slug);
    setMessage('');
    setError('');
    const found = activities.find((a) => a.slug === slug);
    if (found) {
      setName(found.name);
      setCategory(found.category ?? 'Esporte');
      setTone(found.tone ?? '#E6E9F8');
      setRequiresRegistration(Boolean(found.requiresRegistration));
      setPhotos(extractActivityPhotos(found));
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
        `${uploadedUrls.length} foto(s) anexada(s). A primeira da lista será a capa. Clique em "Salvar alterações" para gravar.`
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

    const payload = {
      id: current.id,
      slug: current.slug,
      name: name.trim() || current.name,
      category: category.trim() || current.category,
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
                name: payload.name,
                category: payload.category,
                tone: payload.tone,
                requiresRegistration: payload.requiresRegistration,
                photos,
                images: photos,
                imageUrl: coverUrl,
                photoUrl: coverUrl,
                coverUrl,
              }
            : a
        )
      );

      setMessage('Alterações e fotos salvas com sucesso!');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar alterações.');
    } finally {
      setSaving(false);
    }
  }

  if (!current) {
    return (
      <div className="container" style={{ padding: '32px 16px 64px' }}>
        <p className="hint">Nenhuma atividade encontrada para editar.</p>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '24px 16px 64px', maxWidth: 960 }}>
      <div className="card" style={{ padding: 24 }}>
        <div className="field" style={{ marginBottom: 18 }}>
          <label htmlFor="select-activity">Selecionar atividade</label>
          <select
            id="select-activity"
            className="input"
            value={current.slug}
            onChange={(e) => selectActivity(e.target.value)}
          >
            {activities.map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="form" style={{ gap: 16 }}>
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
      </div>
    </div>
  );
}