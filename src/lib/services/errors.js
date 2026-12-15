export class RoutingError extends Error {
  /** @param {string} message @param {'offline'|'rate_limited'|'not_found'|'network'|'auth'|'unknown'} code */
  constructor(message, code = 'unknown') {
    super(message);
    this.name = 'RoutingError';
    this.code = code;
  }
}

export function classifyFetchError(err, response) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return new RoutingError('Sei offline: impossibile contattare il servizio.', 'offline');
  }
  if (response?.status === 429) {
    return new RoutingError('Troppe richieste al servizio gratuito, riprova tra poco.', 'rate_limited');
  }
  if (response && !response.ok) {
    return new RoutingError(`Il servizio ha risposto con errore (${response.status}).`, 'network');
  }
  return new RoutingError(err?.message || 'Errore di rete imprevisto.', 'network');
}
