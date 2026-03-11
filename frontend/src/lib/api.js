import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

export const getDashboard = () => api.get('/dashboard').then(r => r.data);
export const getCards = () => api.get('/cards').then(r => r.data);
export const createCard = (data) => api.post('/cards', data).then(r => r.data);
export const updateCard = (id, data) => api.put(`/cards/${id}`, data).then(r => r.data);
export const deleteCard = (id) => api.delete(`/cards/${id}`).then(r => r.data);
export const logPayment = (id, data) => api.post(`/cards/${id}/payments`, data).then(r => r.data);
export const previewUpload = (file) => {
  const form = new FormData();
  form.append('file', file);
  return api.post('/upload/preview', form).then(r => r.data);
};
export const importCards = (cards, replace = false) =>
  api.post('/upload/import', { cards, replace }).then(r => r.data);

export default api;
