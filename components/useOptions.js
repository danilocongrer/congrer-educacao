'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

// Carrega uma lista simples (id + campo de rótulo) para preencher selects.
export default function useOptions(table, labelField = 'nome', extra = '') {
  const [options, setOptions] = useState([]);
  useEffect(() => {
    if (!table) return;
    const cols = ['id', labelField, extra].filter(Boolean).join(', ');
    supabase
      .from(table)
      .select(cols)
      .order(labelField)
      .then(({ data }) => setOptions(data || []));
  }, [table, labelField, extra]);
  return options;
}
