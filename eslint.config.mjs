import antfu from '@antfu/eslint-config'

export default antfu({
  vue: false,
  stylistic: {
    indent: 2,
    quotes: 'single',
    semi: false
  },
  // 只检查 electron/ 和 scripts/ 目录
  ignores: ['*', '**/*', '!electron/**', '!scripts/**'],
  rules: {
    'no-console': 'off',
    'no-unused-vars': 'warn',
    'style/comma-dangle': ['error', 'never'],
    'eslint-comments/no-unlimited-disable': 'off',
    // CommonJS 项目允许 require
    'no-var': 'off',
    '@typescript-eslint/no-var-requires': 'off'
  }
})
