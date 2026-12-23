// Adresse IP du visiteur, blocages et journal d'activité.
import { getStore } from '@netlify/blobs';

export const store = name => getStore({ name, consistency: 'strong' });
export const ipOf = (req, context) => context?.ip || req.headers.get('x-nf-client-connection-ip') || 'inconnue';
export const settings = async () => (await store('admin').get('reglages', { type: 'json' })) || { bans: [], closed: false };
export const log = entry => store('journal').setJSON(`${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  { ...entry, date: new Date().toISOString() });
export const refused = () => Response.json({ error: 'Tu ne peux pas publier ni modifier depuis cette connexion.' }, { status: 403 });
