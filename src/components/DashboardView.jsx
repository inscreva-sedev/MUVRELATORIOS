import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  Users,
  Activity,
  ArrowUpRight,
  Pencil,
  RefreshCw,
} from 'lucide-react';
import { ACTIVITY_STATUS_META, formatDatePt, getInitials } from '../constants.js';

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
  const [slideIndex, setSlideIndex] = useState(0);
  const totals = dashboard?.totals || {};
  const byCollaborator = dashboard?.by_collaborator || [];
  const byCategory = dashboard?.by_category || [];

  const slides = [
    {
      title: settings.hero_title || 'Relatório de Actividades',
      subtitle:
        settings.hero_subtitle ||
        'Gestão operacional, registo de horas e entregas da equipa em tempo real',
      badge: `${Number(totals.total_hours || 0).toFixed(1)}h registadas • ${totals.total_activities || 0} actividades`,
      primaryLabel: 'Nova Actividade',
      onPrimary: onNewActivity,
      secondaryLabel: 'Ver Relatórios',
      onSecondary: () => onNavigate('reports'),
    },
    {
      title: 'Desempenho da Equipa',
      subtitle: `${totals.active_collaborators || 0} colaboradores activos com taxa de conclusão de ${totals.completion_rate || 0}%`,
      badge: `${totals.completed_count || 0} entregas concluídas no período`,
      primaryLabel: 'Gerir Colaboradores',
      onPrimary: () => onNavigate('collaborators'),
      secondaryLabel: 'Nova Actividade',
      onSecondary: onNewActivity,
    },
    {
      title: 'Controlo Operacional',
      subtitle: `${(totals.in_progress_count || 0) + (totals.review_count || 0) + (totals.pending_count || 0)} actividades em curso, revisão ou pendentes`,
      badge: 'Actualização imediata por colaborador e projecto',
      primaryLabel: 'Abrir Actividades',
      onPrimary: () => onNavigate('activities'),
      secondaryLabel: 'Configurações',
      onSecondary: () => onNavigate('settings'),
    },
  ];

  const activeSlide = slides[slideIndex];
  const prevSlide = () => setSlideIndex((i) => (i - 1 + slides.length) % slides.length);
  const nextSlide = () => setSlideIndex((i) => (i + 1) % slides.length);

  const maxCollabHours = Math.max(
    1,
    ...byCollaborator.map((c) => Math.max(Number(c.total_hours || 0), Number(c.weekly_target_hours || 40)))
  );
  const maxCatHours = Math.max(1, ...byCategory.map((c) => Number(c.total_hours || 0)));

  return (
    <div className="pb-24">
      {/* Tesla-style Full-Bleed Hero Showcase */}
      <section className="relative w-full h-[430px] sm:h-[490px] overflow-hidden bg-[#1e293b]">
        <img
          src="/hero-muv.svg"
          alt="Painel Executivo MUV"
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Centered Hero Header + Dual CTAs */}
        <div className="relative z-10 h-full max-w-[1440px] mx-auto px-6 flex flex-col items-center justify-start pt-12 sm:pt-16 text-center">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-white/95 text-xs font-medium tracking-wide mb-3 border border-white/20">
            {activeSlide.badge}
          </span>
          <h1 className="text-4xl sm:text-[52px] font-semibold text-white tracking-tight leading-tight drop-shadow-sm">
            {activeSlide.title}
          </h1>
          <p className="mt-2.5 max-w-xl text-sm sm:text-base text-white/90 font-normal">
            {activeSlide.subtitle}
          </p>

          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={activeSlide.onPrimary}
              className="w-full sm:w-[216px] py-2.5 px-6 text-sm tesla-btn-primary shadow-md cursor-pointer"
            >
              {activeSlide.primaryLabel}
            </button>
            <button
              type="button"
              onClick={activeSlide.onSecondary}
              className="w-full sm:w-[216px] py-2.5 px-6 text-sm tesla-btn-white shadow-md cursor-pointer"
            >
              {activeSlide.secondaryLabel}
            </button>
          </div>
        </div>

        {/* Left / Right Carousel Arrows */}
        <button
          type="button"
          onClick={prevSlide}
          aria-label="Slide anterior"
          className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded bg-white/80 hover:bg-white text-[#171a20] flex items-center justify-center shadow transition cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={nextSlide}
          aria-label="Próximo slide"
          className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded bg-white/80 hover:bg-white text-[#171a20] flex items-center justify-center shadow transition cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Bottom Pagination Dots */}
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSlideIndex(idx)}
              aria-label={`Slide ${idx + 1}`}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${
                idx === slideIndex ? 'w-2.5 bg-white' : 'w-2.5 bg-white/45 hover:bg-white/75'
              }`}
            />
          ))}
        </div>
      </section>

      {/* Main Container */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 mt-8 space-y-8">
        {/* Two Editorial Showcase Cards (mirroring the two cards below hero in screenshot) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="relative rounded-lg overflow-hidden h-[220px] group border border-[#e2e3e3]">
            <img
              src="/card-operations.svg"
              alt="Resumo Operacional"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <div className="relative z-10 h-full p-6 sm:p-8 flex flex-col justify-between text-white">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-white/70 font-medium">
                  Operações & Entregas
                </p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight">
                  {totals.completed_count || 0} Actividades Concluídas
                </h2>
                <p className="mt-1 text-sm text-white/80">
                  {totals.in_progress_count || 0} em progresso • {totals.review_count || 0} em revisão •{' '}
                  {totals.pending_count || 0} pendentes
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('activities')}
                  className="px-4 py-2 text-xs font-medium bg-white text-[#171a20] rounded hover:bg-[#f4f4f4] transition cursor-pointer inline-flex items-center gap-1.5"
                >
                  Gerir Actividades <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="relative rounded-lg overflow-hidden h-[220px] group border border-[#e2e3e3]">
            <img
              src="/card-team.svg"
              alt="Equipa e Colaboradores"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <div className="relative z-10 h-full p-6 sm:p-8 flex flex-col justify-between text-[#171a20]">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#5c5e62] font-medium">
                  Equipa & Capacidade
                </p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight">
                  {totals.active_collaborators || 0} Colaboradores Activos
                </h2>
                <p className="mt-1 text-sm text-[#5c5e62]">
                  {Number(totals.total_hours || 0).toFixed(1)} horas registadas • Taxa de conclusão{' '}
                  {totals.completion_rate || 0}%
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('collaborators')}
                  className="px-4 py-2 text-xs font-medium tesla-btn-primary cursor-pointer inline-flex items-center gap-1.5"
                >
                  Ver Colaboradores <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Period Header + 4 KPI Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
          <div>
            <h2 className="text-xl font-semibold text-[#171a20] tracking-tight">
              Indicadores do Período
            </h2>
            <p className="text-sm text-[#5c5e62]">
              Visão consolidada de produtividade e cumprimento de metas
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <div className="flex items-center gap-1.5 bg-[#f4f4f4] px-2.5 py-1 rounded-md">
              <span className="text-[11px] font-medium text-[#5c5e62]">Mês:</span>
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
                  className="text-[11px] text-[#3e6ae1] hover:underline ml-1 cursor-pointer"
                >
                  Limpar
                </button>
              )}
            </div>

            <div className="inline-flex p-1 bg-[#f4f4f4] rounded-md">
              {[
                { id: '7d', label: '7 dias' },
                { id: '30d', label: '30 dias' },
                { id: '90d', label: '90 dias' },
                { id: 'all', label: 'Tudo' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangePeriod(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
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

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-lg border border-[#e2e3e3] bg-white">
            <div className="flex items-center justify-between text-[#5c5e62]">
              <span className="text-xs font-medium uppercase tracking-wider">Total Actividades</span>
              <Activity className="w-4 h-4 text-[#3e6ae1]" />
            </div>
            <p className="mt-2 text-3xl font-semibold text-[#171a20]">
              {totals.total_activities || 0}
            </p>
            <p className="mt-1 text-xs text-[#5c5e62]">Registos no período seleccionado</p>
          </div>

          <div className="p-5 rounded-lg border border-[#e2e3e3] bg-white">
            <div className="flex items-center justify-between text-[#5c5e62]">
              <span className="text-xs font-medium uppercase tracking-wider">Horas Registadas</span>
              <Clock className="w-4 h-4 text-[#171a20]" />
            </div>
            <p className="mt-2 text-3xl font-semibold text-[#171a20]">
              {Number(totals.total_hours || 0).toFixed(1)}h
            </p>
            <p className="mt-1 text-xs text-[#5c5e62]">
              Média de{' '}
              {totals.total_activities > 0
                ? (totals.total_hours / totals.total_activities).toFixed(1)
                : '0.0'}
              h por actividade
            </p>
          </div>

          <div className="p-5 rounded-lg border border-[#e2e3e3] bg-white">
            <div className="flex items-center justify-between text-[#5c5e62]">
              <span className="text-xs font-medium uppercase tracking-wider">Taxa Conclusão</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-3xl font-semibold text-[#171a20]">
              {totals.completion_rate || 0}%
            </p>
            <p className="mt-1 text-xs text-[#5c5e62]">
              {totals.completed_count || 0} de {totals.total_activities || 0} concluídas
            </p>
          </div>

          <div className="p-5 rounded-lg border border-[#e2e3e3] bg-white">
            <div className="flex items-center justify-between text-[#5c5e62]">
              <span className="text-xs font-medium uppercase tracking-wider">Colaboradores</span>
              <Users className="w-4 h-4 text-[#3e6ae1]" />
            </div>
            <p className="mt-2 text-3xl font-semibold text-[#171a20]">
              {totals.active_collaborators || 0}
            </p>
            <p className="mt-1 text-xs text-[#5c5e62]">Membros activos na operação</p>
          </div>
        </div>

        {/* Analytics Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Collaborator Hours */}
          <div className="lg:col-span-2 p-6 rounded-lg border border-[#e2e3e3] bg-white">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-semibold text-[#171a20]">
                  Horas por Colaborador vs Meta
                </h3>
                <p className="text-xs text-[#5c5e62]">
                  Comparação com meta semanal configurada por perfil
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('collaborators')}
                className="text-xs font-medium text-[#3e6ae1] hover:underline cursor-pointer"
              >
                Ver todos
              </button>
            </div>

            <div className="space-y-4">
              {byCollaborator.map((c) => {
                const hrs = Number(c.total_hours || 0);
                const pct = Math.min(100, Math.round((hrs / maxCollabHours) * 100));
                return (
                  <div key={c.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-6 h-6 rounded-full text-[10px] font-semibold text-white flex items-center justify-center"
                          style={{ backgroundColor: c.avatar_color || '#3E6AE1' }}
                        >
                          {getInitials(c.name)}
                        </span>
                        <span className="font-medium text-[#171a20]">{c.name}</span>
                        <span className="text-[#5c5e62] hidden sm:inline">• {c.role}</span>
                      </div>
                      <span className="font-semibold text-[#171a20]">
                        {hrs.toFixed(1)}h{' '}
                        <span className="font-normal text-[#5c5e62]">
                          / {c.weekly_target_hours}h ({c.activity_count} act.)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#f4f4f4] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: c.avatar_color || '#3E6AE1',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
              {byCollaborator.length === 0 && (
                <p className="text-sm text-[#5c5e62] py-6 text-center">
                  Sem colaboradores registados.
                </p>
              )}
            </div>
          </div>

          {/* Hours by Category */}
          <div className="p-6 rounded-lg border border-[#e2e3e3] bg-white">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-semibold text-[#171a20]">Por Categoria</h3>
                <p className="text-xs text-[#5c5e62]">Distribuição de esforço</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="text-xs font-medium text-[#3e6ae1] hover:underline cursor-pointer"
              >
                Configurar
              </button>
            </div>

            <div className="space-y-4">
              {byCategory.map((cat) => {
                const hrs = Number(cat.total_hours || 0);
                const pct = Math.min(100, Math.round((hrs / maxCatHours) * 100));
                return (
                  <div key={cat.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#171a20] flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: cat.color || '#171A20' }}
                        />
                        {cat.name}
                      </span>
                      <span className="font-semibold text-[#171a20]">
                        {hrs.toFixed(1)}h ({cat.activity_count})
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#f4f4f4] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: cat.color || '#171A20' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent Activities Quick Table */}
        <div className="rounded-lg border border-[#e2e3e3] bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-[#e2e3e3] flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-[#171a20]">Actividades Recentes</h3>
              <p className="text-xs text-[#5c5e62]">Últimos registos submetidos pela equipa</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('activities')}
              className="px-3.5 py-1.5 text-xs tesla-btn-ghost cursor-pointer"
            >
              Ver lista completa
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f7f7f7] text-xs uppercase text-[#5c5e62]">
                <tr>
                  <th className="px-6 py-3 font-medium">Actividade</th>
                  <th className="px-4 py-3 font-medium">Colaborador</th>
                  <th className="px-4 py-3 font-medium">Projecto</th>
                  <th className="px-4 py-3 font-medium">Data</th>
                  <th className="px-4 py-3 font-medium">Horas</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-6 py-3 text-right font-medium">Acção</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e3e3]">
                {recentActivities.slice(0, 6).map((act) => {
                  const st = ACTIVITY_STATUS_META[act.status] || ACTIVITY_STATUS_META.pendente;
                  return (
                    <tr key={act.id} className="hover:bg-[#fafafa] transition-colors">
                      <td className="px-6 py-3.5">
                        <p className="font-medium text-[#171a20]">{act.title}</p>
                        {act.deliverable && (
                          <p className="text-xs text-[#5c5e62] mt-0.5">{act.deliverable}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-6 h-6 rounded-full text-[10px] font-semibold text-white flex items-center justify-center shrink-0"
                            style={{ backgroundColor: act.collaborator_color || '#3E6AE1' }}
                          >
                            {getInitials(act.collaborator_name)}
                          </span>
                          <span className="text-[#171a20] whitespace-nowrap">
                            {act.collaborator_name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#5c5e62] whitespace-nowrap">
                        {act.project_code ? `${act.project_code}` : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#5c5e62] whitespace-nowrap">
                        {formatDatePt(act.activity_date)}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#171a20] whitespace-nowrap">
                        {Number(act.hours).toFixed(1)}h
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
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
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onEditActivity(act)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium text-[#171a20] bg-[#f4f4f4] hover:bg-[#e8e9ea] cursor-pointer"
                          title="Editar e actualizar actividade"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Editar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
