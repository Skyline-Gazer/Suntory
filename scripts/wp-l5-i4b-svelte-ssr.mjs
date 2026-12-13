import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { render } from "svelte/server";

const require = createRequire(import.meta.url);
const astroSvelteRoot = require.resolve("@astrojs/svelte");
const { createServer } = await import(
	require.resolve("vite", { paths: [require.resolve("astro")] })
);
const { svelte } = await import(
	require.resolve("@sveltejs/vite-plugin-svelte", {
		paths: [astroSvelteRoot],
	})
);

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
let viteServer;

export async function renderTabNavMarkup(props) {
	if (!viteServer) {
		viteServer = await createServer({
			root: projectRoot,
			resolve: {
				alias: {
					"@": fileURLToPath(new URL("../src/", import.meta.url)),
					"@components": fileURLToPath(
						new URL("../src/components/", import.meta.url),
					),
				},
			},
			plugins: [
				svelte({
					compilerOptions: { runes: true, dev: false },
				}),
			],
			mode: "production",
			server: { middlewareMode: true },
			appType: "custom",
		});
	}
	const mod = await viteServer.ssrLoadModule(
		`${projectRoot}src/components/common/TabNav.svelte`,
	);
	const TabNav = mod.default;
	const { body } = render(TabNav, { props });
	return body;
}

export async function closeSvelteSsr() {
	if (viteServer) {
		await viteServer.close();
		viteServer = undefined;
	}
}
