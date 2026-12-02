export const ACTIVITY_STATUS_META = {
  concluida: {
    label: 'Concluída',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    dot: 'bg-emerald-500',
    border: 'border-emerald-200',
  },
  em_progresso: {
    label: 'Em Progresso',
    bg: 'bg-blue-50',
    text: 'text-[#3E6AE1]',
    dot: 'bg-[#3E6AE1]',
    border: 'border-blue-200',
  },
  em_revisao: {
    label: 'Em Revisão',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    dot: 'bg-amber-500',
    border: 'border-amber-200',
  },
  pendente: {
    label: 'Pendente',
    bg: 'bg-zinc-100',
    text: 'text-zinc-700',
    dot: 'bg-zinc-500',
    border: 'border-zinc-200',
  },
  adiada: {
    label: 'Adiada',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    dot: 'bg-rose-500',
    border: 'border-rose-200',
  },
};

export const PRIORITY_META = {
  baixa: { label: 'Baixa', color: 'text-zinc-500 bg-zinc-100' },
  normal: { label: 'Normal', color: 'text-slate-700 bg-slate-100' },
  alta: { label: 'Alta', color: 'text-amber-800 bg-amber-100' },
  critica: { label: 'Crítica', color: 'text-red-700 bg-red-100' },
};

export const COLLABORATOR_STATUS_META = {
  ativo: { label: 'Ativo', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  ferias: { label: 'Férias', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  inativo: { label: 'Inativo', color: 'bg-zinc-100 text-zinc-600 border-zinc-200' },
};

export const PROJECT_STATUS_META = {
  ativo: { label: 'Ativo', color: 'bg-emerald-50 text-emerald-700' },
  planeado: { label: 'Planeado', color: 'bg-blue-50 text-[#3E6AE1]' },
  pausado: { label: 'Pausado', color: 'bg-amber-50 text-amber-700' },
  concluido: { label: 'Concluído', color: 'bg-zinc-100 text-zinc-700' },
};

export const PAYMENT_STATUS_META = {
  pago: {
    label: 'Pago',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
  },
  em_atraso: {
    label: 'Em Atraso',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
  },
  pendente: {
    label: 'Pendente',
    bg: 'bg-zinc-100',
    text: 'text-zinc-700',
    border: 'border-zinc-200',
  },
  parcial: {
    label: 'Parcial',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
  },
};

export const AVATAR_PALETTE = [
  '#3E6AE1',
  '#171A20',
  '#0D9488',
  '#2563EB',
  '#4F46E5',
  '#B45309',
  '#0F766E',
  '#64748B',
];

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function formatDatePt(isoDate) {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function downloadCsv(filename, rows, headers) {
  const escapeCell = (val) => {
    const str = String(val ?? '');
    if (/[";,\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(';'), ...rows.map((r) => r.map(escapeCell).join(';'))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
