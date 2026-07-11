<script lang="ts">
	import { browser } from '$app/environment';
	import { page } from '$app/state';
	import { stations, tripCount } from '$lib/metro';
	import StationList from '$lib/components/StationList.svelte';
	import Departures from '$lib/components/Departures.svelte';
	import TripDetail from '$lib/components/TripDetail.svelte';

	const params = $derived(browser ? page.url.searchParams : new URLSearchParams());

	const stationIndex = $derived.by(() => {
		const id = params.get('s');
		if (!id) return null;
		const index = stations.findIndex((s) => s.id === id);
		return index === -1 ? null : index;
	});

	const tripIndex = $derived.by(() => {
		const raw = params.get('t');
		if (raw === null) return null;
		const index = Number(raw);
		return Number.isInteger(index) && index >= 0 && index < tripCount ? index : null;
	});

	const prevDay = $derived(params.get('p') === '1' ? 1 : 0);

	const initialCutoff = $derived.by(() => {
		const raw = params.get('at');
		if (raw === null) return null;
		const seconds = Number(raw);
		return Number.isFinite(seconds) ? seconds : null;
	});
</script>

<svelte:head>
	<title>Namma Metro Navigator</title>
	<meta
		name="description"
		content="Minimalistic and opinionated app for navigating the Namma Metro subway network"
	/>
</svelte:head>

{#if stationIndex !== null && tripIndex !== null}
	<TripDetail {tripIndex} {prevDay} {stationIndex} />
{:else if stationIndex !== null}
	<Departures {stationIndex} {initialCutoff} />
{:else}
	<StationList />
{/if}
