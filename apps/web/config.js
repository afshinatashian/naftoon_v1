window.NAFTOON_CONFIG = {
  apiUrl: location.hostname === 'localhost' || location.hostname === '127.0.0.1'
    ? 'http://localhost:3000/api/v1'
    : '/api/v1'
};
