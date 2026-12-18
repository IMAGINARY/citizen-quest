/* eslint-disable no-console */
const yaml = require('js-yaml');
const CfgReaderFetch = require('./lib/loader/cfg-reader-fetch');
const CfgLoader = require('./lib/loader/cfg-loader');
const showFatalError = require('./lib/helpers-web/show-fatal-error');
const CharEditApp = require('./lib/app/char-edit-app');
require('../sass/default.scss');
const { fetchTextures } = require('./lib/helpers-client/fetch-textures');

(async () => {
  try {
    const cfgLoader = new CfgLoader(CfgReaderFetch, yaml.load);
    const config = await cfgLoader.load([
      'config/game.yml',
    ]).catch((err) => {
      throw new Error(`Error loading configuration: ${err.message}`);
    });

    const textures = await fetchTextures('./static/textures', {
      bundles: [
        {
          name: 'town-view',
          assets: [
            {
              name: 'sprites-char',
              srcs: 'sprites-char.json',
            },
          ],
        },
      ],
    }, 'town-view');

    const charEditApp = new CharEditApp(config, textures);
    $('[data-component="CharEditApp"]').replaceWith(charEditApp.$element);
  } catch (err) {
    showFatalError(err.message, err);
    console.error(err);
  }
})();
