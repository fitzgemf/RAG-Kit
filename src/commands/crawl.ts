import { writeFileSync } from 'fs';
import { join } from 'path';
import { loadConfig } from '../lib/config.js';
import { logger } from '../lib/logger.js';
import { Crawler, CrawledPage } from '../lib/crawler.js';
import { chunkText } from '../lib/chunker.js';
import { generateId } from '../lib/hash.js';
import { CrawlOutput, ContentChunk } from '../types.js';

export async function crawlCommand(options: { config?: string }): Promise<void> {
  logger.info('Starting crawl...');
  
  try {
    // Load configuration
    const config = loadConfig(options.config);
    
    if (config.crawl.urls.length === 0) {
      logger.error('No URLs configured in ragkit.config.json');
      process.exit(1);
    }
    
    logger.info(`Crawling ${config.crawl.urls.length} URL(s) with max depth ${config.crawl.maxDepth}`);
    
    // Initialize crawler
    const crawler = new Crawler({
      maxDepth: config.crawl.maxDepth,
      userAgent: config.crawl.userAgent,
      delayMs: config.crawl.delayMs,
      respectRobotsTxt: config.crawl.respectRobotsTxt,
    });
    
    // Start crawling
    logger.startSpinner('Crawling pages...');
    const startTime = Date.now();
    const pages = await crawler.crawl(config.crawl.urls);
    const crawlDuration = Date.now() - startTime;
    
    logger.succeedSpinner(`Crawled ${pages.length} pages in ${(crawlDuration / 1000).toFixed(1)}s`);
    
    if (pages.length === 0) {
      logger.warn('No pages were crawled. Check your URLs and network connection.');
      return;
    }
    
    // Chunk content
    logger.startSpinner('Chunking content...');
    const chunks: ContentChunk[] = [];
    let totalChunks = 0;
    
    for (const page of pages) {
      const pageChunks = chunkText(page.content, {
        chunkSize: config.chunking.chunkSize,
        overlap: config.chunking.overlap,
        strategy: config.chunking.strategy,
      });
      
      pageChunks.forEach((chunkContent, index) => {
        chunks.push({
          id: generateId('chunk'),
          url: page.url,
          content: chunkContent,
          chunkIndex: index,
          totalChunks: pageChunks.length,
          metadata: {
            title: page.title,
            crawledAt: new Date().toISOString(),
            contentHash: page.contentHash,
          },
        });
      });
      
      totalChunks += pageChunks.length;
    }
    
    logger.succeedSpinner(`Created ${totalChunks} chunks`);
    
    // Create output
    const output: CrawlOutput = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      config: {
        urls: config.crawl.urls,
        maxDepth: config.crawl.maxDepth,
        chunkSize: config.chunking.chunkSize,
        overlap: config.chunking.overlap,
      },
      chunks,
      stats: {
        totalPages: pages.length,
        totalChunks,
        duplicatesRemoved: 0, // Handled in crawler
        errors: 0,
      },
    };
    
    // Write output
    const outputPath = join(process.cwd(), 'crawl-output.json');
    writeFileSync(outputPath, JSON.stringify(output, null, 2));
    
    console.log();
    logger.success('Crawl complete!');
    console.log();
    logger.info('Statistics:');
    console.log(`  Pages crawled: ${pages.length}`);
    console.log(`  Total chunks: ${totalChunks}`);
    console.log(`  Avg chunks per page: ${(totalChunks / pages.length).toFixed(1)}`);
    console.log();
    logger.info('Output saved to: crawl-output.json');
    console.log();
    logger.info('Next steps:');
    console.log('  1. Review crawl-output.json');
    console.log('  2. Implement your ingest script (see ingest/example.py)');
    console.log('  3. Run: ragkit eval');
    console.log();
    
  } catch (error) {
    logger.error(`Crawl failed: ${error}`);
    process.exit(1);
  }
}
