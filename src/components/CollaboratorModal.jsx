import React, { useEffect, useState } from 'react';
import { Modal } from './Modal.jsx';
import { AVATAR_PALETTE } from '../constants.js';

export default function CollaboratorModal({
  open,
  onClose,
  onSave,
  initialData,
  departments = [],
  defaultWeeklyHours = '40',
}) {
  const isEditing = Boolean(initialData?.id);
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: '',
    department_id: '',
    weekly_target_hours: defaultWeeklyHours,
    status: 'ativo',
    avatar_color: '#3E6AE1',
    phone: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialData) {
      setForm({
        name: initialData.name || '',
        email: initialData.email || '',
        role: initialData.role || '',
        department_id: initialData.department_id ? String(initialData.department_id) : '',
        weekly_target_hours: String(initialData.weekly_target_hours ?? defaultWeeklyHours),
        status: initialData.status || 'ativo',
        avatar_color: initialData.avatar_color || '#3E6AE1',
        phone: initialData.phone || '',
      });
    } else {
      setForm({
        name: '',
        email: '',
        role: '',
        department_id: departments[0]?.id ? String(departments[0].id) : '',
        weekly_target_hours: String(defaultWeeklyHours || 40),
        status: 'ativo',
        avatar_color: '#3E6AE1',
        phone: '',
      });
    }
  }, [open, initialData, departments, defaultWeeklyHours]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSave({
        ...form,
        department_id: form.department_id ? Number(form.department_id) : null,
        weekly_target_hours: Number(form.weekly_target_hours) || 40,
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Erro ao guardar colaborador.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Editar Colaborador' : 'Novo Colaborador'}
      subtitle="Gerir perfil, departamento e meta semanal de horas"
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Nome Completo *</label>
          <input
            type="text"
            required
            placeholder="Ex: Ana Beatriz Silva"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="tesla-input"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Email *</label>
            <input
              type="email"
              required
              placeholder="nome@muv.pt"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="tesla-input"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
              Número do Colaborador / Telefone
            </label>
            <input
              type="text"
              placeholder="Ex: 847877405"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="tesla-input"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Função / Cargo *</label>
            <input
              type="text"
              required
              placeholder="Ex: Analista Operacional"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="tesla-input"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Departamento</label>
            <select
              value={form.department_id}
              onChange={(e) => setForm({ ...form, department_id: e.target.value })}
              className="tesla-input"
            >
              <option value="">Sem departamento</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">
              Meta Semanal (horas)
            </label>
            <input
              type="number"
              min="1"
              max="80"
              value={form.weekly_target_hours}
              onChange={(e) => setForm({ ...form, weekly_target_hours: e.target.value })}
              className="tesla-input"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Estado</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="tesla-input"
            >
              <option value="ativo">Ativo</option>
              <option value="ferias">Férias</option>
              <option value="inativo">Inativo</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5c5e62] mb-2">Cor do Avatar</label>
          <div className="flex items-center gap-2.5 flex-wrap">
            {AVATAR_PALETTE.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setForm({ ...form, avatar_color: color })}
                className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                  form.avatar_color === color ? 'ring-2 ring-offset-2 ring-[#171a20] scale-110' : ''
                }`}
                style={{ backgroundColor: color }}
                aria-label={`Cor ${color}`}
              />
            ))}
          </div>
        </div>

        <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#e2e3e3]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm tesla-btn-ghost cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 text-sm tesla-btn-primary cursor-pointer"
          >
            {saving ? 'A guardar...' : isEditing ? 'Guardar Alterações' : 'Adicionar Colaborador'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
