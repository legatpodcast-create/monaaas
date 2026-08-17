import { DrugItem } from '../types';

export async function fetchServerDrugs(): Promise<DrugItem[] | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1200);
    const res = await fetch('/api/drugs', { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (data && Array.isArray(data.drugs) && data.drugs.length > 0) {
      return data.drugs;
    }
  } catch (err) {
    console.error('Error fetching drugs from server:', err);
  }
  return null;
}

export async function saveServerDrugs(drugs: DrugItem[]): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1500);
    const res = await fetch('/api/drugs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ drugs }),
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    return res.ok;
  } catch (err) {
    console.error('Error saving drugs to server:', err);
    return false;
  }
}
