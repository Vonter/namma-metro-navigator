<script lang="ts">
	import {
		departuresForService,
		downstreamTransferLines,
		formatTime,
		isTerminalStation,
		routes,
		secondsSinceMidnight,
		stations
	} from '$lib/metro';
	import { resolve } from '$app/paths';
	import { favorites } from '$lib/favorites.svelte';
	import { schedule } from '$lib/schedule.svelte';
	import Icon from './Icon.svelte';
	import LineDots from './LineDots.svelte';

	let { stationIndex, initialCutoff = null }: { stationIndex: number; initialCutoff?: number | null } =
		$props();

	const DAY = 86400;

	const station = $derived(stations[stationIndex]);

	let now = $state(new Date());
	$effect(() => {
		const id = setInterval(() => (now = new Date()), 30_000);
		return () => clearInterval(id);
	});

	// svelte-ignore state_referenced_locally
	let customCutoff = $state<number | null>(initialCutoff);
	const cutoff = $derived(customCutoff ?? secondsSinceMidnight(now));

	const departures = $derived(departuresForService(stationIndex, schedule.selected));
	const upcoming = $derived(departures.filter((d) => d.time >= cutoff));

	let limit = $state(50);
	const shown = $derived(upcoming.slice(0, limit));

	const cutoffInputValue = $derived.by(() => {
		const h = Math.floor(cutoff / 3600);
		const m = Math.floor((cutoff % 3600) / 60);
		return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
	});

	function onTimeInput(event: Event) {
		const value = (event.currentTarget as HTMLInputElement).value;
		if (!value) {
			customCutoff = null;
			return;
		}
		const [h, m] = value.split(':').map(Number);
		customCutoff = h * 3600 + m * 60;
		limit = 50;
	}

	function shiftCutoff(deltaMinutes: number) {
		const next = cutoff + deltaMinutes * 60;
		customCutoff = Math.max(0, Math.min(next, DAY - 60));
		limit = 50;
	}

	function stationClass(index: number, role: 'origin' | 'destination'): string {
		// Special (non-terminal short-turn) endpoints get the heaviest weight; among the
		// ordinary terminals, origins are lightest and destinations sit in between.
		if (!isTerminalStation(index)) {
			return 'font-extrabold text-neutral-900 dark:text-neutral-100';
		}
		const weight = role === 'origin' ? 'font-normal text-neutral-500 dark:text-neutral-400' : 'font-extrabold text-neutral-900 dark:text-neutral-100';
		return `${weight}`;
	}
</script>

<header
	class="sticky top-0 z-10 bg-neutral-100/90 px-4 pt-4 pb-3 backdrop-blur dark:bg-neutral-950/90"
>
	<div class="flex items-center gap-2">
		<a
			href={resolve('/')}
			class="-ml-2 rounded-full p-2 active:bg-neutral-200 dark:active:bg-neutral-800"
			aria-label="All stations"
		>
			<Icon name="chevron-left" class="h-5 w-5" />
		</a>
		<h1 class="flex-1 truncate text-lg font-bold">
			{station.name}
		</h1>
		<LineDots lines={station.lines} class="h-2.5 w-2.5" />
		<button
			type="button"
			onclick={() => favorites.toggle(station.id)}
			class="-mr-2 rounded-full p-2 active:bg-neutral-200 dark:active:bg-neutral-800 {favorites.has(
				station.id
			)
				? 'text-neutral-800 dark:text-neutral-200'
				: 'text-neutral-300 dark:text-neutral-600'}"
			aria-label={favorites.has(station.id) ? 'Remove from favorites' : 'Add to favorites'}
			aria-pressed={favorites.has(station.id)}
		>
			<Icon name="star" class="h-5 w-5" filled={favorites.has(station.id)} />
		</button>
	</div>

	<div class="mt-2 flex items-center gap-2 text-sm">
		<span class="flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400">
			<Icon name="clock" class="h-4 w-4" />
		</span>
		<input
			type="time"
			value={cutoffInputValue}
			oninput={onTimeInput}
			class="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-sm tabular-nums dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:[color-scheme:dark]"
		/>
		<div
			class="ml-auto inline-flex items-center divide-x divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200 bg-white text-xs font-semibold dark:divide-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
		>
			<button
				type="button"
				onclick={() => shiftCutoff(-15)}
				class="px-2.5 py-1 tabular-nums active:bg-neutral-100 dark:active:bg-neutral-700"
			>
				−15
			</button>
			<button
				type="button"
				onclick={() => (customCutoff = null)}
				class="px-2.5 py-1 active:bg-neutral-100 dark:active:bg-neutral-700 {customCutoff === null
					? 'text-neutral-400 dark:text-neutral-500'
					: 'text-neutral-800 dark:text-neutral-200'}"
				disabled={customCutoff === null}
			>
				Now
			</button>
			<button
				type="button"
				onclick={() => shiftCutoff(15)}
				class="px-2.5 py-1 tabular-nums active:bg-neutral-100 dark:active:bg-neutral-700"
			>
				+15
			</button>
		</div>
	</div>
</header>

<main class="px-4 pb-8">
	{#if shown.length > 0}
		<div
			class="grid grid-cols-[1fr_auto_auto_auto_1fr] gap-x-1.5 px-4 pt-1 pb-2 font-mono text-[10px] leading-none font-semibold tracking-[0.18em] text-neutral-400 uppercase dark:text-neutral-500"
		>
			<span>From</span>
			<span></span>
			<span class="text-center tracking-[0.16em] text-neutral-500 dark:text-neutral-400">Arrives</span>
			<span></span>
			<span class="text-right">Towards</span>
		</div>
		<div
			class="border border-neutral-300 bg-white font-mono shadow-sm dark:border-neutral-800 dark:bg-neutral-950 dark:shadow-lg dark:shadow-black/40"
		>
			<ul class="divide-y divide-neutral-200 dark:divide-neutral-800/80">
				{#each shown as departure (departure.tripIndex + '-' + departure.prevDay)}
					{@const downstream = downstreamTransferLines(departure.tripIndex, stationIndex)}
					<li>
						<a
							href="{resolve('/')}?s={station.id}&t={departure.tripIndex}&p={departure.prevDay}"
							class="flex items-stretch active:bg-neutral-100 dark:active:bg-neutral-900"
						>
							{@render lineBar([departure.route])}
							<div
								class="grid flex-1 grid-cols-[1fr_auto_auto_auto_1fr] items-center gap-x-1.5 py-2.5 pr-3 pl-3"
							>
								<span
									class="truncate font-sans text-xs {stationClass(departure.origin, 'origin')}"
								>
									{stations[departure.origin].name}
								</span>
								<Icon name="arrow-right" strokeWidth={3} class="h-3.5 w-3.5 shrink-0 text-neutral-400 dark:text-neutral-600" />
								<span
									class="text-center text-[15px] font-bold tabular-nums uppercase"
								>
									{formatTime(departure.time)}
								</span>
								<Icon name="arrow-right" strokeWidth={3} class="h-3.5 w-3.5 shrink-0 text-neutral-400 dark:text-neutral-600" />
								<span class="flex min-w-0 items-center justify-end gap-1.5">
									<span
										class="truncate font-sans text-xs {stationClass(departure.destination, 'destination')}"
									>
										{stations[departure.destination].name}
									</span>
									{#if downstream.length > 0}
										<LineDots lines={downstream} class="h-2 w-2" />
									{/if}
								</span>
							</div>
						</a>
					</li>
				{/each}
			</ul>
		</div>
		{#if upcoming.length > shown.length}
			<button
				onclick={() => (limit += 50)}
				class="mt-3 w-full border border-neutral-300 bg-white py-2.5 text-xs font-semibold text-neutral-700 transition-colors active:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:font-mono dark:tracking-[0.18em] dark:text-neutral-300 dark:uppercase dark:shadow-lg dark:shadow-black/30 dark:active:border-neutral-600 dark:active:bg-neutral-800 dark:active:text-neutral-100"
			>
				Show later trains ({upcoming.length - shown.length} more)
			</button>
		{/if}
	{:else}
		<div
			class="border border-neutral-300 bg-white px-4 py-12 text-center font-mono shadow-sm dark:border-neutral-800 dark:bg-neutral-950 dark:shadow-lg dark:shadow-black/40"
		>
			<Icon name="moon" class="mx-auto h-8 w-8 text-neutral-300 dark:text-neutral-700" />
			<p class="mt-3 text-sm font-semibold text-neutral-700 dark:text-neutral-300">
				No more trains today
			</p>
			<p class="mt-1 text-xs text-neutral-500">Pick an earlier time above to see past departures.</p>
		</div>
	{/if}
</main>

{#snippet lineBar(lines: number[])}
	<span class="flex w-1.5 flex-col overflow-hidden">
		{#each lines as line (line)}
			<span class="flex-1" style="background: {routes[line].color}"></span>
		{/each}
	</span>
{/snippet}
