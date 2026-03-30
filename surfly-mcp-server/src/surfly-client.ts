/**
 * Surfly/Webfuse REST API client.
 * Uses the company key (ck_*) to manage spaces and sessions.
 */

const BASE_URL = 'https://webfu.se';

export interface SpaceInfo {
  id: number;
  name: string;
  slug: string;
  url: string;
  type: string;
  is_paused: boolean;
}

export class SurflyClient {
  private token: string;
  private spaceId: number;

  constructor(token: string, spaceId: number) {
    this.token = token;
    this.spaceId = spaceId;
  }

  private headers(): Record<string, string> {
    return {
      'Authorization': `Token ${this.token}`,
      'Content-Type': 'application/json',
    };
  }

  async getSpace(): Promise<SpaceInfo> {
    const res = await fetch(`${BASE_URL}/api/spaces/${this.spaceId}/`, {
      headers: this.headers(),
    });
    if (!res.ok) throw new Error(`Failed to get space: ${res.status} ${await res.text()}`);
    return res.json() as Promise<SpaceInfo>;
  }

  getSpaceUrl(): string {
    return `${BASE_URL}/+webfuse-mcp-demo/`;
  }
}
