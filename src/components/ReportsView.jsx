import React, { useMemo, useState } from 'react';
import { Printer, Download, FileJson } from 'lucide-react';
import { ACTIVITY_STATUS_META, downloadCsv, formatDatePt } from '../constants.js';

export default function ReportsView({
  activities = [],
  collaborators = [],
  departments = [],
  projects = [],
  settings = {},
  onExportBackupJson,
}) {
  const [collabFilter, setCollabFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [projFilter, setProjFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const filtered = useMemo(() => {
    return activities.filter((a) => {
      if (collabFilter && String(a.collaborator_id) !== collabFilter) return false;
      if (projFilter && String(a.project_id || '') !== projFilter) return false;
      if (statusFilter && a.status !== statusFilter) return false;
      if (monthFilter) {
        if (!a.activity_date?.startsWith(monthFilter)) return false;
      } else {
        if (dateFrom && a.activity_date < dateFrom) return false;
        if (dateTo && a.activity_date > dateTo) return false;
      }
      if (deptFilter) {
        const col = collaborators.find((c) => c.id === a.collaborator_id);
        if (!col || String(col.department_id || '') !== deptFilter) return false;
      }
      return true;
    });
  }, [activities, collaborators, collabFilter, deptFilter, projFilter, statusFilter, monthFilter, dateFrom, dateTo]);

  const summary = useMemo(() => {
    const totalHours = filtered.reduce((sum, a) => sum + Number(a.hours || 0), 0);
    const completed = filtered.filter((a) => a.status === 'concluida').length;
    const byCollabMap = new Map();
    const byProjectMap = new Map();

    for (const a of filtered) {
      const cKey = a.collaborator_name || 'Desconhecido';
      const cEntry = byCollabMap.get(cKey) || { name: cKey, count: 0, hours: 0, completed: 0 };
      cEntry.count += 1;
      cEntry.hours += Number(a.hours || 0);
      if (a.status === 'concluida') cEntry.completed += 1;
      byCollabMap.set(cKey, cEntry);

      const pKey = a.project_name ? `${a.project_code} — ${a.project_name}` : 'Sem projecto';
      const pEntry = byProjectMap.get(pKey) || { name: pKey, count: 0, hours: 0 };
      pEntry.count += 1;
      pEntry.hours += Number(a.hours || 0);
      byProjectMap.set(pKey, pEntry);
    }

    return {
      totalActivities: filtered.length,
      totalHours,
      completed,
      completionRate: filtered.length > 0 ? Math.round((completed / filtered.length) * 100) : 0,
      byCollab: Array.from(byCollabMap.values()).sort((x, y) => y.hours - x.hours),
      byProject: Array.from(byProjectMap.values()).sort((x, y) => y.hours - x.hours),
    };
  }, [filtered]);

  const handleExportCsv = () => {
    const headers = [
      'Data',
      'Colaborador',
      'Departamento',
      'Projecto',
      'Categoria',
      'Actividade',
      'Entregável',
      'Horas',
      'Estado',
    ];
    const rows = filtered.map((a) => [
      a.activity_date,
      a.collaborator_name,
      a.department_name || '',
      a.project_name || '',
      a.category_name || '',
      a.title,
      a.deliverable || '',
      a.hours,
      ACTIVITY_STATUS_META[a.status]?.label || a.status,
    ]);
    downloadCsv(`relatorio-executivo-${new Date().toISOString().slice(0, 10)}.csv`, rows, headers);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-8 pb-28 space-y-6">
      {/* Top Toolbar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-[#171a20] tracking-tight">
            Relatórios Executivos
          </h1>
          <p className="text-sm text-[#5c5e62] mt-1">
            Consolidado por colaborador, projecto e período com exportação PDF / CSV
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onExportBackupJson}
            className="px-4 py-2 text-xs font-medium tesla-btn-ghost inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5" />
            JSON
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-4 py-2 text-xs font-medium tesla-btn-ghost inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-5 py-2 text-xs font-medium tesla-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir / Guardar PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="no-print p-4 rounded-lg border border-[#e2e3e3] bg-white grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
        <input
          type="month"
          value={monthFilter}
          onChange={(e) => {
            setMonthFilter(e.target.value);
            if (e.target.value) {
              setDateFrom('');
              setDateTo('');
            }
          }}
          className="tesla-input"
          title="Filtrar relatório por mês"
          aria-label="Filtrar relatório por mês"
        />

        <select
          value={collabFilter}
          onChange={(e) => setCollabFilter(e.target.value)}
          className="tesla-input"
        >
          <option value="">Todos colaboradores</option>
          {collaborators.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="tesla-input"
        >
          <option value="">Todos departamentos</option>
          {departments.map((d) => (
            <option key={d.id} value={String(d.id)}>
              {d.name}
            </option>
          ))}
        </select>

        <select
          value={projFilter}
          onChange={(e) => setProjFilter(e.target.value)}
          className="tesla-input"
        >
          <option value="">Todos projectos</option>
          {projects.map((p) => (
            <option key={p.id} value={String(p.id)}>
              {p.code} — {p.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="tesla-input"
        >
          <option value="">Todos estados</option>
          <option value="concluida">Concluída</option>
          <option value="em_progresso">Em Progresso</option>
          <option value="em_revisao">Em Revisão</option>
          <option value="pendente">Pendente</option>
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setMonthFilter('');
          }}
          className="tesla-input"
          title="Data inicial"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setMonthFilter('');
          }}
          className="tesla-input"
          title="Data final"
        />
      </div>

      {/* Printable Report Sheet */}
      <div className="print-area rounded-lg border border-[#e2e3e3] bg-white p-6 sm:p-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#e2e3e3]">
          <div className="flex items-center gap-4">
            <img src="/logo_muv.png" alt="Logo MUV" className="h-10 w-auto object-contain" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#5c5e62]">
                {settings.company_name || 'MUV'} • Relatório Oficial
              </p>
              <h2 className="mt-1 text-2xl font-semibold text-[#171a20] tracking-tight">
                {settings.portal_subtitle || 'Sistema de Relatório de Actividades'}
              </h2>
            </div>
          </div>
          <div className="text-xs text-[#5c5e62] sm:text-right">
            <p>Emitido em: {new Date().toLocaleDateString('pt-PT')}</p>
            <p>
              {monthFilter
                ? `Mês: ${monthFilter}`
                : `Intervalo: ${dateFrom ? formatDatePt(dateFrom) : 'Início'} — ${
                    dateTo ? formatDatePt(dateTo) : 'Actualidade'
                  }`}
            </p>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded bg-[#f7f7f7]">
            <p className="text-xs text-[#5c5e62]">Actividades</p>
            <p className="mt-1 text-2xl font-semibold text-[#171a20]">{summary.totalActivities}</p>
          </div>
          <div className="p-4 rounded bg-[#f7f7f7]">
            <p className="text-xs text-[#5c5e62]">Horas Totais</p>
            <p className="mt-1 text-2xl font-semibold text-[#171a20]">
              {summary.totalHours.toFixed(1)}h
            </p>
          </div>
          <div className="p-4 rounded bg-[#f7f7f7]">
            <p className="text-xs text-[#5c5e62]">Concluídas</p>
            <p className="mt-1 text-2xl font-semibold text-[#171a20]">{summary.completed}</p>
          </div>
          <div className="p-4 rounded bg-[#f7f7f7]">
            <p className="text-xs text-[#5c5e62]">Taxa de Conclusão</p>
            <p className="mt-1 text-2xl font-semibold text-[#171a20]">{summary.completionRate}%</p>
          </div>
        </div>

        {/* Breakdowns */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h3 className="text-sm font-semibold text-[#171a20] uppercase tracking-wider mb-3">
              Resumo por Colaborador
            </h3>
            <div className="border border-[#e2e3e3] rounded overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f7f7f7] text-[#5c5e62] uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Colaborador</th>
                    <th className="px-4 py-2.5 text-right">Registos</th>
                    <th className="px-4 py-2.5 text-right">Concluídas</th>
                    <th className="px-4 py-2.5 text-right">Horas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2e3e3]">
                  {summary.byCollab.map((row) => (
                    <tr key={row.name}>
                      <td className="px-4 py-2.5 font-medium text-[#171a20]">{row.name}</td>
                      <td className="px-4 py-2.5 text-right">{row.count}</td>
                      <td className="px-4 py-2.5 text-right">{row.completed}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">
                        {row.hours.toFixed(1)}h
                      </td>
                    </tr>
                  ))}
                  {summary.byCollab.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-4 text-center text-[#5c5e62]">
                        Sem registos
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#171a20] uppercase tracking-wider mb-3">
              Resumo por Projecto
            </h3>
            <div className="border border-[#e2e3e3] rounded overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f7f7f7] text-[#5c5e62] uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Projecto</th>
                    <th className="px-4 py-2.5 text-right">Registos</th>
                    <th className="px-4 py-2.5 text-right">Horas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e2e3e3]">
                  {summary.byProject.map((row) => (
                    <tr key={row.name}>
                      <td className="px-4 py-2.5 font-medium text-[#171a20]">{row.name}</td>
                      <td className="px-4 py-2.5 text-right">{row.count}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">
                        {row.hours.toFixed(1)}h
                      </td>
                    </tr>
                  ))}
                  {summary.byProject.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-4 text-center text-[#5c5e62]">
                        Sem registos
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Detailed Ledger */}
        <div>
          <h3 className="text-sm font-semibold text-[#171a20] uppercase tracking-wider mb-3">
            Registo Detalhado de Actividades
          </h3>
          <div className="border border-[#e2e3e3] rounded overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f7f7f7] text-[#5c5e62] uppercase">
                <tr>
                  <th className="px-4 py-2.5">Data</th>
                  <th className="px-4 py-2.5">Colaborador</th>
                  <th className="px-4 py-2.5">Actividade</th>
                  <th className="px-4 py-2.5">Projecto</th>
                  <th className="px-4 py-2.5">Estado</th>
                  <th className="px-4 py-2.5 text-right">Horas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e3e3]">
                {filtered.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap">{formatDatePt(a.activity_date)}</td>
                    <td className="px-4 py-2.5 font-medium whitespace-nowrap">{a.collaborator_name}</td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-[#171a20]">{a.title}</p>
                      {a.deliverable && <p className="text-[#5c5e62]">{a.deliverable}</p>}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{a.project_code || '—'}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {ACTIVITY_STATUS_META[a.status]?.label || a.status}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold whitespace-nowrap">
                      {Number(a.hours).toFixed(1)}h
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <p className="pt-4 border-t border-[#e2e3e3] text-[11px] text-[#5c5e62]">
          {settings.report_footer_note}
        </p>
      </div>
    </div>
  );
}
