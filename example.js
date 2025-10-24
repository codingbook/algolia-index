#!/usr/bin/env node
/* eslint-disable indent */

/**
 * Example usage of the algolia-index library API
 * This demonstrates how to use the indexer programmatically
 */

/* eslint-disable no-console */

const { parseFileSync, indexToAlgolia } = require('./dist/index');

// Example 1: Parse a single file
console.log('📄 Example 1: Parsing a single MDX file');
const record = parseFileSync(
    './sample/advanced-wordpress-development-techniques.mdx',
);
console.log('Parsed record:', {
    title: record.title,
    type: record.type,
    readingTime: record.readingTime,
    wordCount: record.wordCount,
    excerpt: record.excerpt
        ? `${record.excerpt.substring(0, 100)}...`
        : 'No excerpt',
});

// Example 2: Index multiple files to Algolia
console.log('\n🎯 Example 2: Indexing files to Algolia');

async function indexExample() {
    try {
        const config = {
            appId: process.env.ALGOLIA_APP_ID,
            apiKey: process.env.ALGOLIA_API_KEY,
            indexName: 'example-index',
        };

        const files = [
            './sample/advanced-wordpress-development-techniques.mdx',
            './sample/dark-mode-switch-css.mdx',
        ];

        const records = files.map((file) => parseFileSync(file));

        await indexToAlgolia(records, config);

        console.log('✅ Successfully indexed', records.length, 'records!');
    } catch (error) {
        console.error('❌ Indexing failed:', error.message);
    }
}

// Only run if environment variables are set
if (process.env.ALGOLIA_APP_ID && process.env.ALGOLIA_API_KEY) {
    indexExample();
} else {
    console.log(
        '⚠️  Skipping indexing example - ALGOLIA_APP_ID and ALGOLIA_API_KEY not set',
    );
    console.log(
        '   Set them in your .env file to test the full indexing functionality',
    );
}
