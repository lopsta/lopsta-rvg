import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";

const commonRules = {
  "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
  "no-undef": "error",
  "no-eval": "error",
};

export default [
  {
    ignores: ["node_modules/**", "dist/**", "release/**", "coverage/**", "src/shared/generated/**"],
  },
  {
    files: ["src/renderer/**/*.{js,jsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: globals.browser,
    },
    plugins: { "react-hooks": reactHooks, "react-refresh": reactRefresh },
    rules: {
      ...commonRules,
      ...reactHooks.configs.flat.recommended.rules,
    },
  },
  {
    files: ["src/renderer/**/*.jsx"],
    rules: { "react-refresh/only-export-components": ["error", { allowConstantExport: true }] },
  },
  {
    files: ["src/electron/**/*.js", "scripts/**/*.js", "*.config.js"],
    languageOptions: { ecmaVersion: "latest", sourceType: "module", globals: globals.nodeBuiltin },
    rules: commonRules,
  },
  {
    files: ["src/shared/**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.browser, ...globals.nodeBuiltin },
    },
    rules: commonRules,
  },
  {
    files: ["tests/**/*.{js,jsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.nodeBuiltin, ...globals.browser },
    },
    rules: commonRules,
  },
  {
    files: ["**/*.cjs"],
    languageOptions: { ecmaVersion: "latest", sourceType: "commonjs", globals: globals.node },
    rules: commonRules,
  },
];
