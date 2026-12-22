import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Animation comes from Motion's React entry point only.
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [{ name: "motion", message: "Import from \"motion/react\"." }],
          patterns: [
            {
              group: ["framer-motion", "framer-motion/*"],
              message: "Use Motion: import from \"motion/react\".",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
