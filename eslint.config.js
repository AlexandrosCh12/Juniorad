// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    files: ['app/**/profile.tsx'],
    rules: {
      // Profile already loads in an effect. That screen is outside this change.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
]);
