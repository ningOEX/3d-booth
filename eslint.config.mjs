import js from '@eslint/js'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import pluginVue from 'eslint-plugin-vue'
import eslintConfigPrettier from 'eslint-config-prettier'
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended'

export default tseslint.config(
  // 全局忽略
  { ignores: ['dist', 'node_modules', '.trae', '.trae-html-share-packages', '.screenshots'] },

  // JS 基础
  js.configs.recommended,

  // TS 严格模式 —— 覆盖所有 TS/Vue 文件，统一 browser + node globals
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,mts,cts,vue}'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/consistent-type-imports': 'warn',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-empty-object-type': 'off',
    },
  },

  // Vue
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: { parser: tseslint.parser },
    },
    rules: {
      'vue/multi-word-component-names': 'off',
      'vue/no-v-html': 'off',
    },
  },

  // Node 环境配置文件
  {
    files: ['**/*.config.{js,mjs,ts}', 'scripts/**/*.mjs', 'scripts/**/*.js'],
    languageOptions: { globals: globals.node },
  },

  // Prettier 覆盖（必须放最后，才能关掉前面的格式规则）
  eslintPluginPrettierRecommended,
  eslintConfigPrettier,
)
