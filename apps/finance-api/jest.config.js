module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  // Expression régulière plutôt que testMatch : les motifs glob ignorent les dossiers cachés, et un dossier de travail placé sous `.claude/` ne trouverait aucun test.
  testRegex: '(src|test)[/\\\\].*\\.spec\\.ts$',
};
