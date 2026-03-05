# 0x00sec Forum Scraper

An Apify Actor that scrapes 0x00sec Discourse forum topics into structured JSON — ideal for RAG pipelines, security research datasets, and content analysis.

Built with [Crawlee](https://crawlee.dev/) + [CheerioCrawler](https://crawlee.dev/api/cheerio-crawler/class/CheerioCrawler), using the Discourse JSON API for reliable, fast data extraction without browser rendering.

## Features

- **Discourse JSON API** — fetches topics and posts via `/t/slug/id.json` for clean, structured data
- **Latest topics discovery** — automatically crawls `/latest.json` with pagination
- **Direct URL input** — pass specific topic URLs to scrape
- **Category filtering** — limit to specific categories (general, offensive, defensive, web, programming, malware, spotlight-discussion)
- **HTML cleaning** — strips quote blocks and HTML tags, decodes entities for clean text output
- **Structured output** — each topic outputs title, category, posts with author/date/content, and metadata

## Output Format

Each scraped topic produces a dataset item:

```json
{
  "url": "https://forum.0x00sec.org/t/topic-slug/12345",
  "threadId": 12345,
  "title": "Topic Title",
  "forum": "Offensive Security",
  "forumUrl": "https://forum.0x00sec.org/c/offensive/7",
  "posts": [
    {
      "postId": "post-67890",
      "author": "username",
      "authorTitle": "Leader",
      "content": "Post text (quotes removed, HTML stripped)",
      "contentHtml": "<p>Original HTML...</p>",
      "date": "2024-06-15T10:30:00.000Z",
      "isFirstPost": true
    }
  ],
  "totalPosts": 8,
  "scrapedAt": "2024-06-20T12:00:00.000Z"
}
```

## Input Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `startUrls` | array | — | Direct topic URLs. Skips latest discovery if provided. |
| `useLatest` | boolean | `true` | Discover topics from the latest topics API |
| `categoryFilter` | string[] | — | Only scrape topics from these category slugs |
| `maxItems` | integer | — | Max topics to scrape |
| `maxConcurrency` | integer | `5` | Concurrent requests |
| `proxyConfiguration` | object | residential | Proxy settings |

### Available Categories

| Slug | Name |
|------|------|
| `general` | General |
| `spotlight-discussion` | Spotlight Discussion |
| `defensive` | Defensive Security |
| `offensive` | Offensive Security |
| `web` | Web Security |
| `programming` | Programming |
| `malware` | Malware |

## Quick Start

```bash
npm install
apify run
```

## Deploy to Apify

```bash
apify login
apify push
```

## Project Structure

```
.actor/
├── actor.json            # Actor config
├── input_schema.json     # Input validation & Console form
├── dataset_schema.json   # Dataset display schema
└── output_schema.json    # Output schema
src/
├── main.ts               # Entry point & crawler setup
├── extractors.ts         # Discourse JSON extraction logic
├── types.ts              # TypeScript interfaces
└── constants.ts          # Base URL, categories, user agent
```

## License

ISC
