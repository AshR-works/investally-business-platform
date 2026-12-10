// Expression régulière plutôt que testMatch : les motifs glob ignorent les dossiers cachés (dossier de travail sous `.claude/`).
module.exports = { preset: 'ts-jest', testEnvironment: 'node', rootDir: '.', testRegex: 'src[/\\\\].*\\.spec\\.ts$' };
