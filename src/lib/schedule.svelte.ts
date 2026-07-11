import { activeServiceToday, services } from '$lib/metro';

/** Schedule type currently in view. Defaults to the one that applies today. */
let selected = $state(activeServiceToday());

export const schedule = {
	get selected() {
		return selected;
	},
	get service() {
		return services[selected];
	},
	/** The schedule type that applies to the real calendar day right now. */
	get today() {
		return activeServiceToday();
	},
	select(index: number) {
		selected = index;
	}
};
