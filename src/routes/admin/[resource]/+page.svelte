<script lang="ts">
	import AdminContentPage from '#lib/components/AdminContentPage.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<AdminContentPage {data} {form} />
