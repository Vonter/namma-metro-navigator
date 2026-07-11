import data from './data.json';

export interface Route {
	id: string;
	name: string;
	color: string;
	text: string;
}

export interface Station {
	id: string;
	name: string;
	lines: number[];
}

interface Pattern {
	route: number;
	stops: number[];
	arr: number[];
	dep: number[];
}

export interface Service {
	id: string;
	/** Human-readable schedule type, e.g. "Weekday", "Sunday", "Holiday". */
	name: string;
	days: number[];
	added: string[];
	removed: string[];
}

/** [patternIndex, startSeconds, serviceIndex] */
type Trip = [number, number, number];

export const routes: Route[] = data.routes;
export const stations: Station[] = data.stations;
const patterns: Pattern[] = data.patterns;
export const services: Service[] = data.services;
const trips: Trip[] = data.trips as Trip[];

export const tripCount = trips.length;

/** Physical end-of-line stations, where trips almost always originate or terminate. */
const TERMINAL_STATION_IDS = new Set(['BIET', 'APTS', 'RVR', 'BMSD', 'WHTM', 'CLGA']);

export function isTerminalStation(stationIndex: number): boolean {
	return TERMINAL_STATION_IDS.has(stations[stationIndex].id);
}

const DAY = 86400;

export interface Departure {
	tripIndex: number;
	/** 1 if the trip belongs to the previous service day (times past midnight) */
	prevDay: 0 | 1;
	/** seconds since midnight of the viewed date */
	time: number;
	route: number;
	origin: number;
	destination: number;
}

export interface TripStop {
	station: number;
	/** seconds since midnight of the viewed date */
	arrival: number;
}

function dateKey(date: Date): string {
	return (date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()).toString();
}

function serviceRunsOn(service: Service, date: Date): boolean {
	const key = dateKey(date);
	if (service.removed.includes(key)) return false;
	if (service.added.includes(key)) return true;
	const mondayFirst = (date.getDay() + 6) % 7;
	return service.days[mondayFirst] === 1;
}

/**
 * The schedule type (service index) that applies on the given date. Every day of
 * the network's calendar maps to exactly one service; if none matches (e.g. a gap
 * in the feed) the first service is used as a sensible default.
 */
export function activeServiceForDate(date: Date): number {
	const index = services.findIndex((service) => serviceRunsOn(service, date));
	return index === -1 ? 0 : index;
}

/** The schedule type (service index) that applies to the real calendar day right now. */
export function activeServiceToday(): number {
	return activeServiceForDate(new Date());
}

export function secondsSinceMidnight(date: Date): number {
	return date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds();
}

export function formatTime(seconds: number): string {
	const total = ((seconds % DAY) + DAY) % DAY;
	const h24 = Math.floor(total / 3600);
	const m = Math.floor((total % 3600) / 60);
	const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
	return `${h12}:${m.toString().padStart(2, '0')} ${h24 < 12 ? 'am' : 'pm'}`;
}

/**
 * All boardable departures at a station for a given schedule type (service),
 * sorted by time. Times past midnight keep their raw value (e.g. 25:00) so the
 * late-night trains sort after the evening ones.
 */
export function departuresForService(stationIndex: number, serviceIndex: number): Departure[] {
	const result: Departure[] = [];
	for (let tripIndex = 0; tripIndex < trips.length; tripIndex++) {
		const [patternIndex, start, service] = trips[tripIndex];
		if (service !== serviceIndex) continue;
		const pattern = patterns[patternIndex];
		const position = pattern.stops.indexOf(stationIndex);
		if (position === -1 || position === pattern.stops.length - 1) continue;
		result.push({
			tripIndex,
			prevDay: 0,
			time: start + pattern.arr[position],
			route: pattern.route,
			origin: pattern.stops[0],
			destination: pattern.stops[pattern.stops.length - 1]
		});
	}
	return result.sort((a, b) => a.time - b.time);
}

export function tripStops(tripIndex: number, prevDay: 0 | 1): TripStop[] {
	const [patternIndex, start] = trips[tripIndex];
	const pattern = patterns[patternIndex];
	const offset = prevDay ? -DAY : 0;
	return pattern.stops.map((station, i) => ({
		station,
		arrival: start + pattern.arr[i] + offset
	}));
}

export function tripRoute(tripIndex: number): number {
	return patterns[trips[tripIndex][0]].route;
}

/**
 * Lines present at any station downstream of `stationIndex` on this trip, in the
 * direction of travel — including the trip's own route. Ordered by first
 * downstream appearance.
 */
export function downstreamTransferLines(tripIndex: number, stationIndex: number): number[] {
	const pattern = patterns[trips[tripIndex][0]];
	const position = pattern.stops.indexOf(stationIndex);
	if (position === -1) return [];
	const seen = new Set<number>();
	const result: number[] = [];
	for (let i = position + 1; i < pattern.stops.length; i++) {
		for (const line of stations[pattern.stops[i]].lines) {
			if (seen.has(line)) continue;
			seen.add(line);
			result.push(line);
		}
	}
	return result;
}
