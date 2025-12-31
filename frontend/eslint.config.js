import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import pluginVue from 'eslint-plugin-vue'
import eslintConfigPrettier from 'eslint-config-prettier'
import globals from 'globals'

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
      },
    },
  },
  {
    languageOptions: {
      globals: {
        ...globals.browser, // 启用浏览器环境全局变量 (setTimeout, alert, etc.)
        console: 'readonly',
        process: 'readonly',
        HTMLElement: 'readonly',
        Element: 'readonly',
      },
    },
    rules: {
      // 允许console在开发环境使用(通过logger工具)
      'no-console': process.env.NODE_ENV === 'production' ? 'error' : 'off',
      // v-html使用警告(已使用DOMPurify)
      'vue/no-v-html': 'warn',
    },
  },
  eslintConfigPrettier
)
