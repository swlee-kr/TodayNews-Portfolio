import js from "@eslint/js";
import pluginVue from "eslint-plugin-vue";
import globals from "globals";

export default [
  { ignores: ["dist/**"] },
  js.configs.recommended,
  ...pluginVue.configs["flat/essential"],
  {
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.browser },
    },
    rules: {
      // catch (e) {} 처럼 쓰지 않는 예외 변수는 허용
      "no-unused-vars": ["error", { caughtErrors: "none" }],
    },
  },
];
