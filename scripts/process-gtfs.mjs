import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const zipPath = join(root, 'static', 'bmrcl.zip');
const outPath = join(root, 'src', 'lib', 'data.json');

function readGtfsFile(name) {
	return execFileSync('unzip', ['-p', zipPath, name], {
		encoding: 'utf8',
		maxBuffer: 64 * 1024 * 1024
	});
}

function parseCsv(text) {
	const rows = [];
	let row = [];
	let field = '';
	let inQuotes = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (inQuotes) {
			if (c === '"') {
				if (text[i + 1] === '"') {
					field += '"';
					i++;
				} else {
					inQuotes = false;
				}
			} else {
				field += c;
			}
		} else if (c === '"') {
			inQuotes = true;
		} else if (c === ',') {
			row.push(field);
			field = '';
		} else if (c === '\n' || c === '\r') {
			if (field !== '' || row.length > 0) {
				row.push(field);
				rows.push(row);
				row = [];
				field = '';
			}
		} else {
			field += c;
		}
	}
	if (field !== '' || row.length > 0) {
		row.push(field);
		rows.push(row);
	}
	const header = rows[0];
	return rows.slice(1).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])));
}

const toSeconds = (hms) => {
	const [h, m, s] = hms.split(':').map(Number);
	return h * 3600 + m * 60 + s;
};

const stops = parseCsv(readGtfsFile('stops.txt'));
const routesRaw = parseCsv(readGtfsFile('routes.txt'));
const tripsRaw = parseCsv(readGtfsFile('trips.txt'));
const stopTimesRaw = parseCsv(readGtfsFile('stop_times.txt'));
const calendar = parseCsv(readGtfsFile('calendar.txt'));
const calendarDates = parseCsv(readGtfsFile('calendar_dates.txt'));
const feedInfo = parseCsv(readGtfsFile('feed_info.txt'))[0];

const routes = routesRaw.map((r) => ({
	id: r.route_id,
	name: r.route_short_name,
	color: '#' + r.route_color,
	text: '#' + (r.route_text_color || '000000')
}));
const routeIndex = new Map(routes.map((r, i) => [r.id, i]));

const stationRows = stops.filter((s) => s.location_type === '1');
stationRows.sort((a, b) => a.stop_name.localeCompare(b.stop_name));
const stations = stationRows.map((s) => ({ id: s.stop_id, name: s.stop_name, lines: new Set() }));
const stationIndex = new Map(stations.map((s, i) => [s.id, i]));
const platformToStation = new Map();
for (const s of stops) {
	if (s.parent_station && stationIndex.has(s.parent_station)) {
		platformToStation.set(s.stop_id, stationIndex.get(s.parent_station));
	}
}

const dayColumns = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const titleCase = (s) => s.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const services = calendar.map((c) => ({
	id: c.service_id,
	name: titleCase(c.service_id),
	days: dayColumns.map((d) => Number(c[d])),
	added: [],
	removed: []
}));
const serviceIndex = new Map(services.map((s, i) => [s.id, i]));
for (const e of calendarDates) {
	const svc = services[serviceIndex.get(e.service_id)];
	(e.exception_type === '1' ? svc.added : svc.removed).push(e.date);
}

const stopTimesByTrip = new Map();
for (const st of stopTimesRaw) {
	let list = stopTimesByTrip.get(st.trip_id);
	if (!list) stopTimesByTrip.set(st.trip_id, (list = []));
	list.push(st);
}

const patterns = [];
const patternKeys = new Map();
const trips = [];
let skipped = 0;

for (const trip of tripsRaw) {
	const stopTimes = stopTimesByTrip.get(trip.trip_id);
	if (!stopTimes) {
		skipped++;
		continue;
	}
	stopTimes.sort((a, b) => Number(a.stop_sequence) - Number(b.stop_sequence));
	const start = toSeconds(stopTimes[0].arrival_time);
	const stopIdxs = stopTimes.map((st) => {
		const idx = platformToStation.get(st.stop_id);
		if (idx === undefined) throw new Error(`No parent station for stop ${st.stop_id}`);
		return idx;
	});
	const arr = stopTimes.map((st) => toSeconds(st.arrival_time) - start);
	const dep = stopTimes.map((st) => toSeconds(st.departure_time) - start);
	const routeIdx = routeIndex.get(trip.route_id);
	const key = routeIdx + '|' + stopIdxs.join() + '|' + arr.join() + '|' + dep.join();
	let patternIdx = patternKeys.get(key);
	if (patternIdx === undefined) {
		patternIdx = patterns.length;
		patternKeys.set(key, patternIdx);
		patterns.push({ route: routeIdx, stops: stopIdxs, arr, dep });
		for (const idx of stopIdxs) stations[idx].lines.add(routeIdx);
	}
	trips.push([patternIdx, start, serviceIndex.get(trip.service_id)]);
}

trips.sort((a, b) => a[1] - b[1]);

const data = {
	feedVersion: feedInfo.feed_version,
	routes,
	stations: stations.map((s) => ({ id: s.id, name: s.name, lines: [...s.lines].sort() })),
	services,
	patterns,
	trips
};

writeFileSync(outPath, JSON.stringify(data));
console.log(
	`Wrote ${outPath}: ${stations.length} stations, ${routes.length} routes, ` +
		`${patterns.length} patterns, ${trips.length} trips (${skipped} skipped), ` +
		`${(JSON.stringify(data).length / 1024).toFixed(0)} KB`
);
