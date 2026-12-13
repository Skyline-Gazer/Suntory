// LQIP 方案来源: https://blog.cosine.ren/post/astro-lqip-implementation

import fs from "node:fs/promises";
import path from "node:path";
import { glob } from "glob";
import sharp from "sharp";

const SRC_DIR = "src";
const PUBLIC_DIR = "public";
const DEFAULT_OUTPUT_FILE = "src/constants/lqips.json";
// 需要忽略的目录（相对于项目根目录）
const IGNORE_DIRS = [
	"public/favicon/**",
	"public/pio/**",
	"public/assets/images/effects/**",
	"public/assets/music/**",
	"public/vndb-covers/**",
];

interface RgbColor {
	r: number;
	g: number;
	b: number;
}

type LqipMap = Record<string, string>;

function rgbToHex(color: RgbColor): string {
	const hex = (n: number) => n.toString(16).padStart(2, "0");
	return `#${hex(color.r)}${hex(color.g)}${hex(color.b)}`;
}

async function processImage(imagePath: string): Promise<string | null> {
	try {
		const { data, info } = await sharp(imagePath)
			.resize(2, 2, { fit: "fill" })
			.raw()
			.toBuffer({ resolveWithObject: true });

		const channels = info.channels;
		const colors: RgbColor[] = [];

		for (let i = 0; i < 4; i++) {
			const offset = i * channels;
			colors.push({
				r: data[offset],
				g: data[offset + 1],
				b: data[offset + 2],
			});
		}

		// 使用 corners[0], [1], [3] 生成 135deg 斜向渐变
		const compact = `${rgbToHex(colors[0]).slice(1)}${rgbToHex(colors[1]).slice(1)}${rgbToHex(colors[3]).slice(1)}`;
		return compact;
	} catch (error) {
		console.error(`Error processing ${imagePath}:`, error);
		return null;
	}
}

function filePathToKey(filePath: string, projectRoot: string): string {
	const publicDir = path.join(projectRoot, PUBLIC_DIR);
	const srcDir = path.join(projectRoot, SRC_DIR);
	if (filePath.startsWith(publicDir)) {
		return `public:${path.relative(publicDir, filePath).replace(/\\/g, "/")}`;
	}
	return `src:${path.relative(srcDir, filePath).replace(/\\/g, "/")}`;
}

export interface GenerateLqipsOptions {
	projectRoot?: string;
	outputFile?: string;
}

/** Recompute LQIP placeholders for every image; stale keys are removed. */
export async function generateLqips(
	options: GenerateLqipsOptions = {},
): Promise<LqipMap> {
	const projectRoot = path.resolve(
		options.projectRoot ?? process.env.LQIP_PROJECT_ROOT ?? process.cwd(),
	);
	const outputFile = path.resolve(
		options.outputFile ??
			process.env.LQIP_OUTPUT_FILE ??
			path.join(projectRoot, DEFAULT_OUTPUT_FILE),
	);

	const files = await glob("{src,public}/**/*.{png,jpg,jpeg,webp,avif}", {
		cwd: projectRoot,
		ignore: IGNORE_DIRS,
		absolute: true,
	});

	if (files.length === 0) {
		console.log("No image files found.");
		const dir = path.dirname(outputFile);
		await fs.mkdir(dir, { recursive: true });
		await fs.writeFile(outputFile, `${JSON.stringify({}, null, 2)}\n`, "utf-8");
		return {};
	}

	let existing: LqipMap = {};
	try {
		existing = JSON.parse(
			await fs.readFile(outputFile, "utf-8"),
		) as LqipMap;
	} catch {
		// 首次生成或旧文件损坏时从空表开始
	}

	const lqips: LqipMap = { ...existing };
	const seen = new Set<string>();
	let processed = 0;

	for (const file of files.sort()) {
		const filePath = path.resolve(file);
		const key = filePathToKey(filePath, projectRoot);
		seen.add(key);
		process.stdout.write(`\rProcessing ${processed + 1}/${files.length}...`);
		const compact = await processImage(filePath);
		if (compact !== null) {
			lqips[key] = compact;
			processed++;
		}
	}

	for (const key of Object.keys(lqips)) {
		if (!seen.has(key)) delete lqips[key];
	}

	const dir = path.dirname(outputFile);
	await fs.mkdir(dir, { recursive: true });
	await fs.writeFile(outputFile, JSON.stringify(lqips, null, 2), "utf-8");

	console.log(
		`\nDone! Processed ${processed}/${files.length} images. Total: ${Object.keys(lqips).length}. Output: ${outputFile}`,
	);
	return lqips;
}

async function main() {
	await generateLqips();
}

main();