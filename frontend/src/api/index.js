import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = localStorage.getItem('refresh_token');
        const { data } = await axios.post(`${API_BASE}/auth/refresh`, {}, {
          headers: { Authorization: `Bearer ${refresh}` }
        });
        localStorage.setItem('access_token', data.access_token);
        original.headers.Authorization = `Bearer ${data.access_token}`;
        return api(original);
      } catch {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  changePassword: (data) => api.put('/auth/change-password', data),
};

export const doctorsAPI = {
  list: (specialization) => api.get('/doctors/', { params: { specialization } }),
  get: (id) => api.get(`/doctors/${id}`),
  updateProfile: (data) => api.put('/doctors/profile', data),
};

export const patientsAPI = {
  list: () => api.get('/patients/'),
  get: (id) => api.get(`/patients/${id}`),
  updateProfile: (data) => api.put('/patients/profile', data),
};

export const appointmentsAPI = {
  getSlots:        (doctorId) => api.get(`/appointments/slots/doctor/${doctorId}`),
  createSlots:     (slots)    => api.post('/appointments/slots', { slots }),
  book:            (data)     => api.post('/appointments/book', data),
  cancel:          (id)       => api.put(`/appointments/${id}/cancel`),
  myAppointments:  (status)   => api.get('/appointments/my', { params: { status } }),
  join:            (id)       => api.get(`/appointments/${id}/join`),
  priorityQueue:   ()         => api.get('/appointments/queue/priority'),
  requestVideo:    (id)       => api.post(`/appointments/${id}/request-video`),
  sendVideoLink:   (id)       => api.post(`/appointments/${id}/send-video-link`),
  getVideoStatus:  (id)       => api.get(`/appointments/${id}/video-status`),
};

export const recordsAPI = {
  create:                  (data)          => api.post('/records/', data),
  getPatientRecords:       (patientId)     => api.get(`/records/patient/${patientId}`),
  update:                  (id, data)      => api.put(`/records/${id}`, data),
  myRecords:               ()              => api.get('/records/my'),
  createForAppointment:    (apptId, data)  => api.post(`/records/appointment/${apptId}`, data),
  getForAppointment:       (apptId)        => api.get(`/records/appointment/${apptId}`),
};

export const notificationsAPI = {
  list: () => api.get('/notifications/'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/mark-all-read'),
};
// Generate a consistent avatar URL from a name using DiceBear
export const getAvatarUrl = (name, style = 'personas') => {
  const seed = encodeURIComponent(name || 'doctor');
  return `https://api.dicebear.com/7.x/${style}/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
};

export default api;