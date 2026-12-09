import axios from "axios";

export const SESSION_TOKEN_KEY = "pulseworks-session-token";

export const getSessionToken = () => sessionStorage.getItem(SESSION_TOKEN_KEY);

export const setSessionToken = (token) =>
  sessionStorage.setItem(SESSION_TOKEN_KEY, token);

export const clearSessionToken = () => sessionStorage.removeItem(SESSION_TOKEN_KEY);

const api = axios.create({
  baseURL: "http://localhost:3000/api",
});

api.interceptors.request.use((config) => {
  const token = getSessionToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }
  return config;
});

export default api;