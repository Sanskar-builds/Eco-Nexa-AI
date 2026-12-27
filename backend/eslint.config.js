import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/coverage/**',
      '**/.env',
      '**/.env.*',
      'src/data/departmentSubmissions.json',
    ],
  },
  {
    files: ['src/**/*.js', 'test/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.node,
    },
    rules: {
      ...js.configs.recommended.rules,
      // Keep existing backend conventions visible without blocking lint on
      // pre-existing unused parameters or variables.
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
      // ESLint 10 reports existing simulator branch assignments that are
      // intentionally kept untouched in this infrastructure-only task.
      'no-useless-assignment': 'warn',
    },
  },
];
