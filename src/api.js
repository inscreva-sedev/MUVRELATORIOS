const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Erro HTTP ${res.status}`);
  }
  return data;
}

export const api = {
  getBootstrap: () => request('/bootstrap'),
  getDashboard: (period = '30d', month = '') => {
    const params = new URLSearchParams({ period });
    if (month) params.set('month', month);
    return request(`/dashboard?${params.toString()}`);
  },

  // Activities
  getActivities: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        params.set(k, String(v));
      }
    });
    const qs = params.toString();
    return request(`/activities${qs ? `?${qs}` : ''}`);
  },
  createActivity: (payload) =>
    request('/activities', { method: 'POST', body: JSON.stringify(payload) }),
  updateActivity: (id, payload) =>
    request(`/activities/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  patchActivityStatus: (id, status) =>
    request(`/activities/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  bulkUpdateActivityStatus: (ids, status) =>
    request('/activities/bulk-status', { method: 'POST', body: JSON.stringify({ ids, status }) }),
  deleteActivity: (id) => request(`/activities/${id}`, { method: 'DELETE' }),

  // Collaborators
  getCollaborators: () => request('/collaborators'),
  uploadAvatar: (imageData) =>
    request('/upload/avatar', { method: 'POST', body: JSON.stringify({ imageData }) }),
  createCollaborator: (payload) =>
    request('/collaborators', { method: 'POST', body: JSON.stringify(payload) }),
  updateCollaborator: (id, payload) =>
    request(`/collaborators/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCollaborator: (id) => request(`/collaborators/${id}`, { method: 'DELETE' }),

  // Students & Payments
  getStudents: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        params.set(k, String(v));
      }
    });
    const qs = params.toString();
    return request(`/students${qs ? `?${qs}` : ''}`);
  },
  createStudent: (payload) =>
    request('/students', { method: 'POST', body: JSON.stringify(payload) }),
  updateStudent: (id, payload) =>
    request(`/students/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  patchStudentPayment: (id, payment_status, paid_amount) =>
    request(`/students/${id}/payment`, {
      method: 'PATCH',
      body: JSON.stringify({ payment_status, paid_amount }),
    }),
  deleteStudent: (id) => request(`/students/${id}`, { method: 'DELETE' }),

  // Departments
  getDepartments: () => request('/departments'),
  createDepartment: (payload) =>
    request('/departments', { method: 'POST', body: JSON.stringify(payload) }),
  updateDepartment: (id, payload) =>
    request(`/departments/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteDepartment: (id) => request(`/departments/${id}`, { method: 'DELETE' }),

  // Categories
  getCategories: () => request('/categories'),
  createCategory: (payload) =>
    request('/categories', { method: 'POST', body: JSON.stringify(payload) }),
  updateCategory: (id, payload) =>
    request(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCategory: (id) => request(`/categories/${id}`, { method: 'DELETE' }),

  // Projects
  getProjects: () => request('/projects'),
  createProject: (payload) =>
    request('/projects', { method: 'POST', body: JSON.stringify(payload) }),
  updateProject: (id, payload) =>
    request(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),

  // Settings & System
  getSettings: () => request('/settings'),
  updateSettings: (payload) =>
    request('/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  exportBackupJson: () => request('/export/json'),
  resetDemoData: () => request('/system/reset', { method: 'POST' }),
};
