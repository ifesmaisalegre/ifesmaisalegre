'use client';

import { useMemo, useState } from 'react';
import { ActivityCard, type ActivityItem } from '@/components/ActivityCard';

export function ActivitiesGrid({ activities }: { activities: ActivityItem[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');

  const categories = useMemo(() => {
    const set = new Set<string>(['Todas']);
    for (const act of activities) {
      if (act.category && act.category.trim()) {
        set.add(act.category.trim());
      }
    }
    return Array.from(set);
  }, [activities]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'Todas') return activities;
    return activities.filter(
      (a) => (a.category ?? '').trim().toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [activities, selectedCategory]);

  return (
    <div className="container" style={{ padding: '32px 16px 64px', maxWidth: 1160 }}>
      <div
        role="group"
        aria-label="Filtrar atividades por categoria"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 28,
        }}
      >
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={active ? 'btn' : 'btn btn-outline'}
              style={{
                borderRadius: 999,
                padding: '8px 16px',
                fontSize: 14,
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <p className="hint">Nenhuma atividade encontrada nesta categoria.</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: 20,
          }}
        >
          {filtered.map((activity) => (
            <ActivityCard key={activity.id} activity={activity} />
          ))}
        </div>
      )}
    </div>
  );
}