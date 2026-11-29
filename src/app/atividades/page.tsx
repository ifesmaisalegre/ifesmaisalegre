import type { Metadata } from 'next';
import { Hero } from '@/components/Hero';
import { ActivitiesGrid } from '@/components/ActivitiesGrid';
import type { ActivityItem } from '@/components/ActivityCard';
import { getActivitiesFromDb } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Todas as atividades',
  description: 'Conheça as atividades ofertadas pelo campus!',
};

export default async function AtividadesPage() {
  const activities = (await getActivitiesFromDb()) as ActivityItem[];

  return (
    <main>
      <Hero
        title="Todas as atividades"
        subtitle="Conheça as atividades ofertadas pelo campus!"
      />
      <ActivitiesGrid activities={activities} />
    </main>
  );
}