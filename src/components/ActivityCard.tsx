import Link from 'next/link';
import { PhotoPlaceholder } from '@/components/PhotoPlaceholder';

export type ActivityItem = {
  id: number | string;
  slug: string;
  name: string;
  category?: string | null;
  tone?: string | null;
  requiresRegistration?: boolean;
  imageUrl?: string | null;
  photoUrl?: string | null;
  coverUrl?: string | null;
  photos?: Array<string | { url?: string | null }> | string | null;
  images?: Array<string | { url?: string | null }> | string | null;
};

export type ActivityCardData = ActivityItem;

export function extractActivityPhotos(activity: ActivityItem): string[] {
  const urls: string[] = [];

  const pushCandidate = (val: unknown) => {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed && !urls.includes(trimmed)) urls.push(trimmed);
    } else if (val && typeof val === 'object' && 'url' in val) {
      const rawUrl = (val as { url?: unknown }).url;
      if (typeof rawUrl === 'string' && rawUrl.trim() && !urls.includes(rawUrl.trim())) {
        urls.push(rawUrl.trim());
      }
    }
  };

  const parseList = (raw: unknown) => {
    if (Array.isArray(raw)) {
      raw.forEach(pushCandidate);
    } else if (typeof raw === 'string' && raw.trim()) {
      const trimmed = raw.trim();
      if (trimmed.startsWith('[')) {
        try {
          const parsed = JSON.parse(trimmed) as unknown[];
          if (Array.isArray(parsed)) parsed.forEach(pushCandidate);
        } catch {
          pushCandidate(trimmed);
        }
      } else {
        pushCandidate(trimmed);
      }
    }
  };

  pushCandidate(activity.imageUrl);
  pushCandidate(activity.photoUrl);
  pushCandidate(activity.coverUrl);
  parseList(activity.photos);
  parseList(activity.images);

  return urls;
}

export function ActivityCard({ activity }: { activity: ActivityItem }) {
  const photos = extractActivityPhotos(activity);
  const coverUrl = photos[0] ?? '';

  return (
    <Link
      href={`/atividades/${activity.slug}`}
      className="tile-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        width: '100%',
        borderRadius: 16,
        overflow: 'hidden',
        textDecoration: 'none',
      }}
    >
      <PhotoPlaceholder
        src={coverUrl}
        alt={activity.name}
        tone={activity.tone || '#E6E9F8'}
        height={170}
      />

      <div style={{ padding: '14px 16px 16px', minWidth: 0 }}>
        <div
          style={{
            fontWeight: 700,
            fontSize: 16,
            marginBottom: 8,
            overflowWrap: 'anywhere',
          }}
        >
          {activity.name}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {activity.category && (
            <span
              style={{
                fontSize: 12,
                padding: '3px 9px',
                borderRadius: 999,
                background: 'rgba(15, 107, 67, 0.1)',
                color: '#0F6B43',
                fontWeight: 600,
              }}
            >
              {activity.category}
            </span>
          )}
          {typeof activity.requiresRegistration === 'boolean' && (
            <span
              style={{
                fontSize: 12,
                padding: '3px 9px',
                borderRadius: 999,
                background: activity.requiresRegistration
                  ? 'rgba(249, 161, 0, 0.18)'
                  : 'rgba(15, 107, 67, 0.12)',
                color: 'var(--ink)',
                fontWeight: 600,
              }}
            >
              {activity.requiresRegistration ? 'Com inscrição' : 'Sem inscrição'}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}