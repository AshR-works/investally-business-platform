// ESLint (D209, option C) : un jeu de règles court, choisi pour les erreurs que TypeScript ne voit pas.
// Bloquant sur tout le dépôt (`pnpm lint`, CI) : les 37 alertes de l'existant ont été corrigées à l'installation.
// La mise en forme relève de Prettier, pas d'ESLint.
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next*/**',
      '**/generated/**',
      '**/coverage/**',
      '**/next-env.d.ts',
      'docs/**',
      'deploy/**',
      'scripts/**',
      '**/*.js',
      '**/*.cjs',
      '**/*.mjs',
    ],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    // Les directives existantes visent aussi des règles non activées ici (no-explicit-any, no-control-regex) : elles documentent une intention.
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: {
      // Promesse lancée sans être attendue : une erreur passe inaperçue, une écriture se termine trop tard.
      '@typescript-eslint/no-floating-promises': 'error',
      // Promesse passée là où un résultat immédiat est attendu (condition, gestionnaire qui ne l'attend pas).
      '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: { attributes: false } }],
      // Variable, import ou paramètre inutilisé (préfixe « _ » pour un paramètre voulu).
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
    },
  },
  {
    files: [
      'apps/web/**/*.tsx',
      'apps/hr-web/**/*.tsx',
      'apps/admin-web/**/*.tsx',
      'apps/finance-web/**/*.tsx',
      'packages/ui/**/*.tsx',
      'apps/*-web/**/*.ts',
      'apps/web/**/*.ts',
      'packages/ui/**/*.ts',
    ],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      // Hook appelé sous condition ou hors d'un composant : état incohérent.
      'react-hooks/rules-of-hooks': 'error',
      // Dépendance oubliée d'un effet : données périmées à l'écran.
      'react-hooks/exhaustive-deps': 'error',
    },
  },
);
