import assert from "node:assert/strict";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
	isDisabledPageRedirectStub,
	removeDisabledRedirectStubs,
} from "../src/integration/redirect-stubs.ts";

const STUB_HTML = [
	"<!doctype html>",
	'<meta charset="utf-8" />',
	"<title>Redirecting to: /404/</title>",
	'<meta http-equiv="refresh" content="0;url=/404/" />',
].join("\n");

test("isDisabledPageRedirectStub only matches Astro.redirect shells pointing at /404/", () => {
	assert.equal(isDisabledPageRedirectStub(STUB_HTML), true);
	// 用户覆写的真实页面（含标题、正文）不能被误删
	assert.equal(
		isDisabledPageRedirectStub("<!doctype html><title>关于</title><p>内容</p>"),
		false,
	);
	// 重定向到非 404 目标（比如旧地址跳新地址）不算被关闭页面的存根
	assert.equal(
		isDisabledPageRedirectStub(STUB_HTML.replaceAll("/404/", "/about/")),
		false,
	);
	// 以 "404" 结尾的真实路由不是存根
	assert.equal(
		isDisabledPageRedirectStub(
			STUB_HTML.replace("url=/404/", "url=/posts/chapter-404/"),
		),
		false,
	);
	// BASE 前缀下的 404 路由仍是存根
	assert.equal(
		isDisabledPageRedirectStub(
			STUB_HTML.replace("url=/404/", "url=/blog/404/"),
		),
		true,
	);
	assert.equal(isDisabledPageRedirectStub(""), false);
});

test("removeDisabledRedirectStubs deletes stub pages and reports their names", () => {
	const dist = mkdtempSync(join(tmpdir(), "r2-url-stubs-"));
	try {
		for (const [name, html] of [
			["about", STUB_HTML],
			["skills", STUB_HTML.replaceAll("/404/", "/about/")],
			["blog", "<!doctype html><title>文章</title>"],
		]) {
			mkdirSync(join(dist, name));
			writeFileSync(join(dist, name, "index.html"), html);
		}
		writeFileSync(join(dist, "favicon.ico"), "binary");

		const removed = removeDisabledRedirectStubs(dist);
		assert.deepEqual(removed.sort(), ["about"]);

		// 存根被删除，真实页面与其它文件原样保留
		assert.equal(existsSync(join(dist, "about", "index.html")), false);
		assert.equal(existsSync(join(dist, "skills", "index.html")), true);
		assert.equal(existsSync(join(dist, "blog", "index.html")), true);
		assert.equal(existsSync(join(dist, "favicon.ico")), true);
	} finally {
		rmSync(dist, { recursive: true, force: true });
	}
});

test("removeDisabledRedirectStubs tolerates a missing dist directory", () => {
	assert.deepEqual(
		removeDisabledRedirectStubs(join(tmpdir(), "r2-url-nope-42")),
		[],
	);
});
