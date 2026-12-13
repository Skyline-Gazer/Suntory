<script lang="ts">
import TabNav from "@/components/common/TabNav.svelte";

const tabs = [
	{ id: "wp-l5-i4b-a", name: "Probe A" },
	{ id: "wp-l5-i4b-b", name: "Probe B" },
];

let activeTab = $state("wp-l5-i4b-a");
</script>

<div data-wp-l5-i4b-tabnav-probe>
	<TabNav {tabs} {activeTab} onTabChange={(id) => (activeTab = id)} useHash={false} />
</div>