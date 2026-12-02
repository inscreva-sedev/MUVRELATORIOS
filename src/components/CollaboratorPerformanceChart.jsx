import React, { useMemo, useState } from 'react';
import { BarChart3, User } from 'lucide-react';
import { formatDatePt, getInitials } from '../constants.js';

export default function CollaboratorPerformanceChart({
  collaborators = [],
  activities = [],
  initialSelectedId = '',
  title = 'Desempenho por Colaborador',
  subtitle = 'Horas, meta e evolução diária',
}) {
  const [selectedId, setSelectedId] = useState(
    initialSelectedId || (collaborators[0]?.id ? String(collaborators[0].id) : 'all')
  );

  const statsList = useMemo(() => {
    return collaborators.map((c) => {
      const cActs = activities.filter((a) => a.collaborator_id === c.id);
      const totalHours = cActs.reduce((s, a) => s + Number(a.hours || 0), 0);
      const completed = cActs.filter((a) => a.status === 'concluida').length;
      const target = Number(c.weekly_target_hours || 40);
      const completionRate = cActs.length > 0 ? Math.round((completed / cActs.length) * 100) : 0;

      return {
        ...c,
        activity_count: cActs.length,
        total_hours: totalHours,
        completed_count: completed,
        completion_rate: completionRate,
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

  const maxDailyHours = Math.max(1, ...dailySeries.map((d) => d.hours));
  const maxTeamHours = Math.max(
    1,
    ...statsList.map((s) => Math.max(s.total_hours, Number(s.weekly_target_hours || 40)))
  );

  return (
    <div className="p-5 sm:p-6 rounded-lg border border-[#e2e3e3] bg-white space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-4 h-4 text-[#3e6ae1]" />
          <div>
            <h3 className="text-sm font-semibold text-[#171a20]">{title}</h3>
            <p className="text-xs text-[#5c5e62]">{subtitle}</p>
          </div>
        </div>

        <select
          value={effectiveSelectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="tesla-input !w-auto min-w-[200px] text-xs font-medium"
          aria-label="Seleccionar colaborador para gráfico de desempenho"
        >
          <option value="all">Todos os Colaboradores</option>
          {statsList.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name} {c.phone ? `(${c.phone})` : ''}
            </option>
          ))}
        </select>
      </div>

      {selectedCollab ? (
        <div className="space-y-4">
          {/* Compact Collaborator Metric Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-lg bg-[#f7f7f7]">
            <div className="flex items-center gap-3">
              <span
                className="w-10 h-10 rounded-full text-xs font-semibold text-white flex items-center justify-center shrink-0"
                style={{ backgroundColor: selectedCollab.avatar_color || '#3E6AE1' }}
              >
                {getInitials(selectedCollab.name)}
              </span>
              <div>
                <p className="text-sm font-semibold text-[#171a20]">{selectedCollab.name}</p>
                <p className="text-xs text-[#5c5e62]">
                  {selectedCollab.role} • Nº {selectedCollab.phone || '—'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs">
              <div>
                <p className="text-[#5c5e62]">Horas / Meta</p>
                <p className="text-base font-semibold text-[#171a20]">
                  {selectedCollab.total_hours.toFixed(1)}h{' '}
                  <span className="text-xs font-normal text-[#5c5e62]">
                    / {selectedCollab.weekly_target_hours}h
                  </span>
                </p>
              </div>
              <div>
                <p className="text-[#5c5e62]">Actividades</p>
                <p className="text-base font-semibold text-[#171a20]">
                  {selectedCollab.activity_count}
                </p>
              </div>
              <div>
                <p className="text-[#5c5e62]">Conclusão</p>
                <p className="text-base font-semibold text-emerald-700">
                  {selectedCollab.completion_rate}%
                </p>
              </div>
            </div>
          </div>

          {/* Daily Hours Bar Chart */}
          {dailySeries.length > 0 ? (
            <div className="p-4 rounded-lg border border-[#e2e3e3]">
              <p className="text-xs font-medium text-[#5c5e62] mb-3">Horas por dia</p>
              <div className="w-full overflow-x-auto">
                <div className="min-w-[280px] flex items-end gap-4 h-36 pt-4 pb-1 px-2 border-b border-[#e2e3e3]">
                  {dailySeries.map((d) => {
                    const barPct = Math.max(14, Math.round((d.hours / maxDailyHours) * 100));
                    return (
                      <div
                        key={d.date}
                        className="flex-1 min-w-[52px] max-w-[84px] flex flex-col items-center justify-end h-full"
                      >
                        <span className="text-[11px] font-semibold text-[#171a20] mb-1">
                          {d.hours.toFixed(1)}h
                        </span>
                        <div
                          className="w-full max-w-[40px] rounded-t transition-all duration-300"
                          style={{
                            height: `${barPct}%`,
                            backgroundColor: selectedCollab.avatar_color || '#3E6AE1',
                          }}
                          title={`${formatDatePt(d.date)}: ${d.hours.toFixed(1)}h (${d.count} act.)`}
                        />
                        <span className="mt-1.5 text-[11px] text-[#5c5e62]">
                          {formatDatePt(d.date).slice(0, 5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-32 rounded-lg border border-dashed border-[#e2e3e3] flex flex-col items-center justify-center text-xs text-[#5c5e62]">
              <User className="w-5 h-5 mb-1.5 opacity-40" />
              Sem actividades registadas neste período.
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {statsList.map((c) => {
            const hoursPct = Math.min(100, Math.round((c.total_hours / maxTeamHours) * 100));
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(String(c.id))}
                className="w-full text-left p-3 rounded-lg border border-[#e2e3e3] hover:border-[#3e6ae1]/50 hover:bg-[#fafafa] transition-colors cursor-pointer space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#171a20]">
                    {c.name}{' '}
                    <span className="font-normal text-[#5c5e62]">
                      {c.phone ? `• Nº ${c.phone}` : ''}
                    </span>
                  </span>
                  <span className="font-semibold text-[#171a20]">
                    {c.total_hours.toFixed(1)}h / {c.weekly_target_hours}h •{' '}
                    <span className="text-emerald-700">{c.completion_rate}%</span>
                  </span>
                </div>
                <div className="h-2 w-full bg-[#f4f4f4] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${hoursPct}%`,
                      backgroundColor: c.avatar_color || '#3E6AE1',
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
