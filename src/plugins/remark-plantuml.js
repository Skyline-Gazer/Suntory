import { isRemotePlantUMLUrl } from "./plantuml-encoder.js";

/**
 * @typedef {Object} RemarkPlantumlOptions
 * @property {boolean} [enable=false] 是否启用 PlantUML 处理，false 时 plantuml 代码块原样交给 Expressive Code 处理
 * @property {string} [server=""] PlantUML 服务地址（禁止任何外部远程 URL）
 * @property {string} [lightTheme=""] 亮色模式注入的 PlantUML 主题名，空串不注入
 * @property {string} [darkTheme=""] 暗色模式注入的 PlantUML 主题名，空串不注入
 */

/** @type {RemarkPlantumlOptions} */
const DEFAULT_OPTIONS = {
	enable: false,
	server: "",
	lightTheme: "",
	darkTheme: "",
};

/**
 * PlantUML remark 插件（L5 默认关闭 + fail-closed 边界）：
 * - 默认 `enable: false` 时不做任何节点改写，` ```plantuml ` 代码块交由 Expressive Code 正常高亮。
 * - `enable: true` 且配置了任何外部远程 URL（`http(s):`、协议相对 `//` 等）时，
 *   立即抛出 `PLANTUML_EXTERNAL_SERVICE_FORBIDDEN`。
 * - `enable: true` 且无本地渲染器时（OD-REM-05 Option A），
 *   立即抛出 `PLANTUML_LOCAL_RENDERER_UNAVAILABLE`。
 *
 * @param {RemarkPlantumlOptions} [options] 插件选项
 * @returns {(tree: import('mdast').Root) => void} remark transformer
 */
export function remarkPlantuml(options = {}) {
	const config = { ...DEFAULT_OPTIONS, ...options };

	if (config.enable) {
		if (isRemotePlantUMLUrl(config.server)) {
			const err = new Error(
				`PLANTUML_EXTERNAL_SERVICE_FORBIDDEN: External PlantUML rendering service is forbidden (${String(config.server).trim()}).`,
			);
			err.code = "PLANTUML_EXTERNAL_SERVICE_FORBIDDEN";
			throw err;
		}
		const err = new Error(
			"PLANTUML_LOCAL_RENDERER_UNAVAILABLE: PlantUML rendering is enabled, but no local PlantUML renderer is available in L5 (OD-REM-05 Option A). Set plantumlConfig.enable = false.",
		);
		err.code = "PLANTUML_LOCAL_RENDERER_UNAVAILABLE";
		throw err;
	}

	return () => {};
}
