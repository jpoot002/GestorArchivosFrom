const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';

export const environment = {
  production: true,
  apiUrl: `http://${host}:5045`
};
