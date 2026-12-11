
import axios from "axios";

const TOKEN_KEY = "token";
const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV
    ? "http://localhost:3000/api"
    : "https://pulsework-backend-sr6z.onrender.com/api");

// Save login session token
export const setSessionToken = (token) => {
  sessionStorage.setItem(TOKEN_KEY, token);
};

// Get saved session token
export const getSessionToken = () => {
  return sessionStorage.getItem(TOKEN_KEY);
};

// Clear session token during logout
export const clearSessionToken = () => {
  sessionStorage.removeItem(TOKEN_KEY);
};

// Axios API configuration
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

// Attach token to API requests
api.interceptors.request.use(
  (config) => {
    const token = getSessionToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle API errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error("Session verification failed.");
    }

    return Promise.reject(error);
  }
);

export default api;
