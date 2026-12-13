// Preload module for D3: replaces globalThis.fetch for Bilibili API URLs only.
const bilibiliApiPrefix =
	"https://api.bilibili.com/x/space/bangumi/follow/list";

const mode = process.env.WP_L5_I4D_BILIBILI_STUB ?? "fail-http";

const originalFetch = globalThis.fetch.bind(globalThis);

globalThis.fetch = async (input, init) => {
	const url = input instanceof Request ? input.url : String(input);
	if (!url.startsWith(bilibiliApiPrefix)) {
		return originalFetch(input, init);
	}
	console.error(
		`Bilibili fixture request: type=${new URL(url).searchParams.get("type")}`,
	);
	if (mode === "fail-http") {
		return Response.json(
			{ code: 0, data: { list: [], total: 0 } },
			{ status: 503 },
		);
	}
	if (mode === "fail-code") {
		return new Response(JSON.stringify({ code: -412, message: "stub" }), {
			status: 200,
			headers: { "content-type": "application/json" },
		});
	}
	if (mode === "empty-ok") {
		return new Response(
			JSON.stringify({
				code: 0,
				data: { list: [], total: 0 },
			}),
			{ status: 200, headers: { "content-type": "application/json" } },
		);
	}
	throw new Error(`Unknown WP_L5_I4D_BILIBILI_STUB mode: ${mode}`);
};
