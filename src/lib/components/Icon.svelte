<script lang="ts">
	const paths: Record<string, string> = {
		search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
		'chevron-left': 'M15 18l-6-6 6-6',
		'chevron-right': 'M9 18l6-6-6-6',
		'chevron-down': 'M6 9l6 6 6-6',
		clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
		calendar:
			'M7 3v3M17 3v3M4 8.5h16M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
		'arrow-right': 'M5 12h14M12 5l7 7-7 7',
		train:
			'M8 3h8a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM5 10.5h14M9 15h.01M15 15h.01M8.5 18 7 21M15.5 18l1.5 3',
		moon: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z',
		star: 'M12 2.5l2.9 5.88 6.49.94-4.7 4.58 1.11 6.46L12 17.31 6.2 20.36l1.11-6.46-4.7-4.58 6.49-.94z'
	};

	let {
		name,
		class: className = 'h-5 w-5',
		filled = false,
		strokeWidth = 2
	}: { name: string; class?: string; filled?: boolean; strokeWidth?: number } = $props();
</script>

<svg
	class={className}
	viewBox="0 0 24 24"
	fill={filled ? 'currentColor' : 'none'}
	stroke="currentColor"
	stroke-width={strokeWidth}
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	<path d={paths[name]} />
</svg>
