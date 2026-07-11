<script lang="ts">
	import Fuse from 'fuse.js';
	import { SvelteSet } from 'svelte/reactivity';
	import { resolve } from '$app/paths';
	import { routes, services, stations, type Station } from '$lib/metro';
	import { favorites } from '$lib/favorites.svelte';
	import { schedule } from '$lib/schedule.svelte';
	import Icon from './Icon.svelte';
	import LineDots from './LineDots.svelte';

	let query = $state('');

	/** Route indices to filter by. Empty means no filter (show every line). */
	const selectedLines = new SvelteSet<number>();

	function toggleLine(line: number) {
		if (selectedLines.has(line)) selectedLines.delete(line);
		else selectedLines.add(line);
	}

	const fuse = new Fuse(stations, {
		keys: ['name'],
		threshold: 0.4,
		ignoreLocation: true
	});

	function matchesLines(station: Station): boolean {
		return selectedLines.size === 0 || station.lines.some((line) => selectedLines.has(line));
	}

	const results = $derived.by(() => {
		const q = query.trim();
		const base = q ? fuse.search(q).map((r) => r.item) : stations;
		return base.filter(matchesLines);
	});

	const favoriteStations = $derived(stations.filter((s) => favorites.has(s.id) && matchesLines(s)));

	const offToday = $derived(schedule.selected !== schedule.today);
</script>

{#snippet stationRow(station: Station)}
	<li class="flex items-center active:bg-neutral-50 dark:active:bg-neutral-800">
		<a href="{resolve('/')}?s={station.id}" class="flex flex-1 items-center gap-3 py-3 pr-1 pl-4">
			<LineDots lines={station.lines} class="h-2.5 w-2.5" />
			<span class="flex-1 text-sm font-medium">{station.name}</span>
			<Icon name="chevron-right" class="h-4 w-4 text-neutral-300 dark:text-neutral-600" />
		</a>
		<button
			type="button"
			onclick={() => favorites.toggle(station.id)}
			class="px-3 py-3 {favorites.has(station.id)
				? 'text-neutral-800 dark:text-neutral-200'
				: 'text-neutral-300 dark:text-neutral-600'}"
			aria-label={favorites.has(station.id)
				? `Remove ${station.name} from favorites`
				: `Add ${station.name} to favorites`}
			aria-pressed={favorites.has(station.id)}
		>
			<Icon name="star" class="h-5 w-5" filled={favorites.has(station.id)} />
		</button>
	</li>
{/snippet}

<header class="sticky top-0 z-10 bg-neutral-100/90 px-4 pt-5 pb-3 backdrop-blur dark:bg-neutral-950/90">
	<div class="flex items-center justify-between gap-2.5">
		<h1 class="text-xl leading-tight font-bold">Namma Metro Navigator</h1>
		<div class="flex items-center gap-1.5">
			{#if offToday}
				<button
					type="button"
					onclick={() => schedule.select(schedule.today)}
					class="rounded-full bg-neutral-800 px-2.5 py-1.5 text-xs font-semibold text-white active:bg-neutral-600 dark:bg-neutral-200 dark:text-neutral-900 dark:active:bg-neutral-400"
				>
					Today
				</button>
			{/if}
			<div class="relative">
				<span
					class="pointer-events-none absolute inset-y-0 left-3 flex items-center {offToday
						? 'text-neutral-600 dark:text-neutral-300'
						: 'text-neutral-400 dark:text-neutral-500'}"
				>
					<Icon name="calendar" class="h-4 w-4" />
				</span>
				<select
					value={schedule.selected}
					onchange={(event) => schedule.select(Number(event.currentTarget.value))}
					class="appearance-none rounded-full border py-1.5 pr-8 pl-9 text-sm font-semibold outline-none dark:[color-scheme:dark] {offToday
						? 'border-neutral-400 bg-white text-neutral-900 dark:border-neutral-500 dark:bg-neutral-800 dark:text-neutral-100'
						: 'border-neutral-200 bg-white focus:border-neutral-400 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100'}"
					aria-label="Schedule type"
				>
					{#each services as service, i (service.id)}
						<option value={i}>{service.name}</option>
					{/each}
				</select>
				<span
					class="pointer-events-none absolute inset-y-0 right-2.5 flex items-center {offToday
						? 'text-neutral-600 dark:text-neutral-300'
						: 'text-neutral-400 dark:text-neutral-500'}"
				>
					<Icon name="chevron-down" class="h-4 w-4" />
				</span>
			</div>
		</div>
	</div>

	<div class="mt-3 flex flex-wrap gap-1.5">
		{#each routes as route, i (route.id)}
			{@const active = selectedLines.size === 0 || selectedLines.has(i)}
			<button
				type="button"
				onclick={() => toggleLine(i)}
				aria-pressed={selectedLines.has(i)}
				class="rounded-full border px-2.5 py-0.5 text-xs font-semibold transition {active
					? 'border-transparent'
					: 'bg-white opacity-60 dark:bg-neutral-900'}"
				style={active
					? `background: ${route.color}; color: ${route.text}; border-color: ${route.color}`
					: `color: ${route.color}; border-color: ${route.color}`}
			>
				{route.name} Line
			</button>
		{/each}
	</div>

	<label class="relative mt-3 block">
		<span class="absolute inset-y-0 left-3 flex items-center text-neutral-400 dark:text-neutral-500">
			<Icon name="search" class="h-4 w-4" />
		</span>
		<input
			type="search"
			placeholder="Search stations"
			bind:value={query}
			class="w-full rounded-xl border border-neutral-200 bg-white py-2.5 pr-3 pl-9 text-sm outline-none focus:border-neutral-400 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-neutral-500"
		/>
	</label>
</header>

<main class="px-4 pb-8">
	{#if !query.trim() && favoriteStations.length > 0}
		<h2 class="px-1 pt-1 pb-1.5 text-[11px] font-semibold tracking-wide text-neutral-400 uppercase">
			Favorites
		</h2>
		<ul
			class="mb-5 divide-y divide-neutral-100 overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900"
		>
			{#each favoriteStations as station (station.id)}
				{@render stationRow(station)}
			{/each}
		</ul>
		<h2 class="px-1 pb-1.5 text-[11px] font-semibold tracking-wide text-neutral-400 uppercase">
			All stations
		</h2>
	{/if}

	<ul
		class="divide-y divide-neutral-100 overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900"
	>
		{#each results as station (station.id)}
			{@render stationRow(station)}
		{:else}
			<li class="px-4 py-8 text-center text-sm text-neutral-500">No stations match your filters</li>
		{/each}
	</ul>
</main>
