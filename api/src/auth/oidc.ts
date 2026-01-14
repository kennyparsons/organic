import { createRemoteJWKSet, jwtVerify } from 'jose';

export interface OIDCConfig {
  issuerUrl: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export async function getDiscoveryDoc(issuerUrl: string) {
  const url = `${issuerUrl.replace(/\/$/, '')}/.well-known/openid-configuration`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch discovery document');
  return await res.json();
}

export function getAuthUrl(config: OIDCConfig, discoveryDoc: any, state: string): string {
  const url = new URL(discoveryDoc.authorization_endpoint);
  url.searchParams.set('client_id', config.clientId);
  url.searchParams.set('redirect_uri', config.redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', state);
  return url.toString();
}

export async function exchangeCodeForToken(config: OIDCConfig, discoveryDoc: any, code: string): Promise<any> {
  const params = new URLSearchParams();
  params.set('grant_type', 'authorization_code');
  params.set('code', code);
  params.set('redirect_uri', config.redirectUri);
  params.set('client_id', config.clientId);
  params.set('client_secret', config.clientSecret);

  const res = await fetch(discoveryDoc.token_endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  if (!res.ok) {
    const error = await res.text();
    throw new Error(`Token exchange failed: ${error}`);
  }

  return await res.json();
}

export async function verifyIdToken(idToken: string, config: OIDCConfig, discoveryDoc: any): Promise<any> {
  const JWKS = createRemoteJWKSet(new URL(discoveryDoc.jwks_uri));
  
  const { payload } = await jwtVerify(idToken, JWKS, {
    issuer: discoveryDoc.issuer,
    audience: config.clientId,
  });

  return payload;
}
