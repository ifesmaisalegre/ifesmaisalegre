import { NextResponse, type NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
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

    const candidates = ['Docente', 'docente'];
    for (const table of candidates) {
      try {
        const res = await pool.query<Record<string, unknown>>(
          `SELECT * FROM "${table}" WHERE LOWER(email) = $1 LIMIT 1`,
          [email]
        );
        if (res.rows.length > 0) {
          const row = res.rows[0];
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

async function resolveActivityTable(): Promise<{
  table: string;
  columns: Set<string>;
}> {
  const candidates = ['Activity', 'activity', 'Atividade', 'atividade'];
  for (const name of candidates) {
    const res = await pool.query<{ column_name: string }>(
      `SELECT column_name
       FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = $1`,
      [name]
    );
    if (res.rows.length > 0) {
      return {
        table: name,
        columns: new Set(res.rows.map((r) => r.column_name)),
      };
    }
  }
  throw new Error('Tabela de atividades não encontrada no banco.');
}

async function ensurePhotoColumns(table: string, columns: Set<string>): Promise<string> {
  const imageCol =
    columns.has('image_url') && !columns.has('imageUrl') ? 'image_url' : 'imageUrl';

  if (!columns.has(imageCol)) {
    await pool.query(`ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS "${imageCol}" TEXT`);
    columns.add(imageCol);
  }

  if (!columns.has('photos')) {
    await pool.query(
      `ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS "photos" JSONB NOT NULL DEFAULT '[]'::jsonb`
    );
    columns.add('photos');
  }

  return imageCol;
}

function normalizePhotos(raw: unknown, fallbackUrl?: unknown): string[] {
  const urls: string[] = [];

  const pushUrl = (value: unknown) => {
    if (typeof value === 'string') {
      const clean = value.trim();
      if (clean && !urls.includes(clean)) urls.push(clean);
    } else if (value && typeof value === 'object' && 'url' in value) {
      const u = (value as { url?: unknown }).url;
      if (typeof u === 'string' && u.trim() && !urls.includes(u.trim())) {
        urls.push(u.trim());
      }
    }
  };

  if (Array.isArray(raw)) {
    raw.forEach(pushUrl);
  } else if (typeof raw === 'string' && raw.trim()) {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed) as unknown[];
        if (Array.isArray(parsed)) parsed.forEach(pushUrl);
      } catch {
        pushUrl(trimmed);
      }
    } else {
      pushUrl(trimmed);
    }
  }

  pushUrl(fallbackUrl);
  return urls;
}

export async function GET() {
  try {
    const { table, columns } = await resolveActivityTable();
    await ensurePhotoColumns(table, columns);
    const res = await pool.query(`SELECT * FROM "${table}" ORDER BY id ASC`);
    return NextResponse.json({ atividades: res.rows });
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
    const authorized = await isDocenteAutorizado();
    if (!authorized) {
      return NextResponse.json(
        { error: 'Sessão docente inválida ou sem permissão.' },
        { status: 401 }
      );
    }

    const { table, columns } = await resolveActivityTable();
    const imageCol = await ensurePhotoColumns(table, columns);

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
        { error: 'Identificador da atividade ausente.' },
        { status: 400 }
      );
    }

    const photosList = normalizePhotos(
      body.photos ?? body.images,
      body.coverUrl ?? body.imageUrl
    );
    const coverUrl = photosList[0] ?? null;

    const sets: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (typeof body.name === 'string' && body.name.trim() && columns.has('name')) {
      sets.push(`"name" = $${idx++}`);
      params.push(body.name.trim());
    }
    if (typeof body.category === 'string' && body.category.trim() && columns.has('category')) {
      sets.push(`"category" = $${idx++}`);
      params.push(body.category.trim());
    }
    if (typeof body.tone === 'string' && body.tone.trim() && columns.has('tone')) {
      sets.push(`"tone" = $${idx++}`);
      params.push(body.tone.trim());
    }
    if (typeof body.requiresRegistration === 'boolean') {
      if (columns.has('requiresRegistration')) {
        sets.push(`"requiresRegistration" = $${idx++}`);
        params.push(body.requiresRegistration);
      } else if (columns.has('requires_registration')) {
        sets.push(`"requires_registration" = $${idx++}`);
        params.push(body.requiresRegistration);
      }
    }

    sets.push(`"${imageCol}" = $${idx++}`);
    params.push(coverUrl);

    sets.push(`"photos" = $${idx++}::jsonb`);
    params.push(JSON.stringify(photosList));

    let whereSql = '';
    if (slug && columns.has('slug')) {
      whereSql = `WHERE "slug" = $${idx++}`;
      params.push(slug);
    } else {
      whereSql = `WHERE "id"::text = $${idx++}`;
      params.push(String(id));
    }

    const updated = await pool.query(
      `UPDATE "${table}" SET ${sets.join(', ')} ${whereSql} RETURNING *`,
      params
    );

    if (updated.rowCount === 0) {
      return NextResponse.json(
        { error: 'Atividade não encontrada no banco de dados.' },
        { status: 404 }
      );
    }

    revalidatePath('/atividades');
    revalidatePath('/docente/atividades');
    revalidatePath('/');
    if (slug) {
      revalidatePath(`/atividades/${slug}`);
    }

    return NextResponse.json({
      ok: true,
      atividade: updated.rows[0],
      photos: photosList,
      imageUrl: coverUrl,
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Erro desconhecido';
    return NextResponse.json(
      { error: `Não foi possível guardar a atividade na base de dados: ${detail}` },
      { status: 500 }
    );
  }
}