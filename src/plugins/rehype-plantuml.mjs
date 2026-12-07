import { visit } from "unist-util-visit";
import { isRemotePlantUMLUrl } from "./plantuml-encoder.js";

/**
 * rehype 插件：在 L5 阶段强制 fail-closed 边界。
 *
 * 当 PlantUML 默认关闭时，树中不会存在 `div.plantuml-container` 节点，
 * 本插件保持空操作且不注入任何客户端脚本（零 `plantuml-theme-switch.js` 输出）。
 * 若检测到残留或手工构造的 `div.plantuml-container`：
 * - 含外部远程 URL 时抛出 `PLANTUML_EXTERNAL_SERVICE_FORBIDDEN`
 * - 其余情况抛出 `PLANTUML_LOCAL_RENDERER_UNAVAILABLE`
 *
 * @returns {(tree: import('hast').Root) => void} rehype transformer
 */
export function rehypePlantuml() {
	return (tree) => {
		visit(tree, "element", (node) => {
			if (node.tagName !== "div" || !node.properties) {
				return;
			}
			const classProp = node.properties.className;
			const hasMarker = Array.isArray(classProp)
				? classProp.includes("plantuml-container")
				: typeof classProp === "string"
					? classProp.split(/\s+/).includes("plantuml-container")
					: false;
			if (!hasMarker) {
				return;
			}

			const lightSrc =
				node.properties["data-plantuml-light"] ||
				node.properties.dataPlantumlLight ||
				"";
			const darkSrc =
				node.properties["data-plantuml-dark"] ||
				node.properties.dataPlantumlDark ||
				"";

			if (isRemotePlantUMLUrl(lightSrc) || isRemotePlantUMLUrl(darkSrc)) {
				const err = new Error(
					"PLANTUML_EXTERNAL_SERVICE_FORBIDDEN: External PlantUML rendering service is forbidden.",
				);
				err.code = "PLANTUML_EXTERNAL_SERVICE_FORBIDDEN";
				throw err;
			}

			const err = new Error(
				"PLANTUML_LOCAL_RENDERER_UNAVAILABLE: Local PlantUML renderer is unavailable in L5 (OD-REM-05 Option A).",
			);
			err.code = "PLANTUML_LOCAL_RENDERER_UNAVAILABLE";
			throw err;
		});
	};
}
