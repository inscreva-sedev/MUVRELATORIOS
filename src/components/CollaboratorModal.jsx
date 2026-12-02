import React, { useEffect, useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { Modal } from './Modal.jsx';
import Avatar from './Avatar.jsx';
import { AVATAR_PALETTE } from '../constants.js';
import { api } from '../api.js';

function readAndResizeImage(file, maxSize = 600) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o ficheiro seleccionado.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Ficheiro de imagem inválido.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function CollaboratorModal({
  open,
  onClose,
  onSave,
  initialData,
  departments = [],
  defaultWeeklyHours = '40',
}) {
  const isEditing = Boolean(initialData?.id);
  const fileInputRef = useRef(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: '',
    department_id: '',
    weekly_target_hours: defaultWeeklyHours,
    status: 'ativo',
    avatar_color: '#3E6AE1',
    avatar_url: '',
    phone: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setUploadingPhoto(false);
    if (initialData) {
      setForm({
        name: initialData.name || '',
        email: initialData.email || '',
        role: initialData.role || '',
        department_id: initialData.department_id ? String(initialData.department_id) : '',
        weekly_target_hours: String(initialData.weekly_target_hours ?? defaultWeeklyHours),
        status: initialData.status || 'ativo',
        avatar_color: initialData.avatar_color || '#3E6AE1',
        avatar_url: initialData.avatar_url || '',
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
        avatar_url: '',
        phone: '',
      });
    }
  }, [open, initialData, departments, defaultWeeklyHours]);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setUploadingPhoto(true);
    try {
      const dataUrl = await readAndResizeImage(file);
      const res = await api.uploadAvatar(dataUrl);
      setForm((prev) => ({ ...prev, avatar_url: res.url }));
    } catch (err) {
      setError(err.message || 'Erro ao carregar foto de perfil.');
    } finally {
      setUploadingPhoto(false);
    }
  };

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
      subtitle="Gerir foto de perfil, contacto, departamento e meta semanal"
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        {/* Profile Photo Editor (Cloudinary) */}
        <div className="flex items-center gap-4 p-3.5 rounded-lg bg-[#f7f7f7] border border-[#e2e3e3]">
          <Avatar
            src={form.avatar_url}
            name={form.name || 'MUV'}
            color={form.avatar_color}
            sizeClass="w-16 h-16 text-lg"
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[#171a20]">Foto de Perfil</p>
            <p className="text-[11px] text-[#5c5e62] mt-0.5">
              Guardada automaticamente no Cloudinary
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-white border border-[#d9dbdd] text-[#171a20] hover:bg-[#f4f4f4] cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                {uploadingPhoto
                  ? 'A enviar...'
                  : form.avatar_url
                  ? 'Alterar foto'
                  : 'Carregar foto'}
              </button>

              {form.avatar_url && (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, avatar_url: '' }))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remover
                </button>
              )}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5c5e62] mb-1.5">Nome Completo *</label>
          <input
            type="text"
            required
            placeholder="Ex: Afonso Domingos"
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
              placeholder="nome@muv.co.mz"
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
              placeholder="Ex: Colaborador"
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
          <label className="block text-xs font-medium text-[#5c5e62] mb-2">
            Cor do Avatar (quando sem foto)
          </label>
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
            disabled={saving || uploadingPhoto}
            className="px-6 py-2.5 text-sm tesla-btn-primary cursor-pointer"
          >
            {saving ? 'A guardar...' : isEditing ? 'Guardar Alterações' : 'Adicionar Colaborador'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
