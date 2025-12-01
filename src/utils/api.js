import axios from 'axios';

const API_BASE = 'http://localhost:3001/api';

//Dashboard
export const getDashboard = () => axios.get(`${API_BASE}/dashboard`);
export const getMissingNursesForCourse = (courseId) => axios.get(`${API_BASE}/courses/${courseId}/missing-nurses`);

//Infermieri
export const getNurses = () => axios.get(`${API_BASE}/nurses`);
export const createNurse = (data) => axios.post(`${API_BASE}/nurses`, data);
export const updateNurse = (id, data) => axios.put(`${API_BASE}/nurses/${id}`, data); 
export const deleteNurse = (id) => axios.delete(`${API_BASE}/nurses/${id}`);
export const getNurseById = (id) => axios.get(`${API_BASE}/nurses/${id}`);


// Corsi
export const getCourses = () => axios.get(`${API_BASE}/courses`);
export const getCourseById = (id) => axios.get(`${API_BASE}/courses/${id}`);
export const createCourse = (data) => axios.post(`${API_BASE}/courses`, data);
export const deleteCourse = (id) => axios.delete(`${API_BASE}/courses/${id}`);
export const updateCourse = (id, data) => axios.put(`${API_BASE}/courses/${id}`, data);

// Edizioni
export const getCourseEditions = (courseId) => axios.get(`${API_BASE}/courses/${courseId}/editions`);
export const createCourseEdition = (courseId, data) => axios.post(`${API_BASE}/courses/${courseId}/editions`, data);
export const deleteEdition = (id) => axios.delete(`${API_BASE}/editions/${id}`);

// Partecipazioni (già esistenti, ma potrebbero essere aggiornate)
export const getParticipations = () => axios.get(`${API_BASE}/participations`);
export const createParticipation = (data) => axios.post(`${API_BASE}/participations`, data);
export const deleteParticipation = (id) => axios.delete(`${API_BASE}/participations/${id}`);
export const updateParticipation = (id, data) => axios.put(`${API_BASE}/participations/${id}`, data);