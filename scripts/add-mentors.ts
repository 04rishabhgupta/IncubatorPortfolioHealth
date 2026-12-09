/* Adds the mentors from src/data/seed/mentors.ts to Supabase without re-seeding anything else.
   Safe to run more than once: rows are upserted by a fixed id.
   Run: npx tsx scripts/add-mentors.ts */
import { createClient } from '@supabase/supabase-js';
import { v5 as uuidv5 } from 'uuid';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { mentors } from '../src/data/seed/mentors';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const NAMESPACE = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';
const uuidFor = (entity: string, rawId: string) => uuidv5(`${entity}:${rawId}`, NAMESPACE);

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
    process.exit(1);
  }
  const supabase = createClient(url, key, { auth: { persistSession: false } });

  const rows = mentors.map((m) => ({
    id: uuidFor('mentor', m.id),
    name: m.name,
    title: m.title,
    phone: m.phone ?? null,
    linkedin: m.linkedin ?? null,
    sectors: m.sectors,
    expertise: m.expertise,
    stages: m.stages,
    geography: m.geography,
    availability: m.availability,
    max_active_matches: m.maxActiveMatches,
    bio: m.bio,
    active: m.active,
  }));

  const { error } = await supabase.from('mentors').upsert(rows, { onConflict: 'id' });
  if (error) {
    console.error('Failed to add mentors:', error.message);
    process.exit(1);
  }
  const { count } = await supabase.from('mentors').select('*', { count: 'exact', head: true });
  console.log(`Added/updated ${rows.length} mentors. Mentors in database: ${count}`);
}

main();
