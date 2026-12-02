import React, { useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, Clock, Phone, User } from 'lucide-react';
import { formatDatePt, getInitials } from '../constants.js';

export default function CollaboratorPerformanceChart({
  collaborators = [],
  activities = [],
  initialSelectedId = '',
  title = 'Desempenho por Colaborador',
  subtitle = 'Horas registadas, cumprimento de meta e evolução diária',
}) {
  const [selectedId, setSelectedId] = useState(
    initialSelectedId || (collaborators[0]?.id ? String(collaborators[0].id) : 'all')
  );

  // Build per-collaborator stats from the provided activities + collaborators
  const statsList = useMemo(() => {
    return collaborators.map((c) => {
      const cActs = activities.filter((a) => a.collaborator_id === c.id);
      const totalHours = cActs.reduce((s, a) => s + Number(a.hours || 0), 0);
      const completed = cActs.filter((a) => a.status === 'concluida').length;
      const inProgress = cActs.filter((a) => a.status === 'em_progresso').length;
      const review = cActs.filter((a) => a.status === 'em_revisao').length;
      const pending = cActs.filter((a) => a.status === 'pendente').length;
      const target = Number(c.weekly_target_hours || 40);
      const completionRate = cActs.length > 0 ? Math.round((completed / cActs.length) * 100) : 0;
      const targetPct = Math.min(100, Math.round((totalHours / Math.max(1, target)) * 100));

      return {
        ...c,
        activity_count: cActs.length,
        total_hours: totalHours,
        completed_count: completed,
        in_progress_count: inProgress,
        review_count: review,
        pending_count: pending,
        completion_rate: completionRate,
        target_pct: targetPct,
        acts: cActs,
      };
    });
  }, [collaborators, activities]);

  const effectiveSelectedId =
    selectedId !== 'all' && statsList.some((s) => String(s.id) === String(selectedId))
      ? String(selectedId)
      : statsList.length === 1
      ? String(statsList[0].id)
      : 'all';

  const selectedCollab = statsList.find((s) => String(s.id) === effectiveSelectedId) || null;

  // Daily series for selected collaborator
  const dailySeries = useMemo(() => {
    if (!selectedCollab) return [];
    const byDate = new Map();
    for (const a of selectedCollab.acts) {
      const prev = byDate.get(a.activity_date) || { date: a.activity_date, hours: 0, count: 0 };
      prev.hours += Number(a.hours || 0);
      prev.count += 1;
      byDate.set(a.activity_date, prev);
    }
    return Array.from(byDate.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);
  }, [selectedCollab]);

  // Category breakdown for selected collaborator
  const categoryBreakdown = useMemo(() => {
    if (!selectedCollab) return [];
    const byCat = new Map();
    for (const a of selectedCollab.acts) {
      const name = a.category_name || 'Sem categoria';
      const color = a.category_color || '#3E6AE1';
      const prev = byCat.get(name) || { name, color, hours: 0, count: 0 };
      prev.hours += Number(a.hours || 0);
      prev.count += 1;
      byCat.set(name, prev);
    }
    return Array.from(byCat.values()).sort((a, b) => b.hours - a.hours);
  }, [selectedCollab]);

  const maxDailyHours = Math.max(1, ...dailySeries.map((d) => d.hours));
  const maxTeamHours = Math.max(
    1,
    ...statsList.map((s) => Math.max(s.total_hours, Number(s.weekly_target_hours || 40)))
  );

  return (
    <div className="p-6 rounded-lg border border-[#e2e3e3] bg-white space-y-6">
      {/* Header + Collaborator Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-md bg-[#f4f4f4] text-[#171a20] shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#171a20]">{title}</h3>
            <p className="text-xs text-[#5c5e62]">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={effectiveSelectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="tesla-input !w-auto min-w-[210px] text-xs font-medium"
            aria-label="Seleccionar colaborador para gráfico de desempenho"
          >
            <option value="all">Comparativo Geral (Todos)</option>
            {statsList.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name} {c.phone ? `(${c.phone})` : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* INDIVIDUAL COLLABORATOR PERFORMANCE CHART */}
      {selectedCollab ? (
        <div className="space-y-6">
          {/* Profile & KPI Strip */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-[#f7f7f7] flex items-center gap-3">
              <span
                className="w-11 h-11 rounded-full text-sm font-semibold text-white flex items-center justify-center shrink-0"
                style={{ backgroundColor: selectedCollab.avatar_color || '#3E6AE1' }}
              >
                {getInitials(selectedCollab.name)}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#171a20] truncate">
                  {selectedCollab.name}
                </p>
                <p className="text-xs text-[#5c5e62] truncate">{selectedCollab.role}</p>
                <p className="text-[11px] text-[#5c5e62] flex items-center gap-1 mt-0.5">
                  <Phone className="w-3 h-3" />
                  {selectedCollab.phone || 'Sem número'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-lg border border-[#e2e3e3]">
              <div className="flex items-center justify-between text-xs text-[#5c5e62]">
                <span>Horas vs Meta</span>
                <Clock className="w-3.5 h-3.5" />
              </div>
              <p className="mt-1.5 text-2xl font-semibold text-[#171a20]">
                {selectedCollab.total_hours.toFixed(1)}h{' '}
                <span className="text-xs font-normal text-[#5c5e62]">
                  / {selectedCollab.weekly_target_hours}h
                </span>
              </p>
              <div className="mt-2 h-1.5 w-full bg-[#f4f4f4] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${selectedCollab.target_pct}%`,
                    backgroundColor: selectedCollab.avatar_color || '#3E6AE1',
                  }}
                />
              </div>
            </div>

            <div className="p-4 rounded-lg border border-[#e2e3e3] flex items-center justify-between">
              <div>
                <p className="text-xs text-[#5c5e62]">Taxa de Conclusão</p>
                <p className="mt-1.5 text-2xl font-semibold text-[#171a20]">
                  {selectedCollab.completion_rate}%
                </p>
                <p className="text-[11px] text-[#5c5e62]">
                  {selectedCollab.completed_count} de {selectedCollab.activity_count} concluídas
                </p>
              </div>
              {/* SVG Circular Gauge */}
              <svg width="54" height="54" viewBox="0 0 54 54" className="shrink-0">
                <circle
                  cx="27"
                  cy="27"
                  r="21"
                  fill="none"
                  stroke="#f4f4f4"
                  strokeWidth="6"
                />
                <circle
                  cx="27"
                  cy="27"
                  r="21"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={`${(selectedCollab.completion_rate / 100) * 131.9} 131.9`}
                  transform="rotate(-90 27 27)"
                />
              </svg>
            </div>

            <div className="p-4 rounded-lg border border-[#e2e3e3]">
              <div className="flex items-center justify-between text-xs text-[#5c5e62]">
                <span>Estado das Entregas</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
                <span className="text-emerald-700 font-medium">
                  Concluídas: {selectedCollab.completed_count}
                </span>
                <span className="text-[#3E6AE1] font-medium">
                  Em Curso: {selectedCollab.in_progress_count}
                </span>
                <span className="text-amber-700 font-medium">
                  Revisão: {selectedCollab.review_count}
                </span>
                <span className="text-[#5c5e62] font-medium">
                  Pendentes: {selectedCollab.pending_count}
                </span>
              </div>
            </div>
          </div>

          {/* Daily Hours SVG Chart + Category Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 p-4 rounded-lg bg-[#fafafa] border border-[#e2e3e3]">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-semibold text-[#171a20] uppercase tracking-wider">
                  Evolução Diária de Horas ({selectedCollab.name})
                </p>
                <span className="text-[11px] text-[#5c5e62]">
                  {dailySeries.length} dia(s) com registo
                </span>
              </div>

              {dailySeries.length > 0 ? (
                <div className="w-full overflow-x-auto">
                  <div className="min-w-[320px] flex items-end gap-4 h-44 pt-6 pb-2 px-2 border-b border-[#e2e3e3]">
                    {dailySeries.map((d) => {
                      const barPct = Math.max(12, Math.round((d.hours / maxDailyHours) * 100));
                      return (
                        <div
                          key={d.date}
                          className="flex-1 min-w-[54px] max-w-[96px] flex flex-col items-center justify-end h-full group"
                        >
                          <span className="text-[11px] font-semibold text-[#171a20] mb-1">
                            {d.hours.toFixed(1)}h
                          </span>
                          <div
                            className="w-full max-w-[44px] rounded-t transition-all duration-300 group-hover:opacity-90"
                            style={{
                              height: `${barPct}%`,
                              backgroundColor: selectedCollab.avatar_color || '#3E6AE1',
                            }}
                            title={`${formatDatePt(d.date)}: ${d.hours.toFixed(1)}h (${d.count} actividade(s))`}
                          />
                          <span className="mt-2 text-[11px] text-[#5c5e62] whitespace-nowrap">
                            {formatDatePt(d.date).slice(0, 5)}
                          </span>
                          <span className="text-[10px] text-[#8e9094]">
                            {d.count} act.
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="h-44 flex flex-col items-center justify-center text-xs text-[#5c5e62]">
                  <User className="w-6 h-6 mb-2 opacity-40" />
                  Sem actividades registadas neste período para {selectedCollab.name}.
                </div>
              )}
            </div>

            <div className="p-4 rounded-lg bg-[#fafafa] border border-[#e2e3e3] space-y-3">
              <p className="text-xs font-semibold text-[#171a20] uppercase tracking-wider">
                Esforço por Categoria
              </p>
              {categoryBreakdown.length > 0 ? (
                <div className="space-y-3">
                  {categoryBreakdown.map((cat) => {
                    const pct = Math.round(
                      (cat.hours / Math.max(0.1, selectedCollab.total_hours)) * 100
                    );
                    return (
                      <div key={cat.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#171a20] truncate">{cat.name}</span>
                          <span className="text-[#5c5e62] whitespace-nowrap">
                            {cat.hours.toFixed(1)}h ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full bg-[#e2e3e3] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, backgroundColor: cat.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[#5c5e62] py-8 text-center">Sem categorias registadas.</p>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* COMPARATIVE TEAM PERFORMANCE VIEW */
        <div className="space-y-4">
          {statsList.map((c) => {
            const hoursPct = Math.min(100, Math.round((c.total_hours / maxTeamHours) * 100));
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(String(c.id))}
                className="w-full text-left p-3.5 rounded-lg border border-[#e2e3e3] hover:border-[#3e6ae1]/50 hover:bg-[#fafafa] transition-colors cursor-pointer space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-7 h-7 rounded-full text-[10px] font-semibold text-white flex items-center justify-center shrink-0"
                      style={{ backgroundColor: c.avatar_color || '#3E6AE1' }}
                    >
                      {getInitials(c.name)}
                    </span>
                    <div>
                      <span className="font-semibold text-[#171a20]">{c.name}</span>
                      <span className="text-[#5c5e62] ml-2">
                        {c.role} {c.phone ? `• Nº ${c.phone}` : ''}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-emerald-700 font-medium">
                      {c.completion_rate}% concluídas
                    </span>
                    <span className="font-semibold text-[#171a20]">
                      {c.total_hours.toFixed(1)}h{' '}
                      <span className="font-normal text-[#5c5e62]">
                        / {c.weekly_target_hours}h ({c.activity_count} act.)
                      </span>
                    </span>
                  </div>
                </div>
                <div className="h-2.5 w-full bg-[#f4f4f4] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${hoursPct}%`,
                      backgroundColor: c.avatar_color || '#3E6AE1',
                    }}
                  />
                </div>
              </button>
            );
          })}
          {statsList.length === 0 && (
            <p className="text-sm text-[#5c5e62] py-6 text-center">
              Sem colaboradores registados.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
