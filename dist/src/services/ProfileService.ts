import { MemoryService } from "../ai/memory/MemoryService";
import { IdentityProfile, UserMetrics } from "../types/DataTypes";

export class ProfileService {
  constructor(private memoryService: MemoryService) {}

  async getIdentityAndMetrics(uid: string): Promise<{ identityProfile: IdentityProfile; metrics: UserMetrics }> {
    const { identityProfile, metrics } = await this.memoryService.getOrInitUserMemory(uid);
    return { identityProfile, metrics };
  }

  async updateIdentityProfile(uid: string, patch: Partial<IdentityProfile>): Promise<void> {
    await this.memoryService.updateIdentityProfile(uid, patch);
  }

  async updateMetrics(uid: string, patch: Partial<UserMetrics>): Promise<void> {
    await this.memoryService.updateMetrics(uid, patch);
  }
}

