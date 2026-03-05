import { setTimeout } from 'node:timers/promises';
import { CheerioCrawler, Dataset, Request, log } from '@crawlee/cheerio';
import { Actor } from 'apify';
import type { Input, ThreadOutput } from './types.js';
import { BASE_URL, CATEGORIES, USER_AGENT } from './constants.js';
import { extractFromDiscourseJson } from './extractors.js';

await Actor.init();

Actor.on('aborting', async () => {
    await setTimeout(1000);
    await Actor.exit();
});

const input = (await Actor.getInput<Input>()) ?? ({} as Input);
const {
    startUrls,
    useLatest = true,
    categoryFilter,
    maxItems,
    maxConcurrency = 5,
    proxyConfiguration: proxyInput,
} = input;

// Set up proxy — skip locally
let proxyConfiguration;
if (proxyInput) {
    proxyConfiguration = await Actor.createProxyConfiguration(proxyInput).catch(() => undefined);
} else if (Actor.isAtHome()) {
    proxyConfiguration = await Actor.createProxyConfiguration({ groups: ['RESIDENTIAL'] }).catch(() => undefined);
}

// Build category filter set
const categoryFilterSet = categoryFilter?.length ? new Set(categoryFilter) : null;

// Phase 1: Collect topic URLs
const requests: Request[] = [];

if (startUrls?.length) {
    for (const { url } of startUrls) {
        // Convert thread URLs to JSON API URLs
        const jsonUrl = url.endsWith('.json') ? url : `${url}.json`;
        requests.push(new Request({ url: jsonUrl }));
    }
}

if (useLatest && (!startUrls?.length || startUrls.length === 0)) {
    // Fetch latest topics from Discourse API
    log.info('Fetching latest topics from Discourse API...');
    const latestUrl = `${BASE_URL}/latest.json`;
    requests.push(new Request({
        url: latestUrl,
        userData: { isTopicList: true },
    }));
}

if (requests.length === 0) {
    log.warning('No URLs to crawl. Provide startUrls or enable useLatest.');
    await Actor.exit();
}

log.info(`Starting crawl with ${requests.length} initial requests`);

// Phase 2: Crawl topics via JSON API
let itemsScraped = 0;

const crawler = new CheerioCrawler({
    proxyConfiguration,
    maxConcurrency,
    maxRequestsPerMinute: 60,
    requestHandlerTimeoutSecs: 60,
    navigationTimeoutSecs: 60,
    ignoreSslErrors: true,
    additionalMimeTypes: ['application/json'],
    preNavigationHooks: [
        (_ctx, gotOptions) => {
            (gotOptions as any).headers = {
                ...(gotOptions as any).headers,
                'User-Agent': USER_AGENT,
                'Accept': 'application/json',
            };
        },
    ],
    async requestHandler({ request, body, log: rlog }) {
        if (maxItems && itemsScraped >= maxItems) return;

        let json: any;
        try {
            json = JSON.parse(body.toString());
        } catch {
            rlog.warning('Failed to parse JSON response', { url: request.url });
            return;
        }

        // Handle topic list pages (latest.json, category pages)
        if (request.userData.isTopicList) {
            const topics = json.topic_list?.topics ?? [];
            rlog.info(`Topic list: found ${topics.length} topics`, { url: request.url });

            const topicRequests = topics
                .filter((_: any, i: number) => !maxItems || itemsScraped + i < maxItems)
                .map((topic: any) => new Request({
                    url: `${BASE_URL}/t/${topic.slug}/${topic.id}.json`,
                }));

            if (topicRequests.length) {
                await crawler.addRequests(topicRequests);
            }

            // Follow pagination
            const moreTopicsUrl = json.topic_list?.more_topics_url;
            if (moreTopicsUrl && (!maxItems || itemsScraped + topics.length < maxItems)) {
                const nextUrl = moreTopicsUrl.startsWith('http')
                    ? moreTopicsUrl
                    : `${BASE_URL}${moreTopicsUrl}`;
                // Ensure .json suffix
                const jsonNextUrl = nextUrl.includes('.json') ? nextUrl : nextUrl.replace(/(\?|$)/, '.json$1');
                await crawler.addRequests([new Request({
                    url: jsonNextUrl,
                    userData: { isTopicList: true },
                })]);
            }
            return;
        }

        // Handle individual topic JSON
        if (!json.post_stream?.posts) {
            rlog.warning('No posts found in topic response', { url: request.url });
            return;
        }

        // Apply category filter
        if (categoryFilterSet) {
            const category = CATEGORIES[json.category_id as number];
            const slug = category?.slug ?? '';
            if (slug && !categoryFilterSet.has(slug)) {
                rlog.debug(`Skipping topic (category "${slug}" not in filter)`, { url: request.url });
                return;
            }
        }

        const output: ThreadOutput = extractFromDiscourseJson(json);

        await Dataset.pushData(output);
        itemsScraped++;
        rlog.info(`Scraped topic: ${output.title} (${output.totalPosts} posts)`, { threadId: output.threadId });
    },

    async failedRequestHandler({ request, log: rlog }, error) {
        rlog.warning(`Request failed: ${request.url}`, { error: (error as Error).message });
    },
});

await crawler.run(requests);

log.info(`Crawl finished. Scraped ${itemsScraped} topics.`);
await Actor.exit();
