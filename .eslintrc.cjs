/**
 * ESLint config — `next/core-web-vitals` (Next 14 eslintrc format, TASKS §Testing & tooling).
 * Type-aware `@typescript-eslint` checks are deliberately NOT enabled: typescript-eslint 9 +
 * typescript 5.9 need the flat config format, and `tsc --noEmit` is already the type gate.
 * Policy rules that matter here: no HTML injection (ARCH security model) and no `any`.
 *
 * @type {import("eslint").Linter.Config}
 */
module.exports = {
  root: true,
  extends: ["next/core-web-vitals"],
  rules: {
    "react/no-danger": "error",
    "no-restricted-syntax": [
      "error",
      {
        selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
        message: "No dangerouslySetInnerHTML anywhere (ARCH §Security model).",
      },
    ],
  },
  ignorePatterns: [
    "out/",
    ".next/",
    "node_modules/",
    "public/sw.js",
    "public/workbox-*.js",
    "public/fallback-*.js",
    "public/swe-worker-*.js",
    "public/theme-boot.js",
    "next-env.d.ts",
  ],
};
