import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import {
	analyticsConfig,
	announcementConfig,
	backgroundWallpaper,
	booknavConfig,
	booknavPageConfig,
	commentConfig,
	coverImageConfig,
	friendsPageConfig,
	getEnabledFriends,
	sponsorConfig,
} from "@/config";
import { friendsConfig } from "@/config/friendsConfig";

const repoRoot = path.resolve(import.meta.dirname, "..");

const scopedConfigFiles = [
	"src/config/announcementConfig.ts",
	"src/config/backgroundWallpaper.ts",
	"src/config/booknavConfig.ts",
	"src/config/sponsorConfig.ts",
	"src/config/commentConfig.ts",
	"src/config/analyticsConfig.ts",
	"src/config/friendsConfig.ts",
	"src/config/coverImageConfig.ts",
];

const forbiddenDemoDomains = [
	"bed.twoleaf.cn",
	"weavatar.com",
	"docs-firefly.cuteleaf.cn",
	"blog.cuteleaf.cn",
];

test("L5-WP-03: backgroundWallpaper optional effects and video player are default-OFF while static F-23 wallpaper remains valid local config", () => {
	assert.ok(
		["banner", "fullscreen", "overlay", "none"].includes(
			backgroundWallpaper.mode,
		),
		`unexpected wallpaper mode: ${backgroundWallpaper.mode}`,
	);
	assert.equal(backgroundWallpaper.playerEnable, false);

	assert.equal(typeof backgroundWallpaper.src, "object");
	assert.ok(!Array.isArray(backgroundWallpaper.src));
	assert.equal(backgroundWallpaper.src.playerUrl ?? "", "");

	const desktop = Array.isArray(backgroundWallpaper.src.desktop)
		? backgroundWallpaper.src.desktop
		: backgroundWallpaper.src.desktop
			? [backgroundWallpaper.src.desktop]
			: [];
	const mobile = Array.isArray(backgroundWallpaper.src.mobile)
		? backgroundWallpaper.src.mobile
		: backgroundWallpaper.src.mobile
			? [backgroundWallpaper.src.mobile]
			: [];
	assert.ok(desktop.length > 0, "expected local desktop wallpapers");
	assert.ok(mobile.length > 0, "expected local mobile wallpapers");
	for (const item of [...desktop, ...mobile]) {
		assert.ok(
			!/^https?:\/\//i.test(item),
			`expected local wallpaper path, got remote URL: ${item}`,
		);
	}

	assert.equal(backgroundWallpaper.common?.carousel?.enable, false);
	assert.equal(backgroundWallpaper.common?.homeText?.typewriter?.enable, false);
	assert.equal(backgroundWallpaper.common?.homeText?.linksEnable, false);
	assert.deepEqual(backgroundWallpaper.common?.homeText?.links ?? [], []);

	const wavesEnable = backgroundWallpaper.common?.waves?.enable;
	assert.equal(typeof wavesEnable, "object");
	assert.equal(wavesEnable?.desktop, false);
	assert.equal(wavesEnable?.mobile, false);

	const gradientEnable = backgroundWallpaper.common?.gradient?.enable;
	assert.equal(typeof gradientEnable, "object");
	assert.equal(gradientEnable?.desktop, false);
	assert.equal(gradientEnable?.mobile, false);
});

test("L5-WP-03: sponsorConfig, booknavPageConfig, announcementConfig, and coverImageConfig are default-OFF and neutral", () => {
	assert.equal(sponsorConfig.usage, "");
	assert.equal(sponsorConfig.showButtonInPost, false);
	assert.equal(sponsorConfig.showSponsorsList, false);
	assert.equal(sponsorConfig.showComment, false);
	assert.deepEqual(sponsorConfig.sponsors ?? [], []);
	for (const method of sponsorConfig.methods) {
		assert.equal(
			method.enabled,
			false,
			`sponsor method ${method.name} must be default-OFF`,
		);
		assert.equal(method.qrCode ?? "", "");
		assert.equal(method.link ?? "", "");
	}

	assert.equal(booknavPageConfig.favicon.enabled, false);
	assert.equal(booknavPageConfig.favicon.api, "");
	assert.ok(Array.isArray(booknavConfig));

	assert.equal(announcementConfig.title ?? "", "");
	assert.equal(announcementConfig.content, "");
	assert.equal(announcementConfig.link?.enable, false);

	assert.equal(coverImageConfig.randomCoverImage.enable, false);
	assert.deepEqual(coverImageConfig.randomCoverImage.apis, []);
});

test("L5-WP-03: analyticsConfig, commentConfig, and friendsConfig enforce zero-burden defaults", () => {
	assert.equal(analyticsConfig.googleAnalyticsId ?? "", "");
	assert.equal(analyticsConfig.microsoftClarityId ?? "", "");
	assert.equal(analyticsConfig.umamiAnalytics?.websiteId ?? "", "");
	assert.equal(analyticsConfig.umamiAnalytics?.trackOutboundLinks, false);
	assert.equal(analyticsConfig.umamiAnalytics?.collectWebVitals, false);
	assert.equal(analyticsConfig.umamiAnalytics?.replays?.enabled, false);
	assert.equal(analyticsConfig.la51Analytics?.Id ?? "", "");
	assert.equal(analyticsConfig.la51Analytics?.screenRecord, false);

	assert.equal(commentConfig.type, "none");

	assert.equal(commentConfig.twikoo?.envId, "");
	assert.equal(commentConfig.twikoo?.jsUrl, "");
	assert.equal(commentConfig.twikoo?.visitorCount, false);
	assert.equal(commentConfig.waline?.serverURL, "");
	assert.equal(commentConfig.waline?.visitorCount, false);
	assert.deepEqual(commentConfig.waline?.emoji, []);
	assert.equal(commentConfig.artalk?.server, "");
	assert.equal(commentConfig.artalk?.visitorCount, false);
	assert.equal(commentConfig.giscus?.repo, "");
	assert.equal(commentConfig.giscus?.repoId, "");
	assert.equal(commentConfig.giscus?.categoryId, "");
	assert.equal(commentConfig.disqus?.shortname, "");

	assert.equal(friendsPageConfig.showCustomContent, false);
	assert.equal(friendsPageConfig.showComment, false);
	assert.equal(typeof getEnabledFriends, "function");
	assert.ok(Array.isArray(friendsConfig));
	assert.deepEqual(getEnabledFriends(), []);
});

test("L5-WP-03: zero upstream personal demo URLs across all 8 scoped config files and exports", () => {
	for (const relPath of scopedConfigFiles) {
		const raw = readFileSync(path.join(repoRoot, relPath), "utf8");
		for (const domain of forbiddenDemoDomains) {
			assert.equal(
				raw.includes(domain),
				false,
				`${relPath} must not contain upstream demo domain ${domain}`,
			);
		}
	}

	const serialized = JSON.stringify({
		announcementConfig,
		backgroundWallpaper,
		booknavPageConfig,
		booknavConfig,
		sponsorConfig,
		commentConfig,
		analyticsConfig,
		friendsPageConfig,
		friendsConfig,
		coverImageConfig,
	});
	for (const domain of forbiddenDemoDomains) {
		assert.equal(
			serialized.includes(domain),
			false,
			`serialized config exports must not contain ${domain}`,
		);
	}
});
