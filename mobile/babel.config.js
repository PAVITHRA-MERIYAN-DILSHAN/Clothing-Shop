module.exports = function (api) {
  api.cache(true);
  return {
    // zustand's ESM build uses import.meta.env, which a normal <script> (the dev server) cannot parse on web.
    presets: [['babel-preset-expo', { unstable_transformImportMeta: true }]],
  };
};
