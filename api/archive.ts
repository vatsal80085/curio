import type { IncomingMessage, ServerResponse } from 'node:http';
import { requireAuth } from './_lib/auth.js';
import { ensureSchema, getSql } from './_lib/db.js';

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  return text ? (JSON.parse(text) as Record<string, unknown>) : {};
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (!requireAuth(req, res)) return;
  res.setHeader('Content-Type', 'application/json');

  try {
    await ensureSchema();
    const sql = getSql();

    if (req.method === 'GET') {
      const [entriesRows, journalRows, collectionsRows, settingsRows] = await Promise.all([
        sql`SELECT data FROM curio_entries ORDER BY created_at DESC`,
        sql`SELECT data FROM curio_journal ORDER BY date DESC`,
        sql`SELECT data FROM curio_collections ORDER BY updated_at DESC`,
        sql`SELECT key, value FROM curio_settings`,
      ]);

      res.statusCode = 200;
      res.end(
        JSON.stringify({
          entries: entriesRows.map((r) => r.data),
          journal: journalRows.map((r) => r.data),
          collections: collectionsRows.map((r) => r.data),
          settings: settingsRows,
        })
      );
      return;
    }

    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }

    const body = await readJsonBody(req);
    const action = body.action as string;

    switch (action) {
      case 'upsertEntry': {
        const entry = body.entry as { id: string; createdAt: string; updatedAt: string };
        await sql`
          INSERT INTO curio_entries (id, data, created_at, updated_at)
          VALUES (${entry.id}, ${JSON.stringify(entry)}::jsonb, ${entry.createdAt}::timestamptz, ${entry.updatedAt}::timestamptz)
          ON CONFLICT (id) DO UPDATE SET
            data = EXCLUDED.data,
            updated_at = EXCLUDED.updated_at
        `;
        break;
      }

      case 'bulkUpsertEntries': {
        const entries = body.entries as Array<{ id: string; createdAt: string; updatedAt: string }>;
        for (const entry of entries) {
          await sql`
            INSERT INTO curio_entries (id, data, created_at, updated_at)
            VALUES (${entry.id}, ${JSON.stringify(entry)}::jsonb, ${entry.createdAt}::timestamptz, ${entry.updatedAt}::timestamptz)
            ON CONFLICT (id) DO UPDATE SET
              data = EXCLUDED.data,
              updated_at = EXCLUDED.updated_at
          `;
        }
        break;
      }

      case 'deleteEntry': {
        const id = body.id as string;
        await sql`DELETE FROM curio_entries WHERE id = ${id}`;
        break;
      }

      case 'upsertJournal': {
        const note = body.journal as { id: string; date: string; createdAt: string; updatedAt: string };
        await sql`
          INSERT INTO curio_journal (id, date, data, created_at, updated_at)
          VALUES (${note.id}, ${note.date}, ${JSON.stringify(note)}::jsonb, ${note.createdAt}::timestamptz, ${note.updatedAt}::timestamptz)
          ON CONFLICT (id) DO UPDATE SET
            date = EXCLUDED.date,
            data = EXCLUDED.data,
            updated_at = EXCLUDED.updated_at
        `;
        break;
      }

      case 'deleteJournal': {
        const id = body.id as string;
        await sql`DELETE FROM curio_journal WHERE id = ${id}`;
        break;
      }

      case 'upsertCollection': {
        const col = body.collection as { id: string; createdAt: string; updatedAt: string };
        await sql`
          INSERT INTO curio_collections (id, data, created_at, updated_at)
          VALUES (${col.id}, ${JSON.stringify(col)}::jsonb, ${col.createdAt}::timestamptz, ${col.updatedAt}::timestamptz)
          ON CONFLICT (id) DO UPDATE SET
            data = EXCLUDED.data,
            updated_at = EXCLUDED.updated_at
        `;
        break;
      }

      case 'deleteCollection': {
        const id = body.id as string;
        await sql`DELETE FROM curio_collections WHERE id = ${id}`;
        break;
      }

      case 'setSetting': {
        const key = body.key as string;
        const value = body.value as string;
        await sql`
          INSERT INTO curio_settings (key, value)
          VALUES (${key}, ${value})
          ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
        `;
        break;
      }

      case 'clearDemo': {
        await sql`DELETE FROM curio_entries WHERE (data->>'isDemo')::boolean IS TRUE`;
        await sql`DELETE FROM curio_journal WHERE (data->>'isDemo')::boolean IS TRUE`;
        await sql`DELETE FROM curio_collections WHERE (data->>'isDemo')::boolean IS TRUE`;
        await sql`
          INSERT INTO curio_settings (key, value)
          VALUES ('demoCleared', 'true')
          ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
        `;
        break;
      }

      case 'clearAll': {
        await sql`TRUNCATE curio_entries, curio_journal, curio_collections`;
        await sql`
          INSERT INTO curio_settings (key, value)
          VALUES ('demoCleared', 'true'), ('seeded', 'true')
          ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
        `;
        break;
      }

      default:
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'Unknown action' }));
        return;
    }

    res.statusCode = 200;
    res.end(JSON.stringify({ ok: true }));
  } catch (err) {
    console.error('Curio API error:', err);
    res.statusCode = 500;
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Internal server error',
      })
    );
  }
}
