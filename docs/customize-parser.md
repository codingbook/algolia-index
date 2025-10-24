# Customizing the Parser

The algolia-index provides extensive customization options for parsing your content files. This guide covers advanced configuration and customization techniques.

## Parser Architecture

The indexer uses a modular parsing system with the following components:

1. **File Reading**: Uses `fs` to read file contents
2. **Frontmatter Extraction**: Uses `gray-matter` to parse YAML/TOML frontmatter
3. **Content Processing**: Uses `unified` with `remark-parse` and `strip-markdown` for accurate text extraction
4. **Field Mapping**: Applies custom field transformations via config files
5. **Record Building**: Combines all data into Algolia-ready records

## Custom Configuration

Create a `config.json` file in your project root to customize parsing, field mapping, and Algolia settings:

```json
{
  "fieldMapping": {
    "title": "headline",
    "description": "summary",
    "content": "body",
    "excerpt": "preview",
    "tags": "keywords",
    "author": "writer",
    "pubDatetime": "publishDate",
    "modDatetime": "lastModified",
    "featured": "isFeatured",
    "draft": "isDraft"
  },
  "customFields": {
    "siteName": "My Blog",
    "version": "1.0.0",
    "customCategory": "tech"
  },
  "attributesToRetrieve": [
    "objectID",
    "title",
    "description",
    "content",
    "tags",
    "author",
    "url"
  ]
}
```

Use the `--config` option to specify your configuration file:

```bash
algolia-index --source ./content --config ./my-config.json
```

### Configuration Options

- **`fieldMapping`**: Rename fields in the indexed records
- **`customFields`**: Add static custom fields to all records
- **`attributesToRetrieve`**: Specify which fields Algolia should return in search results (affects search performance and data transfer)

## Extending the Parser

The `parseFileSync` function can be extended for custom parsing logic:

```javascript
const { parseFileSync } = require('algolia-index');

// Parse with custom base URL
const record = parseFileSync('./post.md', 'https://mysite.com');

// Access the parsed data
console.log(record.title, record.content, record.excerpt);
```

### Custom Record Building

For advanced customization, create your own parsing logic using the library functions:

```javascript
const { stripMarkdown, toArrayTags, readingTimeFromText } = require('algolia-index');
const matter = require('gray-matter');
const fs = require('fs');

function customParseFile(filePath, customConfig = {}) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const { data, content: body } = matter(content);

  // Custom field processing
  const customRecord = {
    objectID: data.slug || path.basename(filePath, path.extname(filePath)),
    title: data.title,
    content: stripMarkdown(body),
    readingTime: readingTimeFromText(stripMarkdown(body)),
    tags: toArrayTags(data.tags),
    // Add your custom fields
    customField: customConfig.customValue || 'default',
    ...data, // Include all frontmatter
  };

  return customRecord;
}
```

### Programmatic Customization

Use the library programmatically to build custom indexing workflows:

```javascript
const { parseFileSync, indexToAlgolia } = require('algolia-index');
const glob = require('glob');
const path = require('path');

async function customIndexingWorkflow(sourceDir, customConfig) {
  // Find all markdown files
  const files = glob.sync(path.join(sourceDir, '**/*.md*'));

  // Custom parsing with your logic
  const records = files.map(file => {
    const baseRecord = parseFileSync(file, customConfig.baseUrl);

    // Add custom transformations
    return {
      ...baseRecord,
      customScore: calculateCustomScore(baseRecord),
      category: determineCategory(baseRecord.tags),
      // Override or add fields as needed
    };
  });

  // Index with custom settings
  await indexToAlgolia(records, {
    appId: customConfig.appId,
    apiKey: customConfig.apiKey,
    indexName: customConfig.indexName,
    attributesToRetrieve: customConfig.attributesToRetrieve,
  });
}
```

This approach allows you to customize parsing, add computed fields, and control indexing behavior without modifying the core package files.

## Custom Content Processing

For advanced content processing, you can create custom processing functions:

```javascript
const { unified } = require('unified');
const remarkParse = require('remark-parse');
const remarkStringify = require('remark-stringify');

// Custom processor with additional plugins
const customProcessor = unified()
  .use(remarkParse)
  .use(require('remark-gfm')) // GitHub Flavored Markdown
  .use(require('strip-markdown'))
  .use(remarkStringify);
```

## Handling Custom File Types

To support additional file types, extend the parsing logic:

```javascript
function parseCustomFile(filePath) {
  const ext = path.extname(filePath);

  switch (ext) {
    case '.yaml':
    case '.yml':
      return parseYamlFile(filePath);
    case '.toml':
      return parseTomlFile(filePath);
    default:
      return parseFileSync(filePath);
  }
}
```

## Advanced Configuration

### Batch Size Optimization

Adjust batch sizes for large datasets via environment variable:

```bash
# Smaller batches for memory-constrained environments
BATCH_SIZE=50 algolia-index --source ./content

# Larger batches for better performance (default: 100)
BATCH_SIZE=500 algolia-index --source ./content
```

### Custom Base URLs

Generate full URLs for your content:

```bash
algolia-index --source ./content --base-url https://mysite.com/blog
```

### Selective Indexing

Use glob patterns to index specific files:

```bash
# Only index posts
algolia-index --source "./content/posts/**/*.md"

# Exclude drafts
algolia-index --source "./content/**/!(drafts)/*.md"
```

### Environment Configuration

Load different environment files:

```bash
algolia-index --source ./content --env .env.production
```

**Note**: The `--only` option for selective field indexing is defined in the CLI but not yet implemented.

## Programmatic Usage & Integration

### Using as a Library

```javascript
const { parseFileSync, indexToAlgolia } = require('algolia-index');

async function indexMyContent() {
  // Parse a single file with custom config
  const config = {
    fieldMapping: { title: 'headline' },
    customFields: { site: 'myblog' },
  };
  const record = parseFileSync('./content/post.md', 'https://mysite.com', config);
  console.log(record);

  // Index multiple files
  const files = ['./content/post1.md', './content/post2.mdx'];
  const records = files.map(file => parseFileSync(file, null, config));

  await indexToAlgolia(records, {
    appId: 'YOUR_APP_ID',
    apiKey: 'YOUR_API_KEY',
    indexName: 'YOUR_INDEX',
    batchSize: 100,
    attributesToRetrieve: ['objectID', 'title', 'content']
  });
}
```

### Custom Processing Pipeline

For advanced markdown processing with additional plugins:

```javascript
const { unified } = require('unified');
const remarkParse = require('remark-parse');
const remarkGfm = require('remark-gfm');
const stripMarkdown = require('strip-markdown');

// Enhanced processor with GitHub Flavored Markdown support
const customProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(stripMarkdown);

function customStripMarkdown(content) {
  return customProcessor.processSync(content).toString();
}
```

### Example Record Structure

Here's what a typical indexed record looks like (with custom fields added):

```json
{
  "objectID": "advanced-wordpress-development-techniques",
  "slug": "advanced-wordpress-development-techniques",
  "url": "https://mysite.com/blog/advanced-wordpress-development-techniques",
  "type": "post",
  "author": "Ibrahim Sharif",
  "pubDatetime": "2025-01-05T13:49:00.000Z",
  "title": "Advanced WordPress Development Techniques",
  "description": "An in-depth 2025 resource for developers...",
  "relatedTags": ["WordPress Development", "Plugin Development"],
  "relatedCategories": ["WordPress", "Development"],
  "featured": true,
  "draft": false,
  "tags": ["wordpress", "development"],
  "excerpt": "An in-depth 2025 resource for developers...",
  "content": "Full article content as plain text...",
  "readingTime": 4,
  "wordCount": 832,
  "sourceFile": "sample/advanced-wordpress-development-techniques.mdx",
  "siteName": "My Blog",
  "version": "1.0.0"
}
```

## Troubleshooting

### Common Issues

1. **Large content warnings**: Content is automatically truncated to 5000 characters
2. **Missing frontmatter**: Fallback values are used for required fields
3. **Invalid dates**: Dates are parsed and converted to ISO strings
4. **Tag normalization**: Tags are converted to arrays and normalized

### Debug Mode

Use dry-run mode to inspect parsed records:

```bash
algolia-index --source ./content --dry-run
```

This shows the exact structure of records that will be indexed, helping you identify parsing issues.

## Advanced Features & Implementation Notes

### Field Mapping Implementation

The field mapping feature transforms record keys according to a JSON configuration:

```javascript
// Before mapping
{
  "title": "My Post",
  "content": "Post content...",
  "tags": ["tag1", "tag2"]
}

// After mapping with {"title": "headline", "tags": "keywords"}
{
  "headline": "My Post",
  "content": "Post content...",
  "keywords": ["tag1", "tag2"]
}
```

### Content Processing Details

- **Markdown stripping**: Uses unified/remark ecosystem for accurate text extraction
- **Code block removal**: Strips \`\`\` code blocks before processing
- **Link conversion**: Converts `[text](url)` to `text`
- **Image removal**: Removes `![alt](url)` patterns
- **HTML cleanup**: Strips HTML tags from content

### Reading Time Calculation

Based on 200 words per minute average:

```javascript
function readingTimeFromText(text, wpm = 200) {
  const words = text.trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / wpm));
}
```

### Tag Normalization

Handles various tag formats:

```javascript
// Input variations
"tag1, tag2, tag3"        // string with commas
["tag1", "tag2"]          // array
"tag1"                    // single string

// All become
["tag1", "tag2", "tag3"]  // normalized array
```
