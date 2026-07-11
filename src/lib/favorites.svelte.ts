import { browser } from '$app/environment';

const STORAGE_KEY = 'namma-metro:favorites';

function load(): string[] {
	if (!browser) return [];
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		const parsed = raw ? JSON.parse(raw) : [];
		return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
	} catch {
		return [];
	}
}

let ids = $state<string[]>(load());

export const favorites = {
	get ids() {
		return ids;
	},
	has(id: string): boolean {
		return ids.includes(id);
	},
	toggle(id: string): void {
		ids = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
		if (browser) localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
	}
};
