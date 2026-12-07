/**
 * PlantUML 图表渲染配置
 *
 * 控制 markdown 文章中 ` ```plantuml ` 代码块的渲染策略。
 * 默认关闭；禁止使用任何外部 PlantUML 远程渲染服务。
 */
export type PlantUMLConfig = {
	/** 是否启用 PlantUML 渲染能力；默认关闭，关闭时 plantuml 代码块退化为普通代码高亮 */
	enable: boolean;
	/** PlantUML 服务地址；默认留空，禁止配置任何外部 http(s):// 或 // 远程服务地址 */
	server: string;
	/** 亮色模式下注入的 PlantUML 主题名；空字符串表示不注入 */
	lightTheme: string;
	/** 暗色模式下注入的 PlantUML 主题名；空字符串表示不注入 */
	darkTheme: string;
};
