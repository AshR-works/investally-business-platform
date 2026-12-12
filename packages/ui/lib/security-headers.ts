/**
 * En-têtes de sécurité communs aux applications web des plateformes (CRM, RH, Administration, Finance). Une seule source depuis D219
 * (auparavant quatre copies de `next.config.ts`) ; chaque application ne donne que son port de développement.
 *
 * Politique de contenu : tout vient de notre origine, rien n'est intégrable dans un cadre tiers, aucune connexion sortante.
 * `unsafe-inline` pour les scripts est le compromis de Next.js sans nonce (dette D20) ; `unsafe-eval` et le rechargement à chaud
 * (WebSocket sur le port de l'application) seulement en développement.
 */
export function securityHeaders({ isDev, devPort }: { isDev: boolean; devPort: number }): { key: string; value: string }[] {
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self'${isDev ? ` ws://127.0.0.1:${devPort} ws://localhost:${devPort}` : ''}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
  return [
    { key: 'Content-Security-Policy', value: csp },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    // Aucun Referer sortant : défense en profondeur pour le jeton d'invitation (déjà dans le fragment, jamais envoyé).
    { key: 'Referrer-Policy', value: 'no-referrer' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ];
}
