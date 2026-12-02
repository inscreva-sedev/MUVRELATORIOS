import React, { useEffect, useState } from 'react';
import { Modal } from './Modal.jsx';

export default function StudentModal({ open, onClose, onSave, initialData }) {
  const isEditing = Boolean(initialData?.id);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    course: '',
    monthly_fee: '',
    paid_amount: '',
    due_date: '',
    last_payment_date: '',
    payment_status: 'pendente',
    notes: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialData) {
      setForm({
        name: initialData.name || '',
        phone: initialData.phone || '',
        email: initialData.email || '',
        course: initialData.course || '',
        monthly_fee: String(initialData.monthly_fee ?? ''),
        paid_amount: String(initialData.paid_amount ?? ''),
        due_date: initialData.due_date || '',
        last_payment_date: initialData.last_payment_date || '',
        payment_status: initialData.payment_status || 'pendente',
        notes: initialData.notes || '',
      });
    } else {
      setForm({
        name: '',
        phone: '',
        email: '',
        course: '',
        monthly_fee: '',
        paid_amount: '0',
        due_date: new Date().toISOString().slice(0, 10),
        last_payment_date: '',
        payment_status: 'pendente',
        notes: '',
      });
    }
  }, [open, initialData]);

  const handleStatusChange = (nextStatus) => {
    setForm((prev) => ({
      ...prev,
      payment_status: nextStatus,
      paid_amount:
        nextStatus === 'pago' && prev.monthly_fee
          ? prev.monthly_fee
          : prev.paid_amount,
      last_payment_date:
        nextStatus === 'pago' && !prev.last_payment_date
          ? new Date().toISOString().slice(0, 10)
          : prev.last_payment_date,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave({
        ...form,
        monthly_fee: Number(form.monthly_fee) || 0,
        paid_amount: Number(form.paid_amount) || 0,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Erro ao guardar estudante.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Estudante' : 'Novo Estudante'}
      subtitle="Registo de estudante e controlo de pagamentos"
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
            Nome do Estudante *
          </label>
          <input
            type="text"
            required
            placeholder="Ex: Rofina"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="tesla-input"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
              Curso / Formação
            </label>
            <input
              type="text"
              placeholder="Ex: Data Science, IA para Negócios"
              value={form.course}
              onChange={(e) => setForm({ ...form, course: e.target.value })}
              className="tesla-input"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
              Estado do Pagamento
            </label>
            <select
              value={form.payment_status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="tesla-input"
            >
              <option value="pago">Pago</option>
              <option value="pendente">Pendente</option>
              <option value="em_atraso">Em Atraso</option>
              <option value="parcial">Parcial</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
              Mensalidade (MZN)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="0"
              value={form.monthly_fee}
              onChange={(e) => setForm({ ...form, monthly_fee: e.target.value })}
              className="tesla-input"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
              Valor Pago (MZN)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="0"
              value={form.paid_amount}
              onChange={(e) => setForm({ ...form, paid_amount: e.target.value })}
              className="tesla-input"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
              Vencimento
            </label>
            <input
              type="date"
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              className="tesla-input"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
              Telefone / Contacto
            </label>
            <input
              type="text"
              placeholder="Ex: 84..."
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="tesla-input"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Email</label>
            <input
              type="email"
              placeholder="estudante@email.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="tesla-input"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Observações</label>
          <input
            type="text"
            placeholder="Notas sobre pagamento, horário ou acordo"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="tesla-input"
          />
        </div>

        <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#e2e3e3]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-sm tesla-btn-ghost cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2 text-sm tesla-btn-primary cursor-pointer"
          >
            {saving ? 'A guardar...' : isEditing ? 'Guardar Alterações' : 'Adicionar Estudante'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
