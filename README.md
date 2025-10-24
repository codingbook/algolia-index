# Algolia Index

A powerful Node.js CLI tool and library for indexing Markdown, MDX, and JSON files to Algolia. Perfect for static sites built with Astro, Gatsby, Next.js, or any static site generator.

[![npm version](https://badge.fury.io/js/algolia-index.svg)](https://badge.fury.io/js/algolia-index)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](https://opensource.org/licenses/ISC)

## ✨ Features

- **Multi-format Support**: Parses MDX, Markdown, JSON, and HTML files
- **Rich Metadata Extraction**: Extracts frontmatter, content, excerpts, reading time, word count
- **Advanced Markdown Processing**: Uses unified ecosystem for accurate text extraction
- **Flexible Field Mapping**: Customize field names via config files
- **Batch Processing**: Efficiently handles large datasets with configurable batch sizes
- **Dry-run Mode**: Preview records before indexing
- **Programmatic API**: Use as a library in your Node.js applications
- **TypeScript Support**: Full type definitions included

## 🚀 Quick Start

### Installation

```bash
# As a CLI tool (global)
npm install -g algolia-index

# As a dependency (for programmatic use)
npm install algolia-index
```

### Basic Usage

1. **Set up your Algolia credentials** (create a `.env` file):

```env
ALGOLIA_APP_ID=your_app_id
ALGOLIA_ADMIN_API_KEY=your_admin_key
ALGOLIA_INDEX_NAME=your_index_name
```

2. **Index your content**:

```bash
# Index all .md and .mdx files in ./content
algolia-index --source ./content

# Dry run to preview what will be indexed
algolia-index --source ./content --dry-run
```

That's it! Your content is now searchable in Algolia.

## 📖 Table of Contents

- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [Programmatic API](#programmatic-api)
- [Field Mapping](#field-mapping)
- [Indexed Fields](#indexed-fields)
- [Examples](#examples)
- [Contributing](#contributing)
- [License](#license)

## 📦 Installation

### As a CLI Tool

```bash
npm install -g algolia-index
# or
yarn global add algolia-index
# or
pnpm add -g algolia-index
```

### As a Project Dependency

```bash
npm install algolia-index
# or
yarn add algolia-index
# or
pnpm add algolia-index
```

## ⚙️ Configuration

### Environment Variables

Create a `.env` file in your project root:

```env
ALGOLIA_APP_ID=your_app_id
ALGOLIA_ADMIN_API_KEY=your_admin_key
ALGOLIA_INDEX_NAME=your_index_name
DIR_TO_INDEX=./content  # optional, defaults to ./sample
BATCH_SIZE=100          # optional, defaults to 100
NODE_ENV=production     # optional, environment setting
```

### CLI Options

- `--source, -s`: Source directory to scan for files (required)
- `--index, -i`: Algolia index name (defaults to `ALGOLIA_INDEX_NAME`)
- `--algolia-app-id, -a`: Algolia App ID (defaults to `ALGOLIA_APP_ID`)
- `--algolia-key, -k`: Algolia Admin API Key (defaults to `ALGOLIA_ADMIN_API_KEY`)
- `--dry-run, -d`: Preview records without indexing to Algolia
- `--base-url, -b`: Base URL for generating full URLs
- `--config, -c`: Path to JSON field mapping configuration
- `--env, -e`: Path to environment file to load (defaults to `.env`)
- `--help, -h`: Show help information
- `--version, -V`: Show version number

**Note**: The `--only` option is defined but not yet implemented in the current version.

### Algolia Setup

1. Create an [Algolia account](https://www.algolia.com/)
2. Create a new index
3. Get your Application ID and Admin API Key from the dashboard
4. Set the index name you want to use

## 🎯 Usage

### CLI Commands

```bash
# Index content with environment variables
algolia-index --source ./content

# Index with explicit credentials (not recommended for production)
algolia-index --source ./content --algolia-app-id APP_ID --algolia-key API_KEY --index INDEX_NAME

# Dry run to preview records
algolia-index --source ./content --dry-run

# Use custom base URL for generating URLs
algolia-index --source ./content --base-url https://mysite.com/blog

# Apply field mapping
algolia-index --source ./content --config ./field-mapping.json

# Use custom environment file
algolia-index --source ./content --env .env.production

# Show all options
algolia-index --help
```

### Example Output

```bash
🔍 Scanning ./content for files...
📄 Reading getting-started.md... ✓
📄 Reading advanced-guide.mdx... ✓
📊 Found 2 records to process

🚀 Sending 2 records to Algolia in 1 batch(es)...
📦 Processing batch 1/1 (2 records)... ✅ Saved 2 records

🎉 Successfully indexed 2 records to Algolia!
```

## 💻 Programmatic API

Use algolia-index as a library in your Node.js applications. See [`example.js`](./example.js) for a complete working example.

```javascript
const { parseFileSync, indexToAlgolia } = require('algolia-index');
// or
import { parseFileSync, indexToAlgolia } from 'algolia-index';

async function indexMyContent() {
  // Parse a single file
  const record = parseFileSync('./content/post.md', 'https://mysite.com');
  console.log(record);

  // Index multiple files
  const files = ['./content/post1.md', './content/post2.mdx'];
  const records = files.map(file => parseFileSync(file));

  await indexToAlgolia(records, {
    appId: 'YOUR_APP_ID',
    apiKey: 'YOUR_API_KEY',
    indexName: 'YOUR_INDEX',
    batchSize: 100
  });
}

indexMyContent();
```

### API Reference

#### `parseFileSync(filePath, baseUrl?)`

Parses a single file and returns an Algolia record object.

- `filePath`: Path to the file to parse
- `baseUrl`: Optional base URL for generating URLs
- Returns: Object ready for Algolia indexing

#### `indexToAlgolia(records, config)`

Indexes an array of records to Algolia.

- `records`: Array of record objects
- `config`: Configuration object with `appId`, `apiKey`, `indexName`, `batchSize`

## 🗺️ Field Mapping

Customize field names to match your Algolia index schema:

Create a `field-mapping.json`:

```json
{
  "title": "headline",
  "content": "body",
  "excerpt": "summary",
  "tags": "keywords"
}
```

Use it:

```bash
algolia-index --source ./content --config ./field-mapping.json
```

## 📊 Indexed Fields

The tool extracts and indexes the following fields:

### Standard Fields

- `objectID`: Unique identifier (slug or hash)
- `slug`: URL slug
- `url`: Full URL (when base-url provided)
- `type`: Content type (post, page, etc.)

### Content Fields

- `title`: Post title
- `description`: Post description
- `excerpt`: Auto-generated excerpt (first paragraph or custom)
- `content`: Full content as plain text (truncated to 5KB)

### Metadata Fields

- `author`: Author name
- `pubDatetime`: Publication date
- `modDatetime`: Modification date
- `tags`: Array of tags
- `category`: Content category
- `featured`: Featured flag
- `draft`: Draft status

### Generated Fields

- `readingTime`: Estimated reading time (minutes)
- `wordCount`: Total word count
- `sourceFile`: Relative path to source file

### Custom Fields

All frontmatter fields are included automatically, plus any custom fields you define.

## 📚 Examples

### Basic Static Site

```bash
```bash
algolia-index --source ./content --base-url https://mysite.com/blog
```
```

### Advanced Configuration

```bash
# Large site with custom batch size
BATCH_SIZE=50 algolia-index \
  --source ./content \
  --config ./algolia-mapping.json \
  --base-url https://mysite.com
```

### CI/CD Integration

```yaml
# GitHub Actions example
- name: Index content to Algolia
  run: |
    npm install -g algolia-index
    algolia-index --source ./content --base-url ${{ secrets.BASE_URL }}
  env:
    ALGOLIA_APP_ID: ${{ secrets.ALGOLIA_APP_ID }}
    ALGOLIA_ADMIN_API_KEY: ${{ secrets.ALGOLIA_ADMIN_API_KEY }}
    ALGOLIA_INDEX_NAME: ${{ secrets.ALGOLIA_INDEX_NAME }}
```

## 📖 Documentation

- [Customizing the Parser](./docs/customize-parser.md) - Advanced parsing configuration and customization

## 🤝 Contributing

Contributions welcome! Please see our [Contributing Guide](./CONTRIBUTING.md) for details.

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

ISC License - see [LICENSE](./LICENSE) file for details.

## 🙏 Acknowledgments

- Built with [unified](https://unifiedjs.com/) for markdown processing
- Uses [gray-matter](https://github.com/jonschlinkert/gray-matter) for frontmatter parsing
- Powered by [Algolia](https://www.algolia.com/)

`
