import fetch from 'node-fetch';
import * as cheerio from 'cheerio';
import { URL } from 'url';
import { md5 } from './hash.js';

export interface CrawlOptions {
  maxDepth: number;
  userAgent: string;
  delayMs: number;
  respectRobotsTxt: boolean;
}

export interface CrawledPage {
  url: string;
  title: string;
  content: string;
  contentHash: string;
  links: string[];
}

export class Crawler {
  private visited = new Set<string>();
  private queue: Array<{ url: string; depth: number }> = [];
  private options: CrawlOptions;
  private robotsTxtCache = new Map<string, Set<string>>();

  constructor(options: CrawlOptions) {
    this.options = options;
  }

  async crawl(startUrls: string[]): Promise<CrawledPage[]> {
    const pages: CrawledPage[] = [];
    const seenHashes = new Set<string>();

    // Initialize queue
    for (const url of startUrls) {
      this.queue.push({ url: this.normalizeUrl(url), depth: 0 });
    }

    while (this.queue.length > 0) {
      const { url, depth } = this.queue.shift()!;

      // Skip if already visited
      if (this.visited.has(url)) {
        continue;
      }

      // Skip if beyond max depth
      if (depth > this.options.maxDepth) {
        continue;
      }

      // Check robots.txt if enabled
      if (this.options.respectRobotsTxt) {
        const allowed = await this.isAllowedByRobotsTxt(url);
        if (!allowed) {
          console.warn(`Skipping ${url} (disallowed by robots.txt)`);
          continue;
        }
      }

      // Mark as visited
      this.visited.add(url);

      try {
        // Fetch page
        const page = await this.fetchPage(url);

        // Deduplicate by content hash
        if (seenHashes.has(page.contentHash)) {
          continue;
        }
        seenHashes.add(page.contentHash);

        pages.push(page);

        // Add links to queue for next depth level
        if (depth < this.options.maxDepth) {
          for (const link of page.links) {
            const linkUrl = this.resolveUrl(url, link);
            if (linkUrl && this.isSameDomain(startUrls[0], linkUrl)) {
              this.queue.push({ url: linkUrl, depth: depth + 1 });
            }
          }
        }

        // Respect delay
        if (this.options.delayMs > 0 && this.queue.length > 0) {
          await this.sleep(this.options.delayMs);
        }
      } catch (error) {
        console.warn(`Failed to crawl ${url}:`, error);
      }
    }

    return pages;
  }

  private async fetchPage(url: string): Promise<CrawledPage> {
    const response = await fetch(url, {
      headers: {
        'User-Agent': this.options.userAgent,
      },
      redirect: 'follow',
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // Remove script, style, and other non-content elements
    $('script, style, nav, header, footer, aside, iframe, noscript').remove();

    // Extract title
    const title = $('title').text().trim() || $('h1').first().text().trim() || '';

    // Extract main content
    const content = $('body').text().replace(/\s+/g, ' ').trim();

    // Extract links
    const links: string[] = [];
    $('a[href]').each((_, el) => {
      const href = $(el).attr('href');
      if (href) {
        links.push(href);
      }
    });

    return {
      url,
      title,
      content,
      contentHash: md5(content),
      links,
    };
  }

  private async isAllowedByRobotsTxt(url: string): Promise<boolean> {
    try {
      const parsedUrl = new URL(url);
      const robotsUrl = `${parsedUrl.protocol}//${parsedUrl.host}/robots.txt`;

      if (!this.robotsTxtCache.has(robotsUrl)) {
        const response = await fetch(robotsUrl, {
          headers: { 'User-Agent': this.options.userAgent },
        });

        const disallowed = new Set<string>();
        if (response.ok) {
          const text = await response.text();
          const lines = text.split('\n');
          let relevantSection = false;

          for (const line of lines) {
            const trimmed = line.trim().toLowerCase();
            if (trimmed.startsWith('user-agent:')) {
              const agent = trimmed.substring(11).trim();
              relevantSection = agent === '*' || agent === 'ragkit-crawler';
            } else if (relevantSection && trimmed.startsWith('disallow:')) {
              const path = trimmed.substring(9).trim();
              if (path) {
                disallowed.add(path);
              }
            }
          }
        }

        this.robotsTxtCache.set(robotsUrl, disallowed);
      }

      const disallowed = this.robotsTxtCache.get(robotsUrl)!;
      const path = new URL(url).pathname;

      for (const pattern of disallowed) {
        if (path.startsWith(pattern)) {
          return false;
        }
      }

      return true;
    } catch (error) {
      // If we can't fetch robots.txt, allow the crawl
      return true;
    }
  }

  private normalizeUrl(url: string): string {
    try {
      const parsed = new URL(url);
      // Remove fragment
      parsed.hash = '';
      // Remove trailing slash for consistency
      if (parsed.pathname.endsWith('/') && parsed.pathname.length > 1) {
        parsed.pathname = parsed.pathname.slice(0, -1);
      }
      return parsed.toString();
    } catch {
      return url;
    }
  }

  private resolveUrl(base: string, relative: string): string | null {
    try {
      return new URL(relative, base).toString();
    } catch {
      return null;
    }
  }

  private isSameDomain(url1: string, url2: string): boolean {
    try {
      const parsed1 = new URL(url1);
      const parsed2 = new URL(url2);
      return parsed1.host === parsed2.host;
    } catch {
      return false;
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
