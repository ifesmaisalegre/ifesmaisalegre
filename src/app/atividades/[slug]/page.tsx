import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Hero } from '@/components/Hero';
import { PhotoPlaceholder } from '@/components/PhotoPlaceholder';
import { RegistrationForm } from '@/components/RegistrationForm';
import { getActivityBySlugFromDb } from '@/lib/queries';
import { resolveActivityDescription } from '@/lib/activityTexts';
import { extractActivityPhotos, type ActivityItem } from '@/components/ActivityCard';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const activity = await getActivityBySlugFromDb(slug);
  if (!activity) {
    return { title: 'Atividade não encontrada' };
  }
  const description = resolveActivityDescription({
    slug: activity.slug,
    name: activity.name,
    fallback: activity.description,
  });
  return {
    title: activity.name,
    description: description || `Detalhes da atividade ${activity.name}`,
  };
}

export default async function AtividadeDetalhePage({ params }: PageProps) {
  const { slug } = await params;
  const activity = await getActivityBySlugFromDb(slug);

  if (!activity) {
    notFound();
  }

  const description = resolveActivityDescription({
    slug: activity.slug,
    name: activity.name,
    fallback: activity.description,
  });

  const photos = extractActivityPhotos(activity as unknown as ActivityItem);
  const gallerySlots = photos.length > 0 ? photos : [null];
  const requiresRegistration =
    'requiresRegistration' in activity
      ? Boolean((activity as { requiresRegistration?: unknown }).requiresRegistration)
      : activity.signup !== 'nao';

  return (
    <main>
      <Hero
        eyebrow={activity.category || 'Atividade'}
        title={activity.name}
        subtitle={description || undefined}
      />

      <div
        className="container"
        style={{
          maxWidth: 1040,
          padding: '36px 16px 64px',
          display: 'flex',
          flexDirection: 'column',
          gap: 28,
        }}
      >
        <div>
          <Link href="/atividades" className="btn btn-ghost" style={{ fontSize: 13 }}>
            ← Voltar para todas as atividades
          </Link>
        </div>

        <section>
          <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 14px' }}>
            Fotos da atividade
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: 16,
            }}
          >
            {gallerySlots.map((photoSrc, idx) => (
              <figure
                key={`${idx}-${photoSrc ?? 'placeholder'}`}
                className="card"
                style={{ margin: 0, padding: 10, minWidth: 0 }}
              >
                <PhotoPlaceholder
                  src={photoSrc}
                  alt={`${activity.name} ${idx + 1}`}
                  tone={activity.tone || '#E6E9F8'}
                  height={200}
                />
                {idx === 0 && photoSrc && (
                  <figcaption className="hint" style={{ fontSize: 12, marginTop: 8 }}>
                    Foto de capa
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </section>

        <section className="card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 14px' }}>
            Informações gerais
          </h2>
          <dl
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 14,
              margin: 0,
            }}
          >
            <div>
              <dt className="hint" style={{ fontSize: 12, fontWeight: 600 }}>
                Responsável
              </dt>
              <dd style={{ margin: '4px 0 0', fontWeight: 600 }}>
                {activity.responsible || 'A definir'}
              </dd>
            </div>
            <div>
              <dt className="hint" style={{ fontSize: 12, fontWeight: 600 }}>
                Local
              </dt>
              <dd style={{ margin: '4px 0 0', fontWeight: 600 }}>
                {activity.place || 'A definir'}
              </dd>
            </div>
            <div>
              <dt className="hint" style={{ fontSize: 12, fontWeight: 600 }}>
                Horário
              </dt>
              <dd style={{ margin: '4px 0 0', fontWeight: 600 }}>
                {activity.start && activity.end
                  ? `${activity.start} às ${activity.end}`
                  : 'A confirmar'}
              </dd>
            </div>
            <div>
              <dt className="hint" style={{ fontSize: 12, fontWeight: 600 }}>
                Público / Vagas
              </dt>
              <dd style={{ margin: '4px 0 0', fontWeight: 600 }}>
                {activity.audience}
                {activity.spots ? ` · ${activity.spots} vagas` : ''}
              </dd>
            </div>
          </dl>
        </section>

        {requiresRegistration && (
          <section className="card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 12px' }}>
              Inscrição
            </h2>
            <RegistrationForm
              activitySlug={activity.slug}
              activityName={activity.name}
            />
          </section>
        )}
      </div>
    </main>
  );
}