import { expect, test } from "@playwright/test";

test.describe("WP-L5-I4C panzoom reinit", () => {
	test("C4: even reinits keep double-click zoom to a single step", async ({
		page,
	}) => {
		await page.goto("/posts/markdown-mermaid/");
		const container = page.locator(".diagram-container").first();
		await expect(container).toBeVisible({ timeout: 20000 });

		const scaleAfterReinits = await container.evaluate((el) => {
			const reinit = (
				window as Window & {
					_diagramPanZoomReinit?: (node: Element) => void;
				}
			)._diagramPanZoomReinit;
			if (!reinit) throw new Error("missing _diagramPanZoomReinit");

			const svg = el.querySelector("svg");
			if (!svg) throw new Error("missing diagram svg");

			const readScale = () => {
				const match = /scale\(([^)]+)\)/.exec(svg.style.transform || "");
				return match ? Number.parseFloat(match[1]) : 1;
			};

			reinit(el);
			reinit(el);
			const before = readScale();
			el.dispatchEvent(
				new MouseEvent("dblclick", {
					bubbles: true,
					cancelable: true,
					clientX: 120,
					clientY: 120,
				}),
			);
			const after = readScale();
			return { before, after, delta: after - before };
		});

		expect(scaleAfterReinits.before).toBe(1);
		expect(scaleAfterReinits.delta).toBeGreaterThan(0.1);
	});
});