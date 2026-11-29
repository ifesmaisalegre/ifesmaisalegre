import { NextResponse, type NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { db } from '@/prisma/db';
import { auth } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ormPublic = (db as unknown as { orm: { public: Record<string, any> } }).orm.public;

async function isDocenteAutorizado(): Promise<boolean> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    const email = session?.user?.email?.trim().toLowerCase() ?? '';
    if (!email) return false;

    const rows = await ormPublic.Docente?.all?.();
    if (!Array.isArray(rows)) return false;

    const docente = rows.find(
      (r: Record<string, unknown>) => String(r.email ?? '').trim().toLowerCase() === email
    ) as Record<string, unknown> | undefined;

    if (!docente) return false;
    if (typeof docente.active === 'boolean') return docente.active;
    if (typeof docente.ativo === 'boolean') return docente.ativo;
    return true;
  } catch {
    return false;
  }
}

function normalizarFotos(raw: unknown, fallbackUrl?: unknown): string[] {
  const urls: string[] = [];

  const adicionar = (valor: unknown) => {
    if (typeof valor === 'string') {
      const limpa = valor.trim();
      if (limpa && !urls.includes(limpa)) urls.push(limpa);
    } else if (valor && typeof valor === 'object' && 'url' in valor) {
      const u = (valor as { url?: unknown }).url;
      if (typeof u === 'string' && u.trim() && !urls.includes(u.trim())) {
        urls.push(u.trim());
      }
    }
  };

  if (Array.isArray(raw)) {
    raw.forEach(adicionar);
  } else if (typeof raw === 'string' && raw.trim()) {
    const t = raw.trim();
    if (t.startsWith('[')) {
      try {
        const parsed = JSON.parse(t) as unknown[];
        if (Array.isArray(parsed)) parsed.forEach(adicionar);
      } catch {
        adicionar(t);
      }
    } else {
      adicionar(t);
    }
  }

  adicionar(fallbackUrl);
  return urls;
}

export async function GET() {
  try {
    const rows = await ormPublic.Activity.all();
    return NextResponse.json({ atividades: Array.isArray(rows) ? rows : [] });
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Erro desconhecido';
    return NextResponse.json(
      { error: `Não foi possível carregar as atividades: ${detail}` },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const autorizado = await isDocenteAutorizado();
    if (!autorizado) {
      return NextResponse.json(
        { error: 'Sessão docente inválida ou sem permissão.' },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      id?: number | string;
      slug?: string;
      name?: string;
      category?: string;
      tone?: string;
      requiresRegistration?: boolean;
      photos?: unknown;
      images?: unknown;
      imageUrl?: string | null;
      coverUrl?: string | null;
    };

    const slug = String(body.slug ?? '').trim();
    const id = body.id;

    if (!slug && (id === undefined || id === null || String(id).trim() === '')) {
      return NextResponse.json(
        { error: 'Identificador da atividade em falta.' },
        { status: 400 }
      );
    }

    const fotosLista = normalizarFotos(
      body.photos ?? body.images,
      body.coverUrl ?? body.imageUrl
    );
    const capaUrl = fotosLista[0] ?? null;

    const allRows = await ormPublic.Activity.all();
    const list = Array.isArray(allRows) ? allRows : [];
    const target = list.find((r: Record<string, unknown>) =>
      slug ? String(r.slug ?? '') === slug : String(r.id ?? '') === String(id)
    ) as Record<string, unknown> | undefined;

    if (!target) {
      return NextResponse.json(
        { error: 'Atividade não encontrada no banco de dados.' },
        { status: 404 }
      );
    }

    const updatePayload: Record<string, unknown> = {
      photos: JSON.stringify(fotosLista),
      imageUrl: capaUrl,
    };

    if (typeof body.name === 'string' && body.name.trim()) {
      updatePayload.name = body.name.trim();
    }
    if (typeof body.category === 'string' && body.category.trim()) {
      updatePayload.category = body.category.trim();
    }
    if (typeof body.tone === 'string' && body.tone.trim()) {
      updatePayload.tone = body.tone.trim();
    }
    if (typeof body.requiresRegistration === 'boolean') {
      updatePayload.requiresRegistration = body.requiresRegistration;
    }

    if (typeof ormPublic.Activity.update === 'function') {
      await ormPublic.Activity.update({
        where: { id: target.id },
        data: updatePayload,
      });
    } else if (typeof ormPublic.Activity.upsert === 'function') {
      await ormPublic.Activity.upsert({
        where: { id: target.id },
        create: { ...target, ...updatePayload },
        update: updatePayload,
      });
    } else {
      throw new Error('Método de atualização não suportado em ormPublic.Activity.');
    }

    revalidatePath('/atividades');
    revalidatePath('/docente/atividades');
    revalidatePath('/');
    if (slug) {
      revalidatePath(`/atividades/${slug}`);
    }

    return NextResponse.json({
      ok: true,
      id: target.id,
      slug: target.slug,
      photos: fotosLista,
      imageUrl: capaUrl,
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Erro desconhecido';
    return NextResponse.json(
      { error: `Não foi possível guardar a atividade na base de dados: ${detail}` },
      { status: 500 }
    );
  }
}