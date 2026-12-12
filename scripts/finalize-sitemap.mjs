import { copyFile, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.dirname(scriptDir);
const distDir = path.join(rootDir, 'dist');
const aliasPath = path.join(distDir, 'sitemap.xml');
const indexPath = path.join(distDir, 'sitemap-index.xml');

const entries = await readdir(distDir);
const sitemapChunks = entries
	.filter((entry) => /^sitemap-\d+\.xml$/.test(entry))
	.sort();

const sourceFile = sitemapChunks.length === 1
	? path.join(distDir, sitemapChunks[0])
	: indexPath;

await copyFile(sourceFile, aliasPath);

console.log(`Created sitemap alias from ${path.basename(sourceFile)} to sitemap.xml`);
// Both Astro and the archived Google Sites paths generate small redirect stubs.
// Keep the links followable while indexing only the destination.
for (const file of await readdir(distDir, { recursive: true })) {
	if (path.basename(file) !== 'index.html') continue;
	const target = path.join(distDir, file);
	const html = await readFile(target, 'utf8');
	if (!html.includes('<meta http-equiv="refresh"')) continue;
	const robots = '<meta name="robots" content="noindex, follow">';
	const withRobots = html.includes('<meta name="robots"')
		? html.replace(/<meta name="robots"[^>]*>/, robots)
		: html.replace('<meta http-equiv="refresh"', robots + '<meta http-equiv="refresh"');
	if (withRobots !== html) await writeFile(target, withRobots);
}
