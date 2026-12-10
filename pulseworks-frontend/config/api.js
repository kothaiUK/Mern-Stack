
import axios from "axios";

const TOKEN_KEY = "token";

// Save login session token
export const setSessionToken = (token) => {
  localStorage.setItem(TOKEN_KEY, token);
};

// Get saved session token
export const getSessionToken = () => {
  return localStorage.getItem(TOKEN_KEY);
};

// Clear session token during logout
export const clearSessionToken = () => {
  localStorage.removeItem(TOKEN_KEY);
};

// Axios API configuration
const api = axios.create({
  baseURL: "https://mern-stack-mrf3.onrender.com/api",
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
