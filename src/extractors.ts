import { BASE_URL, CATEGORIES } from './constants.js';
import type { ThreadOutput, PostData } from './types.js';

interface DiscoursePost {
    id: number;
    username: string;
    name: string | null;
    user_title: string | null;
    cooked: string;
    created_at: string;
    post_number: number;
    topic_id: number;
    topic_slug: string;
}

interface DiscourseTopic {
    id: number;
    title: string;
    slug: string;
    category_id: number;
    posts_count: number;
    post_stream: {
        posts: DiscoursePost[];
        stream?: number[];
    };
}

export function extractFromDiscourseJson(json: DiscourseTopic): ThreadOutput {
    const category = CATEGORIES[json.category_id];
    const categoryName = category?.name ?? `Category ${json.category_id}`;
    const categorySlug = category?.slug ?? `category-${json.category_id}`;

    const posts: PostData[] = json.post_stream.posts.map((post) => {
        // Strip HTML tags for clean text content
        const content = post.cooked
            .replace(/<aside class="quote[^"]*"[\s\S]*?<\/aside>/g, '') // Remove quote blocks
            .replace(/<[^>]+>/g, '') // Strip remaining HTML
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/\n{3,}/g, '\n\n')
            .trim();

        return {
            postId: `post-${post.id}`,
            author: post.username,
            authorTitle: post.user_title ?? '',
            content,
            contentHtml: post.cooked,
            date: post.created_at,
            isFirstPost: post.post_number === 1,
        };
    });

    return {
        url: `${BASE_URL}/t/${json.slug}/${json.id}`,
        threadId: json.id,
        title: json.title,
        forum: categoryName,
        forumUrl: `${BASE_URL}/c/${categorySlug}/${json.category_id}`,
        posts,
        totalPosts: posts.length,
        scrapedAt: new Date().toISOString(),
    };
}
