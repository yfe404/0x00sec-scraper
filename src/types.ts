export interface Input {
    startUrls?: { url: string }[];
    useLatest?: boolean;
    categoryFilter?: string[];
    maxItems?: number;
    maxConcurrency?: number;
    proxyConfiguration?: object;
}

export interface ThreadOutput {
    url: string;
    threadId: number;
    title: string;
    forum: string;
    forumUrl: string;
    posts: PostData[];
    totalPosts: number;
    scrapedAt: string;
}

export interface PostData {
    postId: string;
    author: string;
    authorTitle: string;
    content: string;
    contentHtml: string;
    date: string;
    isFirstPost: boolean;
}
