/* globals PIXI */
const retryAsync = require('../helpers/retry-async');

async function fetchTextures(basePath, manifest, bundle) {
  PIXI.Assets.resolver.setDefaultSearchParams({
    t: Date.now(), // Cache buster
  });
  await PIXI.Assets.init({
    basePath,
    manifest,
  });
  // Loading a bundle fires all requests in parallel, and a single transient network
  // error (e.g. "TypeError: Failed to fetch") rejects the whole bundle. Retrying is
  // cheap: the PIXI loader caches the assets that succeeded and only re-fetches the
  // ones that failed.
  return retryAsync(() => PIXI.Assets.loadBundle(bundle), {
    onRetry: (err, retry) => {
      // eslint-disable-next-line no-console
      console.warn(`Error loading textures (retry ${retry}): ${err.message}`);
    },
  });
}

module.exports = fetchTextures;
