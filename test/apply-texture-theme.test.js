/* eslint-disable no-console */
const { expect } = require('chai');
const applyTextureTheme = require('../src/js/lib/helpers-client/apply-texture-theme');

function baseManifest() {
  return {
    bundles: [
      {
        name: 'town-view',
        assets: [
          { name: 'town-bg', srcs: 'city.png' },
          { name: 'player-1', srcs: 'player-1.json' },
          { name: 'player-2', srcs: 'player-2.json' },
        ],
      },
      {
        name: 'other',
        assets: [
          { name: 'icons', srcs: 'icons.json' },
        ],
      },
    ],
    themes: {
      dark: {
        bundles: [
          {
            name: 'town-view',
            assets: [
              { name: 'player-1', srcs: 'player-1-dark.json' },
            ],
          },
        ],
      },
    },
  };
}

describe('applyTextureTheme', () => {
  let warnings;
  let originalWarn;

  beforeEach(() => {
    warnings = [];
    originalWarn = console.warn;
    console.warn = (msg) => { warnings.push(msg); };
  });

  afterEach(() => {
    console.warn = originalWarn;
  });

  it('returns the base bundles when the theme has no overrides', () => {
    const manifest = baseManifest();
    expect(applyTextureTheme(manifest, 'default')).to.deep.equal({ bundles: manifest.bundles });
    expect(warnings).to.be.empty;
  });

  it('returns the base bundles when there are no themes', () => {
    const manifest = baseManifest();
    delete manifest.themes;
    expect(applyTextureTheme(manifest, 'dark')).to.deep.equal({ bundles: manifest.bundles });
  });

  it('replaces matching assets and leaves the rest untouched', () => {
    const result = applyTextureTheme(baseManifest(), 'dark');
    expect(result.bundles[0].assets).to.deep.equal([
      { name: 'town-bg', srcs: 'city.png' },
      { name: 'player-1', srcs: 'player-1-dark.json' },
      { name: 'player-2', srcs: 'player-2.json' },
    ]);
    expect(result.bundles[1]).to.deep.equal(baseManifest().bundles[1]);
    expect(warnings).to.be.empty;
  });

  it('only returns the bundles key', () => {
    const result = applyTextureTheme(baseManifest(), 'dark');
    expect(result).to.have.all.keys('bundles');
  });

  it('does not mutate the input manifest', () => {
    const manifest = baseManifest();
    const result = applyTextureTheme(manifest, 'dark');
    expect(manifest).to.deep.equal(baseManifest());
    result.bundles[0].assets[0].srcs = 'changed.png';
    expect(manifest.bundles[0].assets[0].srcs).to.equal('city.png');
  });

  it('ignores and warns about unknown assets', () => {
    const manifest = baseManifest();
    manifest.themes.dark.bundles[0].assets.push({ name: 'player-9', srcs: 'x.json' });
    const result = applyTextureTheme(manifest, 'dark');
    expect(result.bundles[0].assets.map((a) => a.name))
      .to.deep.equal(['town-bg', 'player-1', 'player-2']);
    expect(warnings).to.have.lengthOf(1);
    expect(warnings[0]).to.include('player-9');
  });

  it('ignores and warns about unknown bundles', () => {
    const manifest = baseManifest();
    manifest.themes.dark.bundles.push({
      name: 'missing',
      assets: [{ name: 'icons', srcs: 'x.json' }],
    });
    const result = applyTextureTheme(manifest, 'dark');
    expect(result.bundles.map((b) => b.name)).to.deep.equal(['town-view', 'other']);
    expect(result.bundles[1].assets[0].srcs).to.equal('icons.json');
    expect(warnings).to.have.lengthOf(1);
    expect(warnings[0]).to.include('missing');
  });
});
