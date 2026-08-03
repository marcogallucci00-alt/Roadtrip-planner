export class LocationError extends Error {
  /** @param {string} message @param {'unsupported'|'denied'|'unavailable'|'timeout'} code */
  constructor(message, code) {
    super(message);
    this.name = 'LocationError';
    this.code = code;
  }
}

/** @returns {Promise<{lat: number, lng: number}>} */
export function getCurrentPosition({ timeoutMs = 10000 } = {}) {
  if (!('geolocation' in navigator)) {
    return Promise.reject(new LocationError('Geolocalizzazione non supportata da questo browser.', 'unsupported'));
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new LocationError('Permesso di geolocalizzazione negato.', 'denied'));
        } else if (err.code === err.TIMEOUT) {
          reject(new LocationError('Rilevamento della posizione scaduto.', 'timeout'));
        } else {
          reject(new LocationError('Posizione non disponibile.', 'unavailable'));
        }
      },
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 300000 }
    );
  });
}
