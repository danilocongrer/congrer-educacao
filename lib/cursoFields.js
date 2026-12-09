export const cursoFields = [
  { name: 'nome', label: 'Nome', required: true, wide: true },
  { name: 'tipo_curso_id', label: 'Tipo de curso', type: 'select', required: true, options: { table: 'edu_tipos_curso' } },
  { name: 'valor', label: 'Valor da inscrição (R$)', type: 'money', required: true },
  { name: 'data_inicio', label: 'Data de início', type: 'date', required: true },
  { name: 'data_fim', label: 'Data de fim', type: 'date', required: true },
  { name: 'local', label: 'Local', wide: true },
];
