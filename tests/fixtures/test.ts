import { test as base, expect } from '@playwright/test';
import { EmiPage } from '../pages/EmiPage';
import { blockThirdParty } from '../utils/adblock';

type Fixtures = {
  /** Calculator page object, already opened with ads/trackers blocked. */
  emi: EmiPage;
};

export const test = base.extend<Fixtures>({
  context: async ({ context }, use) => {
    await blockThirdParty(context);
    await use(context);
  },
  emi: async ({ page }, use) => {
    const emi = new EmiPage(page);
    await emi.open();
    await use(emi);
  },
});

export { expect };
