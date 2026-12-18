/* globals PIXI */
const retryAsync = require('../helpers/retry-async');
const applyTextureTheme = require('./apply-texture-theme');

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

/**
 * Loads a texture bundle from the textures configuration, applying the overrides
 * of the given theme (see applyTextureTheme).
 *
 * @param {string} basePath Base path of the texture files.
 * @param {object} texturesConfig The textures configuration (`config.textures`).
 * @param {string} bundle The name of the bundle to load.
 * @param {string} theme The name of the theme.
 * @returns {Promise<object>} The loaded textures, keyed by asset name.
 */
async function fetchThemedTextures(basePath, texturesConfig, bundle, theme) {
  return fetchTextures(basePath, applyTextureTheme(texturesConfig, theme), bundle);
}

module.exports = {
  fetchTextures,
  fetchThemedTextures,
};
