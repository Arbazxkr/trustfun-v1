module.exports = {
  extends: [
    'eslint:recommended'
  ],
  env: {
    node: true,
    es6: true
  },
  ignorePatterns: [
    'node_modules/',
    'dist/',
    'target/',
    'sbf-sdk/',
    'solanafromgit/',
    'raydium-analysis/',
    'frontend/node_modules/',
    'backend/node_modules/',
    'sdk/node_modules/',
    '**/*.js'
  ]
};
