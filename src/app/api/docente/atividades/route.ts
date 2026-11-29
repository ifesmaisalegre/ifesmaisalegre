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

    const docenteTables = ['Docente', 'docente'];
    for (const tbl of docenteTables) {
      try {
        const res = await pool.query<{ active?: boolean | null }>(
          `SELECT * FROM "${tbl}" WHERE LOWER(email) = $1 LIMIT 1`,
          [email]
        );
        if (res.rows.length > 0) {
          const row = res.rows[0] as Record<string, unknown>;
          if (typeof row.active === 'boolean') return row.active;
          if (typeof row.ativo === 'boolean') return row.ativo;
          return true;
        }
      } catch {
        // tenta próximo nome de tabela
      }
    }
    return false;
  } catch {
    return false;
  }
}

async function resolverTabelaAtividades(): Promise<{
  tableName: string;
  columns: Set<string>;
}> {
  const candidates = ['Atividade', 'atividade', 'Activity', 'activity'];

  for (const name of candidates) {
    const res = await pool.query<{ column_name: string }>(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = $1`,
      [name]
    );
    if (res.rows.length > 0) {
      return {
        tableName: name,
        columns: new Set(res.rows.map((r) => r.column_name)),
      };
    }
  }

  throw new Error('Tabela de atividades não encontrada no schema public.');
}

async function garantirColunasFotos(tableName: string, columns: Set<string>) {
  const imageCol = columns.has('image_url') && !columns.has('imageUrl')
    ? 'image_url'
    : 'imageUrl';

  if (!columns.has(imageCol)) {
    await pool.query(
      `ALTER TABLE "${tableName}" ADD COLUMN IF NOT EXISTS "${imageCol}" TEXT`
    );
    columns.add(imageCol);
  }

  if (!columns.has('photos')) {
    await pool.query(
      `ALTER TABLE "${tableName}" ADD COLUMN IF NOT EXISTS "photos" JSONB NOT NULL DEFAULT '[]'::jsonb`
    );
    columns.add('photos');
  }

  return imageCol;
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
    const { tableName, columns } = await resolverTabelaAtividades();
    await garantirColunasFotos(tableName, columns);
    const res = await pool.query(`SELECT * FROM "${tableName}" ORDER BY id ASC`);
    return NextResponse.json({ atividades: res.rows });
  } catch (err) {
    console.error('Erro GET /api/docente/atividades:', err);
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

    const { tableName, columns } = await resolverTabelaAtividades();
    const imageCol = await garantirColunasFotos(tableName, columns);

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
      const nameCol = columns.has('name') ? 'name' : columns.has('nome') ? 'nome' : null;
      if (nameCol) {
        sets.push(`"${nameCol}" = $${idx++}`);
        params.push(body.name.trim());
      }
    }

    if (typeof body.category === 'string' && body.category.trim()) {
      const catCol = columns.has('category')
        ? 'category'
        : columns.has('categoria')
          ? 'categoria'
          : null;
      if (catCol) {
        sets.push(`"${catCol}" = $${idx++}`);
        params.push(body.category.trim());
      }
    }

    if (typeof body.tone === 'string' && body.tone.trim()) {
      const toneCol = columns.has('tone') ? 'tone' : columns.has('cor') ? 'cor' : null;
      if (toneCol) {
        sets.push(`"${toneCol}" = $${idx++}`);
        params.push(body.tone.trim());
      }
    }

    if (typeof body.requiresRegistration === 'boolean') {
      const reqCol = columns.has('requiresRegistration')
        ? 'requiresRegistration'
        : columns.has('requires_registration')
          ? 'requires_registration'
          : null;
      if (reqCol) {
        sets.push(`"${reqCol}" = $${idx++}`);
        params.push(body.requiresRegistration);
      }
    }

    sets.push(`"${imageCol}" = $${idx++}`);
    params.push(capaUrl);

    sets.push(`"photos" = $${idx++}::jsonb`);
    params.push(JSON.stringify(fotosLista));

    let whereClause = '';
    if (slug && columns.has('slug')) {
      whereClause = `WHERE "slug" = $${idx++}`;
      params.push(slug);
    } else {
      whereClause = `WHERE "id"::text = $${idx++}`;
      params.push(String(id));
    }

    const query = `
      UPDATE "${tableName}"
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
    const detail = err instanceof Error ? err.message : 'Erro desconhecido';
    return NextResponse.json(
      { error: `Não foi possível guardar a atividade na base de dados: ${detail}` },
      { status: 500 }
    );
  }
}