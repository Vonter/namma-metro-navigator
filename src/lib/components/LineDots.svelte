<script lang="ts">
	import { routes } from '$lib/metro';

	let { lines, class: className = 'h-2 w-2' }: { lines: number[]; class?: string } = $props();
</script>

<span class="inline-flex items-center gap-1">
	{#each lines as line (line)}
		<span
			class="inline-block rounded-full {className}"
			style="background: {routes[line].color}"
			role="img"
			aria-label="{routes[line].name} Line"
		></span>
	{/each}
</span>
