import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getHealth = async () => {
  const response = await apiClient.get('/health');
  return response.data;
};

export const getMarketOverview = async () => {
  const response = await apiClient.get('/market-overview');
  return response.data;
};

export const getForecast = async () => {
  const response = await apiClient.get('/forecast');
  return response.data;
};

export const getPriceHistory = async () => {
  const response = await apiClient.get('/price-history');
  return response.data;
};

export const triggerScrape = async (targetUrl = null) => {
  const response = await apiClient.post('/trigger-scrape', { target_url: targetUrl });
  return response.data;
};
