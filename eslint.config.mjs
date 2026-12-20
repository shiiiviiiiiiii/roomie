import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  { ignores: ['**/node_modules/', '**/dist/', 'client/android/'] },
  js.configs.recommended,
  { rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }] } },
  {
    files: ['server/**/*.js', 'netlify/**/*.js'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
  {
    files: ['client/**/*.{js,jsx}'],
    plugins: { react, 'react-hooks': reactHooks },
    languageOptions: { globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: { 'react/jsx-uses-vars': 'error', 'react/jsx-no-target-blank': 'error', 'react/no-danger': 'error', 'react-hooks/rules-of-hooks': 'error' },
  },
  { files: ['client/vite.config.js'], languageOptions: { globals: globals.node } },
];
