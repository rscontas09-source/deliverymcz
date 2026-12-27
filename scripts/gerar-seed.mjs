// Junta a estrutura e o catálogo em supabase/schema.sql
import { readFileSync, writeFileSync } from 'node:fs'
import { PRODUTOS, BAIRROS, BANNERS } from '../src/data/catalogo.js'

const s = (v) => `'${String(v).replace(/'/g, "''")}'`
const val = (v, k) =>
  v === null || v === undefined ? 'null'
  : k === 'arte' ? `${s(JSON.stringify(v))}::jsonb`
  : Array.isArray(v) ? `array[${v.map(s).join(',')}]::text[]`
  : typeof v === 'string' ? s(v) : String(v)
const insere = (tabela, linhas) => {
  const cols = Object.keys(linhas[0])
  return `insert into public.${tabela} (${cols.join(', ')}) values\n` +
    linhas.map((l) => `  (${cols.map((c) => val(l[c], c)).join(', ')})`).join(',\n') + '\non conflict (id) do nothing;\n'
}
const raiz = new URL('../supabase/', import.meta.url)
writeFileSync(new URL('schema.sql', raiz), [
  readFileSync(new URL('_estrutura.sql', raiz), 'utf8'),
  '-- ---------- Dados iniciais (não sobrescrevem o que você já editou) ----------',
  insere('bairros_taxas', BAIRROS), insere('produtos', PRODUTOS), insere('banners', BANNERS),
].join('\n'))
console.log('supabase/schema.sql gerado')
