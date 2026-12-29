// Keep the CDN import behind a module boundary so Vitest can replace it
// before the favorites store starts its module-level connection.
export const sdk = (part: 'app' | 'auth' | 'database') =>
  import(/* @vite-ignore */ 'https://www.gstatic.com/firebasejs/13.5.1/firebase-' + part + '.js');
