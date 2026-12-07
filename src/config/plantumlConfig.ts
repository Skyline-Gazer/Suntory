import type { PlantUMLConfig } from "../types/plantumlConfig";

/**
 * PlantUML 图表渲染配置
 *
 * 默认关闭（`enable: false`），`plantuml` 代码块由 Expressive Code 以普通代码高亮渲染，
 * 不产生任何外部网络请求、额外 DOM 或客户端脚本。
 *
 * 禁止使用任何外部 PlantUML 渲染服务（例如 `http(s)://` 或协议相对 `//` 远程地址）；
 * 启用远程地址将触发 `PLANTUML_EXTERNAL_SERVICE_FORBIDDEN`。
 * 本地渲染器支持延后至后续阶段，当前启用将触发 `PLANTUML_LOCAL_RENDERER_UNAVAILABLE`。
 */
export const plantumlConfig: PlantUMLConfig = {
	/**
	 * 是否启用 PlantUML 渲染能力。
	 * 默认关闭；关闭时 `plantuml` 代码块退化为普通代码高亮，由 Expressive Code 处理。
	 */
	enable: false,

	/**
	 * PlantUML 服务地址（必须留空；禁止配置任何外部远程渲染服务 URL）。
	 */
	server: "",

	/**
	 * 亮色模式下注入到 PlantUML 源码的主题名（对应 `!theme <name>`）。
	 * 留空字符串表示不注入任何主题，使用 PlantUML 默认外观。
	 */
	lightTheme: "",

	/**
	 * 暗色模式下注入到 PlantUML 源码的主题名（对应 `!theme <name>`）。
	 * 留空字符串表示不注入主题；默认使用内置的 `cyborg` 暗色主题。
	 */
	darkTheme: "cyborg",
};
