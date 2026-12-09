'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

// Valores já usados numa coluna (ex.: profissões e empresas dos alunos), sem repetição,
// para sugerir no preenchimento e manter a mesma grafia entre cadastros.
const cache = {};

export default function useDistinct(table, column) {
  const key = table && column ? `${table}.${column}` : null;
  const [values, setValues] = useState(key && cache[key] ? cache[key] : []);

  useEffect(() => {
    if (!key) return;
    let ativo = true;
    supabase
      .from(table)
      .select(column)
      .not(column, 'is', null)
      .order(column)
      .limit(5000)
      .then(({ data }) => {
        const vistos = new Map();
        for (const row of data || []) {
          const v = String(row[column] || '').trim();
          const k = v.toLocaleLowerCase('pt-BR');
          if (v && !vistos.has(k)) vistos.set(k, v);
        }
        const lista = [...vistos.values()].sort((a, b) => a.localeCompare(b, 'pt-BR'));
        cache[key] = lista;
        if (ativo) setValues(lista);
      });
    return () => {
      ativo = false;
    };
  }, [key, table, column]);

  return values;
}
