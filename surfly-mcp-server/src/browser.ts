/**
 * Browser automation engine using Playwright.
 * Manages a headless Chromium instance that powers the MCP tools.
 */

import { chromium, Browser, Page, BrowserContext } from 'playwright';

export class BrowserEngine {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;

  async launch(): Promise<void> {
    this.browser = await chromium.launch({
      headless: true,
      executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    });
    this.context = await this.browser.newContext({
      viewport: { width: 1280, height: 800 },
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    });
    this.page = await this.context.newPage();
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.context = null;
      this.page = null;
    }
  }

  private getPage(): Page {
    if (!this.page) throw new Error('Browser not launched. Call launch() first.');
    return this.page;
  }

  async navigate(url: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const page = this.getPage();
      const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      return {
        success: true,
        data: {
          url: page.url(),
          title: await page.title(),
          status: response?.status() ?? null,
        },
      };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  }

  async click(selector: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const page = this.getPage();
      await page.click(selector, { timeout: 10000 });
      // Wait briefly for navigation/updates
      await page.waitForTimeout(500);
      return {
        success: true,
        data: {
          clicked: selector,
          currentUrl: page.url(),
          title: await page.title(),
        },
      };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  }

  async extractText(selector: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const page = this.getPage();
      const elements = await page.$$(selector);
      if (elements.length === 0) {
        return { success: false, error: `No elements found matching: ${selector}` };
      }
      const texts: string[] = [];
      for (const el of elements) {
        const text = await el.textContent();
        if (text) texts.push(text.trim());
      }
      return {
        success: true,
        data: {
          selector,
          count: texts.length,
          texts,
        },
      };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  }

  async fillForm(fields: Record<string, string>): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const page = this.getPage();
      const filled: string[] = [];
      for (const [selector, value] of Object.entries(fields)) {
        await page.fill(selector, value, { timeout: 10000 });
        filled.push(selector);
      }
      return {
        success: true,
        data: {
          filled,
          count: filled.length,
        },
      };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  }

  async waitFor(selector: string, timeout: number = 10000): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const page = this.getPage();
      await page.waitForSelector(selector, { timeout });
      return {
        success: true,
        data: {
          selector,
          found: true,
        },
      };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  }

  async getPageState(): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const page = this.getPage();
      const title = await page.title();
      const url = page.url();
      // Get visible text summary (first 2000 chars of body text)
      const bodyText = await page.evaluate(() => {
        const body = document.body;
        if (!body) return '';
        return body.innerText.slice(0, 2000);
      });
      return {
        success: true,
        data: {
          url,
          title,
          visibleText: bodyText,
        },
      };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  }
}
