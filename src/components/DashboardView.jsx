import React from 'react';
import { Clock, CheckCircle2, Activity, Pencil, RefreshCw } from 'lucide-react';
import { ACTIVITY_STATUS_META, formatDatePt, getInitials } from '../constants.js';
import CollaboratorPerformanceChart from './CollaboratorPerformanceChart.jsx';

export default function DashboardView({
  dashboard,
  recentActivities = [],
  settings = {},
  period,
  month = '',
  onChangePeriod,
  onChangeMonth,
  onRefresh,
  onNewActivity,
  onEditActivity,
  onQuickStatusChange,
  onNavigate,
}) {
  const totals = dashboard?.totals || {};
  const byCollaborator = dashboard?.by_collaborator || [];

  const periodActivities = month
    ? recentActivities.filter((a) => a.activity_date?.startsWith(month))
    : recentActivities;

  return (
    <div className="pb-16">
      {/* Clean Hero Banner */}
      <section className="relative w-full h-[320px] sm:h-[360px] overflow-hidden bg-[#0b1220]">
        <img
          src="/hero-muv.svg"
          alt="Relatório de Actividades MUV"
          className="absolute inset-0 w-full h-full object-cover"
        />

        <div className="relative z-10 h-full max-w-[1200px] mx-auto px-6 flex flex-col items-center justify-center text-center">
          <h1 className="text-3xl sm:text-[46px] font-semibold text-white tracking-tight leading-tight">
            {settings.hero_title || 'Relatório de Actividades'}
          </h1>
          <p className="mt-2 max-w-lg text-sm sm:text-base text-white/85">
            {Number(totals.total_hours || 0).toFixed(1)}h registadas •{' '}
            {totals.total_activities || 0} actividades • {totals.active_collaborators || 0}{' '}
            colaborador(es)
          </p>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={onNewActivity}
              className="w-full sm:w-[200px] py-2.5 px-6 text-sm tesla-btn-primary shadow-md cursor-pointer"
            >
              Nova Actividade
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="w-full sm:w-[200px] py-2.5 px-6 text-sm tesla-btn-white shadow-md cursor-pointer"
            >
              Ver Relatórios
            </button>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-[1200px] px-4 sm:px-8 mt-8 space-y-6">
        {/* Filter Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[#171a20] tracking-tight">Resumo</h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-[#f4f4f4] px-2.5 py-1 rounded-md">
              <span className="text-xs text-[#5c5e62]">Mês:</span>
              <input
                type="month"
                value={month}
                onChange={(e) => onChangeMonth(e.target.value)}
                className="bg-transparent text-xs font-medium text-[#171a20] focus:outline-none cursor-pointer"
                aria-label="Filtrar painel por mês"
              />
              {month && (
                <button
                  type="button"
                  onClick={() => onChangeMonth('')}
                  className="text-xs text-[#3e6ae1] hover:underline ml-1 cursor-pointer"
                >
                  Limpar
                </button>
              )}
            </div>

            <div className="inline-flex p-1 bg-[#f4f4f4] rounded-md">
              {[
                { id: '7d', label: '7d' },
                { id: '30d', label: '30d' },
                { id: '90d', label: '90d' },
                { id: 'all', label: 'Tudo' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangePeriod(opt.id)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    !month && period === opt.id
                      ? 'bg-white text-[#171a20] shadow-xs'
                      : 'text-[#5c5e62] hover:text-[#171a20]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                title="Actualizar dados"
                className="p-2 rounded-md tesla-btn-ghost cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 3 Essential KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-lg border border-[#e2e3e3] bg-white flex items-center justify-between">
            <div>
              <span className="text-xs text-[#5c5e62]">Actividades</span>
              <p className="mt-1 text-2xl font-semibold text-[#171a20]">
                {totals.total_activities || 0}
              </p>
            </div>
            <Activity className="w-5 h-5 text-[#3e6ae1]" />
          </div>

          <div className="p-5 rounded-lg border border-[#e2e3e3] bg-white flex items-center justify-between">
            <div>
              <span className="text-xs text-[#5c5e62]">Horas Registadas</span>
              <p className="mt-1 text-2xl font-semibold text-[#171a20]">
                {Number(totals.total_hours || 0).toFixed(1)}h
              </p>
            </div>
            <Clock className="w-5 h-5 text-[#171a20]" />
          </div>

          <div className="p-5 rounded-lg border border-[#e2e3e3] bg-white flex items-center justify-between">
            <div>
              <span className="text-xs text-[#5c5e62]">Concluídas</span>
              <p className="mt-1 text-2xl font-semibold text-[#171a20]">
                {totals.completion_rate || 0}%
              </p>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
        </div>

        {/* Collaborator Performance Chart */}
        <CollaboratorPerformanceChart
          collaborators={byCollaborator}
          activities={periodActivities}
          title="Desempenho por Colaborador"
          subtitle="Horas, conclusão e evolução diária"
        />

        {/* Recent Activities — Clean 5-column list */}
        <div className="rounded-lg border border-[#e2e3e3] bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#e2e3e3] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#171a20]">Últimas Actividades</h3>
            <button
              type="button"
              onClick={() => onNavigate('activities')}
              className="text-xs font-medium text-[#3e6ae1] hover:underline cursor-pointer"
            >
              Ver todas →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f7f7f7] text-[11px] uppercase text-[#5c5e62]">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Actividade</th>
                  <th className="px-4 py-2.5 font-medium">Colaborador</th>
                  <th className="px-4 py-2.5 font-medium">Data & Horas</th>
                  <th className="px-4 py-2.5 font-medium">Estado</th>
                  <th className="px-5 py-2.5 text-right font-medium">Acção</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e3e3]">
                {periodActivities.slice(0, 5).map((act) => {
                  const st = ACTIVITY_STATUS_META[act.status] || ACTIVITY_STATUS_META.pendente;
                  return (
                    <tr key={act.id} className="hover:bg-[#fafafa] transition-colors">
                      <td className="px-5 py-3 font-medium text-[#171a20]">{act.title}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-6 h-6 rounded-full text-[10px] font-semibold text-white flex items-center justify-center shrink-0"
                            style={{ backgroundColor: act.collaborator_color || '#3E6AE1' }}
                          >
                            {getInitials(act.collaborator_name)}
                          </span>
                          <span className="text-xs text-[#171a20]">{act.collaborator_name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5c5e62] whitespace-nowrap">
                        {formatDatePt(act.activity_date)} •{' '}
                        <strong className="text-[#171a20]">{Number(act.hours).toFixed(1)}h</strong>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <select
                          value={act.status}
                          onChange={(e) => onQuickStatusChange(act.id, e.target.value)}
                          className={`text-xs font-medium px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none ${st.bg} ${st.text} ${st.border}`}
                        >
                          <option value="concluida">Concluída</option>
                          <option value="em_progresso">Em Progresso</option>
                          <option value="em_revisao">Em Revisão</option>
                          <option value="pendente">Pendente</option>
                        </select>
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onEditActivity(act)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium text-[#171a20] bg-[#f4f4f4] hover:bg-[#e8e9ea] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Editar
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {periodActivities.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-[#5c5e62]">
                      Sem actividades neste período. Clique em &ldquo;Nova Actividade&rdquo; para
                      registar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
