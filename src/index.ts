#!/usr/bin/env node
import { Command } from 'commander';
import 'colors';
import glob from 'glob';
import matter from 'gray-matter';
import path from 'path';
import algoliasearch from 'algoliasearch';
import dotenv from 'dotenv';
import fs from 'fs';
import crypto from 'crypto';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkStringify from 'remark-stringify';
import strip from 'strip-markdown';

// Load environment variables from .env
dotenv.config();

const processor = unified().use(remarkParse).use(strip).use(remarkStringify);

export function stripMarkdown(md: string): string {
	return processor.processSync(md).toString().replace(/\n/g, ' ').trim();
}

export function toArrayTags(value: any): string[] {
	if (Array.isArray(value)) return value;
	if (typeof value === 'string') return value.split(',').map((s) => s.trim());
	return [];
}

export function readingTimeFromText(text: string, wpm = 200) {
	const words = text.trim().split(/\s+/).length;
	const minutes = Math.ceil(words / wpm);
	return minutes;
}

export function stableObjectIDFromPath(p: string) {
	const hash = crypto.createHash('md5');
	hash.update(p);
	return hash.digest('hex');
}

export interface AlgoliaRecord {
	[key: string]: any;
	objectID: string;
}

export interface ParseConfig {
	fieldMapping?: Record<string, string>;
	customFields?: Record<string, any>;
	attributesToRetrieve?: string[];
}

export interface IndexToAlgoliaConfig {
	appId: string;
	apiKey: string;
	indexName: string;
	batchSize?: number;
	attributesToRetrieve?: string[];
}

export async function indexToAlgolia(records: AlgoliaRecord[], config: IndexToAlgoliaConfig): Promise<void> {
	const {
		appId,
		apiKey,
		indexName,
		batchSize = 100,
		attributesToRetrieve = [
			'objectID',
			'slug',
			'url',
			'type',
			'author',
			'pubDatetime',
			'modDatetime',
			'title',
			'description',
			'relatedTags',
			'relatedCategories',
			'featured',
			'draft',
			'featuredImage',
			'keywords',
			'tags',
			'category',
			'excerpt',
			'content',
			'date',
			'readingTime',
			'wordCount',
			'sourceFile',
		],
	} = config;

	const client = algoliasearch(appId, apiKey);
	const index = client.initIndex(indexName);

	// Set retrievable attributes
	await index.setSettings({
		attributesToRetrieve,
	});

	const chunk = (arr: any[], size = batchSize) => {
		const chunks = [];
		for (let i = 0; i < arr.length; i += size) {
			chunks.push(arr.slice(i, i + size));
		}
		return chunks;
	};

	const batches = chunk(records, batchSize);

	const sendBatches = async (batchList: any[][], idx: number, totalBatches: number) => {
		if (idx >= batchList.length) return;

		const batch = batchList[idx];

		await index.saveObjects(batch);
		await sendBatches(batchList, idx + 1, totalBatches);
	};

	await sendBatches(batches, 0, batches.length);
}

export function parseFileSync(
	filePath: string,
	baseUrl?: string,
	config?: ParseConfig,
): AlgoliaRecord {
	const content = fs.readFileSync(filePath, 'utf-8');
	const parsed = matter(content);
	const { data, content: body } = parsed;

	// Generate slug from filename
	const slug = path.basename(filePath, path.extname(filePath));

	// Generate objectID
	const objectID = data.slug || slug;

	// Generate URL if baseUrl provided
	const url = baseUrl ? `${baseUrl}/${slug}` : undefined;

	// Extract excerpt
	let excerpt = data.excerpt || data.description;
	if (!excerpt && body) {
		const firstParagraph = body.split('\n\n')[0];
		excerpt = stripMarkdown(firstParagraph).slice(0, 160);
	}

	// Strip markdown from content
	const plainContent = stripMarkdown(body).slice(0, 5000);

	// Calculate reading time
	const readingTime = readingTimeFromText(plainContent);

	// Count words
	const wordCount = plainContent.split(/\s+/).length;

	// Normalize tags
	const tags = toArrayTags(data.tags || data.keywords);

	// Build the record
	const record: AlgoliaRecord = {
		objectID,
		slug,
		url,
		type: data.type || 'post',
		author: data.author,
		pubDatetime: data.pubDatetime || data.date,
		modDatetime: data.modDatetime,
		title: data.title,
		description: data.description,
		relatedTags: data.relatedTags,
		relatedCategories: data.relatedCategories,
		featured: data.featured || false,
		draft: data.draft || false,
		featuredImage: data.featuredImage,
		keywords: data.keywords,
		tags,
		category: data.category,
		excerpt,
		content: plainContent,
		date: data.date,
		readingTime,
		wordCount,
		sourceFile: path.relative(process.cwd(), filePath),
		...data, // Include all other frontmatter fields
		...(config?.customFields || {}), // Add custom fields
	};

	// Apply field mapping if provided
	const fieldMapping = config?.fieldMapping;
	if (fieldMapping) {
		const mappedRecord: AlgoliaRecord = { objectID: record.objectID };
		Object.keys(record).forEach((key) => {
			const mappedKey = fieldMapping[key] || key;
			mappedRecord[mappedKey] = record[key];
		});
		return mappedRecord;
	}

	return record;
}

// CLI functionality (only runs when executed directly)
if (require.main === module) {
	const program = new Command();
	program
		.version(process.version || '0.0.1')
		.option('-i, --index <index>', 'Algolia index name, defaults to env variable ALGOLIA_INDEX_NAME')
		.option('-a, --algolia-app-id <id>', 'Algolia App ID, defaults to env variable ALGOLIA_APP_ID')
		.option('-k, --algolia-key <key>', 'Algolia API key, defaults to env variable ALGOLIA_ADMIN_API_KEY')
		.option('-o, --only <keys>', 'Only index the given keys, comma separated')
		.option('-e, --env <env>', 'Environment to use, defaults to process.env.NODE_ENV')
		.option('-s, --source <source>', 'Source folder')
		.option('-d, --dry-run', 'Do not send to Algolia, just print sample data')
		.option('-b, --base-url <baseUrl>', 'Base URL to build `url` field (optional)')
		.option('-c, --config <config>', 'Path to JSON config file for field mappings (optional)')
		.parse(process.argv);

	const options = program.opts();

	// Load environment variables
	if (options.env) {
		dotenv.config({ path: path.resolve(process.cwd(), options.env) });
	}

	// Collect all .md and .mdx files in the source folder
	const source = options.source || process.env.DIR_TO_INDEX || './sample';
	const files = glob.sync(path.join(source, '**/*.md*'), {
		ignore: ['**/node_modules/**'],
	});

	// Read the files and extract the frontmatter
	const ALGOLIA_INDEX_NAME = options.index || process.env.ALGOLIA_INDEX_NAME || process.env.PUBLIC_ALGOLIA_INDEX_NAME;
	const ALGOLIA_APP_ID = options.algoliaAppId || process.env.ALGOLIA_APP_ID || process.env.PUBLIC_ALGOLIA_APP_ID;
	const ALGOLIA_ADMIN_API_KEY = options.algoliaKey || process.env.ALGOLIA_ADMIN_API_KEY;

	const writeStdout = (message: string, color = 'yellow') => process.stdout.write((message as any)[color]);

	// Validate required environment variables
	if (!ALGOLIA_INDEX_NAME) {
		writeStdout('❌ ALGOLIA_INDEX_NAME is required. Set it in .env or pass --index\n', 'red');
		process.exit(1);
	}
	if (!ALGOLIA_APP_ID) {
		writeStdout('❌ ALGOLIA_APP_ID is required. Set it in .env or pass --algolia-app-id\n', 'red');
		process.exit(1);
	}
	if (!ALGOLIA_ADMIN_API_KEY) {
		writeStdout('❌ ALGOLIA_ADMIN_API_KEY is required. Set it in .env or pass --algolia-key\n', 'red');
		process.exit(1);
	}

	writeStdout(`🔍 Scanning ${source} for files...\n`);

	// Load field mapping config if provided
	let config: ParseConfig = {};
	if (options.config) {
		try {
			const configContent = fs.readFileSync(options.config, 'utf-8');
			config = JSON.parse(configContent);
			writeStdout(`🗺️ Loaded config from ${options.config}\n`);
		} catch (error) {
			writeStdout(`❌ Failed to load config file ${options.config}: ${error}\n`, 'red');
			process.exit(1);
		}
	}

	const records = files.map((file) => {
		writeStdout(`📄 Reading ${path.relative(process.cwd(), file)}... ✓\n`);
		return parseFileSync(file, options.baseUrl, config);
	});

	writeStdout(`\n📊 Found ${records.length} records to process\n`);

	if (options.dryRun) {
		writeStdout('\n🔍 Dry run mode - showing first record:\n\n');
		// eslint-disable-next-line no-console
		console.log(JSON.stringify(records[0], null, 2));
		process.exit(0);
	}

	(async () => {
		try {
			await indexToAlgolia(records, {
				appId: ALGOLIA_APP_ID,
				apiKey: ALGOLIA_ADMIN_API_KEY,
				indexName: ALGOLIA_INDEX_NAME,
				batchSize: Number(process.env.BATCH_SIZE || 100),
				attributesToRetrieve: config.attributesToRetrieve,
			});

			writeStdout(`\n🎉 Successfully indexed ${records.length} records to Algolia!\n`, 'green');
		} catch (err: any) {
			writeStdout('\n❌ Error during indexing!\n', 'red');
			writeStdout((err && err.message) || String(err), 'red');
			process.exit(1);
		}
	})();
}
