const { previewStyle } = require('./preview-style');

/**
 * Serves the web export under `/native-preview-uniwind/`, where its assets load from and where `serve-static` serves
 * it for the e2e suite, and names the style a native run draws, from PREVIEW_STYLE. A value no style has
 * fails here rather than on the device.
 */
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, baseUrl: '/native-preview-uniwind' },
  extra: { ...config.extra, previewStyle: previewStyle(process.env.PREVIEW_STYLE) },
});
