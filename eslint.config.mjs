import js from "@eslint/js";
import comments from "@eslint-community/eslint-plugin-eslint-comments/configs";
import i18next from "eslint-plugin-i18next";
import sonarjs from "eslint-plugin-sonarjs";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

// One set of checks for every package. Tighten them freely; loosen them only
// with the maintainer's agreement. Inline `eslint-disable` comments are
// refused, so a rule cannot be switched off quietly in one file.
//
// `npm run lint` (scripts/lint.mjs) uses one thread, and runs take turns when
// memory is short. Two threads took about a quarter less time and 3 GB more, and
// several cards' runs together filled the computer's memory. No `--cache`:
// with type information, a change in one file can break a rule in another.
// `npm run lint:files -- <file>…` is for the files of one change.

// Asked elsewhere or about nothing here, at a quarter of the lint's time: what
// is deprecated, `@typescript-eslint/no-deprecated` says; the `aws-` rules read
// Amazon's cloud settings (its CDK), and Kobble has none.
const notAsked = Object.fromEntries(
  Object.keys(sonarjs.configs.recommended.rules)
    .filter((rule) => /^sonarjs\/(?:deprecation$|aws-)/.test(rule))
    .map((rule) => [rule, "off"]),
);

const limits = {
  "no-console": "error",
  complexity: ["error", 12],
  "max-depth": ["error", 3],
  "max-params": ["error", 5],
  "max-lines": [
    "error",
    { max: 300, skipBlankLines: true, skipComments: true },
  ],
  "max-lines-per-function": [
    "error",
    { max: 60, skipBlankLines: true, skipComments: true },
  ],
};

// Kobble's server never passes an error over without a word: a catch that
// does nothing writes a line (passedOver, src/log/passed-over.ts) or says in
// a comment why not. What did so before this rule is listed in
// eslint-suppressions.json, and the list may only get shorter
// (server/test/log-checks.test.ts).
const saidOrWhy = {
  rules: {
    "said-or-why": {
      meta: {
        type: "problem",
        schema: [],
        messages: {
          silent:
            "This error is passed over without a word: write a line (passedOver) or say in a comment why not.",
        },
      },
      create(context) {
        const source = context.sourceCode;
        const nothing = (body) =>
          body.type === "BlockStatement"
            ? body.body.length === 0
            : (body.type === "Identifier" && body.name === "undefined") ||
              (body.type === "Literal" && body.value === null);
        return {
          "CallExpression[callee.property.name='catch']"(node) {
            const [handler] = node.arguments;
            if (
              !handler ||
              (handler.type !== "ArrowFunctionExpression" &&
                handler.type !== "FunctionExpression") ||
              !nothing(handler.body) ||
              source.getCommentsInside(node).length > 0 ||
              source.getCommentsBefore(node).length > 0
            )
              return;
            context.report({ node: handler, messageId: "silent" });
          },
        };
      },
    },
  },
};

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      // The factory's scratch folder: throwaway files, project copies too.
      "**/factory/scratch/**",
      "coverage/**",
      "packages/dashboard/dist/**",
      // The kits' starters are whole products with their own checks
      // (each starter's npm run verify).
      "packages/kits/starters/**",
    ],
  },
  {
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: "error",
    },
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  sonarjs.configs.recommended,
  { rules: notAsked },
  comments.recommended,
  {
    files: ["**/*.ts"],
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@eslint-community/eslint-comments/no-use": "error",
      // As in the backend: a typed Promise may be forwarded without an
      // artificial await, including in test doubles.
      "@typescript-eslint/require-await": "off",
      // node:test's test() and describe() are awaited by the test runner
      // itself (typescript-eslint's documented setting for node:test).
      "@typescript-eslint/no-floating-promises": [
        "error",
        {
          allowForKnownSafeCalls: [
            {
              from: "package",
              name: ["test", "it", "describe", "suite"],
              package: "node:test",
            },
          ],
        },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
      "@typescript-eslint/restrict-template-expressions": [
        "error",
        { allowNumber: true },
      ],
      "sonarjs/todo-tag": "error",
      "sonarjs/fixme-tag": "error",
      eqeqeq: "error",
    },
  },
  {
    // The web interface runs in the browser, with its own TypeScript
    // settings, and follows React's rules of hooks.
    files: ["packages/dashboard/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: false,
        project: "packages/dashboard/tsconfig.json",
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: reactHooks.configs.recommended.rules,
  },
  {
    files: ["packages/*/src/**/*.{ts,tsx}", "packages/*/bin/**/*.ts"],
    rules: limits,
  },
  {
    // Markup puts one attribute per line, so a component passes 60 lines
    // while still doing one thing: functions in .tsx files get 80.
    files: ["packages/dashboard/src/**/*.tsx"],
    ignores: ["packages/dashboard/src/components/ui/**"],
    rules: {
      "max-lines-per-function": [
        "error",
        { max: 80, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  {
    // Every word a screen shows goes through i18next, in each language: a
    // screen's own JSX text, or a label for a screen reader, a tooltip, a
    // field's hint or a picture's text written straight in, is English
    // only. Names that are the same in every language, addresses, paths
    // and keyboard shortcuts are left out. shadcn's pieces have no words.
    files: ["packages/dashboard/src/**/*.tsx"],
    ignores: ["packages/dashboard/src/components/ui/**"],
    plugins: { i18next },
    rules: {
      "i18next/no-literal-string": [
        "error",
        {
          mode: "jsx-only",
          "jsx-attributes": {
            include: ["title", "aria-label", "placeholder", "alt", "label"],
          },
          words: {
            exclude: [
              // Only signs and digits.
              /^[^\p{L}]*$/u,
              /^(Kobble|kobble|Sprocket|GitHub|Jira|Claude Code)$/,
              // An address or a path, or a keyboard shortcut (⌘J).
              /^(https?:\/\/|\/|#|\.|⌘)/,
            ],
          },
        },
      ],
    },
  },
  {
    // Moving between pages goes through React Router: a <Link to="/page">
    // or useNavigate(), never the address written by hand, so the router
    // knows of every move. An anchor on the same page (href="#…") is
    // written as an id, not as a page.
    files: ["packages/dashboard/src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "AssignmentExpression > MemberExpression.left[property.name='hash']",
          message: "Go to a page with useNavigate() from react-router.",
        },
        {
          selector:
            "JSXAttribute[name.name='href'] > Literal[value=/^#/], JSXAttribute[name.name='href'] > JSXExpressionContainer > TemplateLiteral > TemplateElement:first-child[value.raw=/^#/]",
          message: 'Link to a page with <Link to="/page"> from react-router.',
        },
        // Everything in one row has one height and one shape: a Button's
        // size is its `size` (see the design guide), never its classes.
        ...[
          "Literal[value=OWN_SHAPE]",
          "TemplateElement[value.raw=OWN_SHAPE]",
        ].map((said) => ({
          selector:
            `JSXOpeningElement[name.name=/^(Button|InputGroupButton)$/] > JSXAttribute[name.name='className'] ${said}`.replace(
              "OWN_SHAPE",
              String.raw`/(^|\s|:)!?(h-|min-h-|max-h-|size-|rounded|text-(xs|sm|base|lg|[0-9]?xl|\[[0-9]))/`,
            ),
          message:
            "A Button's height, corners and text size come from its size (and `round`), never from className.",
        })),
      ],
    },
  },
  {
    // shadcn's generated pieces (npx shadcn add): kept as generated, so later
    // updates stay easy to compare.
    files: ["packages/dashboard/src/components/ui/**/*.tsx"],
    rules: {
      "sonarjs/prefer-read-only-props": "off",
      "sonarjs/function-return-type": "off",
      "@typescript-eslint/no-unnecessary-condition": "off",
      eqeqeq: "off",
    },
  },
  {
    // Command-line programs tell the person in the terminal what happens.
    files: ["packages/*/bin/**/*.ts"],
    rules: { "no-console": "off" },
  },
  {
    files: ["packages/server/src/**/*.ts", "packages/core/src/log/**/*.ts"],
    plugins: { kobble: saidOrWhy },
    rules: {
      "kobble/said-or-why": "error",
      "no-empty": ["error", { allowEmptyCatch: false }],
    },
  },
  {
    // The server's own program writes to the window through the log
    // (src/log/window.ts), so it has no bare console either.
    files: ["packages/server/bin/run-factory.ts"],
    rules: { "no-console": "error" },
  },
  {
    files: ["packages/*/test/**/*.ts"],
    rules: {
      "max-lines": [
        "error",
        { max: 600, skipBlankLines: true, skipComments: true },
      ],
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
  { files: ["*.mjs", "**/*.cjs"], ...tseslint.configs.disableTypeChecked },
  {
    files: ["**/*.cjs"],
    languageOptions: { globals: globals.node, sourceType: "commonjs" },
  },
);
