import { unified } from "@astrojs/markdown-remark";
import { pluginCollapsibleSections } from "@expressive-code/plugin-collapsible-sections";
import { pluginLineNumbers } from "@expressive-code/plugin-line-numbers";
import expressiveCode from "astro-expressive-code";
import { pluginLanguageLogo } from "ec-lang-logo"; /* Language Logo */
import { pluginCollapsible } from "expressive-code-collapsible"; /* Collapsible */
import { pluginLanguageBadge } from "expressive-code-language-badge"; /* Language Badge */
import "katex/dist/contrib/mhchem.mjs"; // 加载 mhchem 扩展
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeCallouts from "rehype-callouts";
import rehypeCodeGroup from "rehype-code-group"; /* Tab 代码块 */
import { fullEmojiResolver } from "rehype-code-group/emoji";
import remarkPackageManagers from "rehype-code-group/package-managers";
import remarkCodeGroup from "rehype-code-group/remark";
import rehypeComponents from "rehype-components"; /* Render the custom directive content */
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import remarkAdmonitionToBlockquoteCallout from "remark-admonition-to-blockquote-callout";
import remarkDirective from "remark-directive"; /* Handle directives */
import remarkMath from "remark-math";
import remarkSectionize from "remark-sectionize";
import {
	expressiveCodeConfig,
	mermaidConfig,
	plantumlConfig,
	siteConfig,
} from "../config";
import I18nKey from "../i18n/i18nKey";
import { i18n } from "../i18n/translation";
import plantumlGrammar from "../plugins/plantuml-grammar.mjs";
import { GithubCardComponent } from "../plugins/rehype-component-github-card.mjs";
import { rehypeDiagramPanZoom } from "../plugins/rehype-diagram-panzoom.mjs";
import rehypeEmailProtection from "../plugins/rehype-email-protection.mjs";
import rehypeExternalLinks from "../plugins/rehype-external-links.mjs";
import rehypeFigure from "../plugins/rehype-figure.mjs";
import rehypeImageReferrerPolicy from "../plugins/rehype-image-referrerpolicy.mjs";
import { rehypeMermaid } from "../plugins/rehype-mermaid.mjs";
import { rehypePlantuml } from "../plugins/rehype-plantuml.mjs";
import { parseDirectiveNode } from "../plugins/remark-directive-rehype.js";
import { remarkExcerpt } from "../plugins/remark-excerpt.js";
import { remarkImageGrid } from "../plugins/remark-image-grid.js";
import { remarkMermaid } from "../plugins/remark-mermaid.js";
import { remarkPlantuml } from "../plugins/remark-plantuml.js";
import { remarkReadingTime } from "../plugins/remark-reading-time.mjs";
import { remarkWikiLink } from "../plugins/remark-wiki-link.js";

export function themeExpressiveCode() {
	return expressiveCode({
		shiki: { langs: [plantumlGrammar] },
		themes: [expressiveCodeConfig.darkTheme, expressiveCodeConfig.lightTheme],
		useDarkModeMediaQuery: false,
		themeCssSelector: (theme) => `[data-theme='${theme.name}']`,
		plugins: [
			// pluginLanguageBadge 配置 - 从expressiveCodeConfig读取设置
			...(expressiveCodeConfig.pluginLanguageBadge?.enable === true
				? [pluginLanguageBadge()]
				: []),
			// pluginLanguageLogo 配置 - 从expressiveCodeConfig读取设置
			...(expressiveCodeConfig.pluginLanguageLogo?.enable === true
				? [
						pluginLanguageLogo({
							color: expressiveCodeConfig.pluginLanguageLogo.color ?? "mono",
							excludedLangs:
								expressiveCodeConfig.pluginLanguageLogo.excludedLangs ?? [],
						}),
					]
				: []),
			pluginCollapsibleSections(),
			pluginLineNumbers(),
			// pluginCollapsible 配置 - 从expressiveCodeConfig读取设置，使用i18n文本
			...(expressiveCodeConfig.pluginCollapsible?.enable === true
				? [
						pluginCollapsible({
							lineThreshold:
								expressiveCodeConfig.pluginCollapsible.lineThreshold || 15,
							previewLines:
								expressiveCodeConfig.pluginCollapsible.previewLines || 8,
							defaultCollapsed:
								expressiveCodeConfig.pluginCollapsible.defaultCollapsed ?? true,
							expandButtonText: i18n(I18nKey.codeCollapsibleShowMore),
							collapseButtonText: i18n(I18nKey.codeCollapsibleShowLess),
							expandedAnnouncement: i18n(I18nKey.codeCollapsibleExpanded),
							collapsedAnnouncement: i18n(I18nKey.codeCollapsibleCollapsed),
						}),
					]
				: []),
		],
		defaultProps: {
			wrap: false,
			overridesByLang: {
				shellsession: {
					showLineNumbers: false,
				},
			},
		},
		styleOverrides: {
			borderRadius: "0.75rem",
			codeFontSize: "0.875rem",
			codeFontFamily:
				"var(--font-code, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace)",
			codeLineHeight: "1.5rem",
			frames: {},
			textMarkers: {
				delHue: 0,
				insHue: 180,
				markHue: 250,
			},
			languageBadge: {
				fontSize: "0.75rem",
				fontWeight: "bold",
				borderRadius: "0.25rem",
				opacity: "1",
				borderWidth: "0px",
				borderColor: "transparent",
			},
		},
		frames: {
			// 保留原生复制按钮，外观由 src/styles/expressive-code.css 覆盖成主题风格
			showCopyToClipboardButton: true,
		},
	});
}

export function themeMarkdown(postsDir = undefined) {
	return {
		processor: unified({
			remarkPlugins: [
				remarkPackageManagers,
				remarkCodeGroup,
				...(siteConfig.post.rehypeCallouts.enablePythonMarkdownAdmonitions !==
				false
					? [remarkAdmonitionToBlockquoteCallout]
					: []),
				remarkMath,
				remarkReadingTime,
				[remarkWikiLink, { postsDir }],
				remarkImageGrid,
				remarkExcerpt,
				remarkDirective,
				remarkSectionize,
				parseDirectiveNode,
				remarkMermaid,
				[remarkPlantuml, plantumlConfig],
			],
			rehypePlugins: [
				rehypeKatex,
				[rehypeCallouts, { theme: siteConfig.post.rehypeCallouts.theme }],
				rehypeSlug,
				[rehypeCodeGroup, { assets: "none", labelResolver: fullEmojiResolver }],
				[rehypeMermaid, mermaidConfig],
				rehypePlantuml,
				rehypeDiagramPanZoom,
				rehypeFigure,
				[
					rehypeImageReferrerPolicy,
					{ domains: siteConfig.imageOptimization?.noReferrerDomains || [] },
				],
				[rehypeExternalLinks, { siteUrl: siteConfig.site_url }],
				[rehypeEmailProtection, { method: "base64" }], // 邮箱保护插件，支持 'base64' 或 'rot13'
				[
					rehypeComponents,
					{
						components: {
							github: GithubCardComponent,
						},
					},
				],
				[
					rehypeAutolinkHeadings,
					{
						behavior: "append",
						properties: {
							className: ["anchor"],
						},
						content: {
							type: "element",
							tagName: "span",
							properties: {
								className: ["anchor-icon"],
								"data-pagefind-ignore": true,
							},
							children: [
								{
									type: "text",
									value: "#",
								},
							],
						},
					},
				],
			],
		}),
	};
}
