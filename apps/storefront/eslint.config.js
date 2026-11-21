import prettier from 'eslint-config-prettier';
import { fileURLToPath } from 'node:url';
import { includeIgnoreFile } from '@eslint/compat';
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';
import { loadConfig } from '@sveltejs/load-config';

const svelteConfig = (await loadConfig('./', { traverse: false }))?.config;

const gitignorePath = fileURLToPath(new URL('../../.gitignore', import.meta.url));

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	// Stock shadcn-svelte components are never edited (re-pulled from the registry
	// instead), so our app-level lint rules don't apply to them. Same for the stock
	// hooks the CLI writes to its "hooks" alias (e.g. is-mobile for the Sidebar).
	{ ignores: ['src/lib/components/bits-shadcn/', 'src/lib/components/hooks/'] },
	js.configs.recommended,
	...ts.configs.recommended,
	...svelte.configs.recommended,
	prettier,
	...svelte.configs.prettier,
	{
		languageOptions: { globals: { ...globals.browser, ...globals.node } },

		rules: {
			// typescript-eslint strongly recommend that you do not use the no-undef lint rule on TypeScript projects.
			// see: https://typescript-eslint.io/troubleshooting/faqs/eslint/#i-get-errors-from-the-no-undef-rule-about-global-variables-not-being-defined-even-though-there-are-no-typescript-errors
			'no-undef': 'off'
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],

		languageOptions: {
			parserOptions: {
				// Typed linting is off for Svelte files: since the TypeScript 6 / ESLint 10
				// upgrade (2026-11-21), typescript-eslint's project service crashes on .svelte
				// files without a <script> block ("Parsing error: Cannot read properties of
				// undefined"). No enabled rule needs type information. Re-test with `true`
				// after future typescript-eslint / svelte-eslint-parser updates.
				projectService: false,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser,
				svelteConfig
			}
		}
	}
);
