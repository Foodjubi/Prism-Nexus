export interface RewardedAdProvider {
  available(): Promise<boolean>;
  show(): Promise<{ completed: boolean; receipt?: string }>;
}
export const offlineAds: RewardedAdProvider = {
  available: async () => false,
  show: async () => ({ completed: false }),
};
