/* eslint-disable no-console */
const clone = require('../helpers/clone');

/**
 * Builds a PIXI.Assets manifest from the textures configuration, with the assets
 * overridden by the given theme (if any).
 *
 * Theme overrides are defined in `manifest.themes[theme].bundles`, with the same structure
 * as `manifest.bundles`. Each override asset replaces the base asset with the same name in the
 * bundle with the same name. Overrides for bundles or assets that don't exist in the base
 * manifest are ignored (with a warning).
 *
 * @param {object} manifest The textures configuration (`config.textures`).
 * @param {string} theme The name of the theme.
 * @returns {{bundles: object[]}} A manifest that can be passed to PIXI.Assets.init.
 */
function applyTextureTheme(manifest, theme) {
  const bundles = clone(manifest.bundles || []);
  const overrideBundles = manifest.themes?.[theme]?.bundles || [];

  overrideBundles.forEach((overrideBundle) => {
    const bundle = bundles.find((b) => b.name === overrideBundle.name);
    if (!bundle) {
      console.warn(`Texture theme "${theme}": bundle "${overrideBundle.name}" not found.`);
      return;
    }
    (overrideBundle.assets || []).forEach((overrideAsset) => {
      const index = bundle.assets.findIndex((a) => a.name === overrideAsset.name);
      if (index === -1) {
        console.warn(`Texture theme "${theme}": asset "${overrideAsset.name}" not found in bundle "${bundle.name}".`);
        return;
      }
      bundle.assets[index] = clone(overrideAsset);
    });
  });

  return { bundles };
}

module.exports = applyTextureTheme;
