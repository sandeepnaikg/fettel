module.exports = [
  {
    ignores: ['node_modules/**', 'app-logs/**']
  },
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs'
    },
    rules: {
      'no-console': 'off'
    }
  }
];
