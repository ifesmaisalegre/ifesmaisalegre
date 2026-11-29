import { NextResponse, type NextRequest } from 'next/server';
import { headers } from 'next/headers';
import { Pool } from 'pg';
import { auth } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function isDocenteAutorizado(): Promise<boolean> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    const email = session?.user?.email?.trim().toLowerCase() ?? '';
    if (!email) return false;

    const res = await pool.query<{ active: boolean }>(
      `SELECT active FROM "Docente" WHERE LOWER(email) = $1 LIMIT 1`,
      [email]
    );
    return res.rows.length > 0 && Boolean(res.rows[0].active);
  } catch {
    return false;
  }
}

async function garantirColunasFotos() {
  await pool.query(`
    ALTER TABLE "Atividade"
    ADD COLUMN IF NOT EXISTS "imageUrl" TEXT,
    ADD COLUMN IF NOT EXISTS "photos" JSONB NOT NULL DEFAULT '[]'::jsonb;
  `);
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
    await garantirColunasFotos();
    const res = await pool.query(
      `SELECT * FROM "Atividade" ORDER BY id ASC`
    );
    return NextResponse.json({ atividades: res.rows });
  } catch (err) {
    console.error('Erro GET /api/docente/atividades:', err);
    return NextResponse.json(
      { error: 'Não foi possível carregar as atividades.' },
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

    await garantirColunasFotos();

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

    const sets: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (typeof body.name === 'string' && body.name.trim()) {
      sets.push(`name = $${idx++}`);
      params.push(body.name.trim());
    }
    if (typeof body.category === 'string' && body.category.trim()) {
      sets.push(`category = $${idx++}`);
      params.push(body.category.trim());
    }
    if (typeof body.tone === 'string' && body.tone.trim()) {
      sets.push(`tone = $${idx++}`);
      params.push(body.tone.trim());
    }
    if (typeof body.requiresRegistration === 'boolean') {
      sets.push(`"requiresRegistration" = $${idx++}`);
      params.push(body.requiresRegistration);
    }

    sets.push(`"imageUrl" = $${idx++}`);
    params.push(capaUrl);

    sets.push(`"photos" = $${idx++}::jsonb`);
    params.push(JSON.stringify(fotosLista));

    let whereClause = '';
    if (slug) {
      whereClause = `WHERE slug = $${idx++}`;
      params.push(slug);
    } else {
      whereClause = `WHERE id = $${idx++}`;
      params.push(id);
    }

    const query = `
      UPDATE "Atividade"
      SET ${sets.join(', ')}
      ${whereClause}
      RETURNING *
    `;

    const updated = await pool.query(query, params);

    if (updated.rowCount === 0) {
      return NextResponse.json(
        { error: 'Atividade não encontrada na base de dados.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      atividade: updated.rows[0],
      photos: fotosLista,
      imageUrl: capaUrl,
    });
  } catch (err) {
    console.error('Erro PATCH /api/docente/atividades:', err);
    return NextResponse.json(
      { error: 'Não foi possível guardar a atividade na base de dados.' },
      { status: 500 }
    );
  }
}