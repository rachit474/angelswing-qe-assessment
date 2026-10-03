import type { BrowserContext } from '@playwright/test';

/**
 * Third-party hosts seen on emicalculator.net (2026-10-03) that are not part of the calculator:
 * ads, ad-quality beacons, consent messaging, analytics and tag manager.
 * Blocking them stops overlays from intercepting clicks and makes runs faster and less flaky.
 * Fonts, jQuery UI and Highcharts are served first-party and are NOT blocked.
 */
export const BLOCKED_HOSTS: RegExp =
  /(googlesyndication|doubleclick|googleadservices|adservice\.google|adtrafficquality|fundingchoicesmessages|googletagmanager|google-analytics|analytics\.google|facebook|gravatar)/i;

export async function blockThirdParty(context: BrowserContext): Promise<void> {
  if (process.env.BLOCK_ADS === '0') return;
  await context.route(BLOCKED_HOSTS, route => route.abort());
}
