import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Users,
  Check,
} from 'lucide-react';
import { PAYMENT_STATUS_META, downloadCsv, formatDatePt } from '../constants.js';
import Avatar from './Avatar.jsx';

export default function StudentsView({
  students = [],
  onNewStudent,
  onEditStudent,
  onDeleteStudent,
  onQuickPaymentChange,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [courseFilter, setCourseFilter] = useState('');

  const courses = useMemo(() => {
    const set = new Set(students.map((s) => s.course).filter(Boolean));
    return Array.from(set).sort();
  }, [students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const effStatus = s.effective_status || s.payment_status;
      if (statusFilter && effStatus !== statusFilter) return false;
      if (courseFilter && s.course !== courseFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.course || '').toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q)
      );
    });
  }, [students, search, statusFilter, courseFilter]);

  const summary = useMemo(() => {
    let paidCount = 0;
    let overdueCount = 0;
    let totalPaid = 0;
    let totalPendingAmount = 0;

    for (const s of students) {
      const effStatus = s.effective_status || s.payment_status;
      const fee = Number(s.monthly_fee || 0);
      const paid = Number(s.paid_amount || 0);
      totalPaid += paid;
      if (effStatus === 'pago') {
        paidCount += 1;
      } else {
        if (effStatus === 'em_atraso') overdueCount += 1;
        totalPendingAmount += Math.max(0, fee - paid);
      }
    }

    return {
      total: students.length,
      paidCount,
      overdueCount,
      unpaidCount: students.length - paidCount,
      totalPaid,
      totalPendingAmount,
    };
  }, [students]);

  const handleExportCsv = () => {
    const headers = [
      'Estudante',
      'Telefone',
      'Email',
      'Curso',
      'Mensalidade',
      'Valor Pago',
      'Vencimento',
      'Estado',
    ];
    const rows = filtered.map((s) => {
      const eff = s.effective_status || s.payment_status;
      return [
        s.name,
        s.phone || '',
        s.email || '',
        s.course || '',
        s.monthly_fee || 0,
        s.paid_amount || 0,
        s.due_date || '',
        PAYMENT_STATUS_META[eff]?.label || eff,
      ];
    });
    downloadCsv(`muv-estudantes-${new Date().toISOString().slice(0, 10)}.csv`, rows, headers);
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-8 py-8 pb-16 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#171a20] tracking-tight">
            Estudantes & Pagamentos
          </h1>
          <p className="text-sm text-[#5c5e62] mt-0.5">
            Controle quem já pagou e quem está em atraso
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 text-xs font-medium tesla-btn-ghost inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>

          <button
            type="button"
            onClick={onNewStudent}
            className="px-5 py-2 text-xs font-medium tesla-btn-primary inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo Estudante
          </button>
        </div>
      </div>

      {/* 3 Simple Payment Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-lg border border-[#e2e3e3] bg-white flex items-center justify-between">
          <div>
            <span className="text-xs text-[#5c5e62]">Total Estudantes</span>
            <p className="mt-1 text-2xl font-semibold text-[#171a20]">{summary.total}</p>
          </div>
          <Users className="w-5 h-5 text-[#3e6ae1]" />
        </div>

        <div className="p-5 rounded-lg border border-[#e2e3e3] bg-white flex items-center justify-between">
          <div>
            <span className="text-xs text-[#5c5e62]">Já Pagaram</span>
            <p className="mt-1 text-2xl font-semibold text-emerald-700">
              {summary.paidCount}{' '}
              <span className="text-xs font-normal text-[#5c5e62]">
                ({summary.totalPaid.toLocaleString('pt-PT')} MZN)
              </span>
            </p>
          </div>
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
        </div>

        <div className="p-5 rounded-lg border border-[#e2e3e3] bg-white flex items-center justify-between">
          <div>
            <span className="text-xs text-[#5c5e62]">Em Atraso / Pendentes</span>
            <p className="mt-1 text-2xl font-semibold text-rose-700">
              {summary.unpaidCount}{' '}
              <span className="text-xs font-normal text-[#5c5e62]">
                ({summary.totalPendingAmount.toLocaleString('pt-PT')} MZN em falta)
              </span>
            </p>
          </div>
          <AlertCircle className="w-5 h-5 text-rose-600" />
        </div>
      </div>

      {/* Simple 3-Control Filter Bar */}
      <div className="p-4 rounded-lg border border-[#e2e3e3] bg-white grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#5c5e62] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Pesquisar estudante, curso ou contacto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="tesla-input pl-9"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="tesla-input"
        >
          <option value="">Todos os estados</option>
          <option value="pago">Pago</option>
          <option value="em_atraso">Em Atraso</option>
          <option value="pendente">Pendente</option>
          <option value="parcial">Parcial</option>
        </select>

        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="tesla-input"
        >
          <option value="">Todos os cursos</option>
          {courses.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Students Table */}
      <div className="rounded-lg border border-[#e2e3e3] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#f7f7f7] text-xs uppercase text-[#5c5e62]">
              <tr>
                <th className="px-5 py-3 font-medium">Estudante</th>
                <th className="px-4 py-3 font-medium">Curso</th>
                <th className="px-4 py-3 font-medium">Valor / Pago</th>
                <th className="px-4 py-3 font-medium">Vencimento</th>
                <th className="px-4 py-3 font-medium">Pagamento</th>
                <th className="px-5 py-3 text-right font-medium">Acções</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e3e3]">
              {filtered.map((s) => {
                const eff = s.effective_status || s.payment_status || 'pendente';
                const st = PAYMENT_STATUS_META[eff] || PAYMENT_STATUS_META.pendente;
                return (
                  <tr key={s.id} className="hover:bg-[#fafafa] transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          name={s.name}
                          color={eff === 'pago' ? '#10B981' : eff === 'em_atraso' ? '#E11D48' : '#3E6AE1'}
                          sizeClass="w-8 h-8 text-xs"
                        />
                        <div>
                          <p className="font-medium text-[#171a20]">{s.name}</p>
                          {(s.phone || s.email) && (
                            <p className="text-xs text-[#5c5e62]">
                              {[s.phone, s.email].filter(Boolean).join(' • ')}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#171a20]">
                      {s.course || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                      <span className="font-semibold text-[#171a20]">
                        {Number(s.paid_amount || 0).toLocaleString('pt-PT')} MZN
                      </span>
                      <span className="text-[#5c5e62]">
                        {' '}
                        / {Number(s.monthly_fee || 0).toLocaleString('pt-PT')} MZN
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#5c5e62] whitespace-nowrap">
                      {formatDatePt(s.due_date)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <select
                          value={eff}
                          onChange={(e) => onQuickPaymentChange(s.id, e.target.value)}
                          className={`text-xs font-medium px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none ${st.bg} ${st.text} ${st.border}`}
                        >
                          <option value="pago">Pago</option>
                          <option value="em_atraso">Em Atraso</option>
                          <option value="pendente">Pendente</option>
                          <option value="parcial">Parcial</option>
                        </select>

                        {eff !== 'pago' && (
                          <button
                            type="button"
                            onClick={() => onQuickPaymentChange(s.id, 'pago')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                            title="Confirmar pagamento"
                          >
                            <Check className="w-3 h-3" />
                            Pago
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditStudent(s)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium text-[#171a20] bg-[#f4f4f4] hover:bg-[#e8e9ea] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteStudent(s)}
                          className="p-1.5 rounded text-[#5c5e62] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#5c5e62]">
                    Nenhum estudante encontrado. Clique em &ldquo;Novo Estudante&rdquo; para
                    adicionar.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
