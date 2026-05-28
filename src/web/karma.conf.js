const path = require('node:path');

module.exports = function configureKarma(config) {
  config.set({
    frameworks: ['jasmine'],
    client: {
      jasmine: {},
      clearContext: false,
    },
    reporters: ['progress', 'coverage'],
    coverageReporter: {
      dir: path.join(__dirname, './coverage/web'),
      subdir: '.',
      reporters: [{ type: 'html' }, { type: 'lcovonly' }, { type: 'text-summary' }],
      check: {
        global: {
          statements: 100,
          branches: 100,
          functions: 100,
          lines: 100,
        },
      },
    },
    browsers: ['ChromeHeadless'],
    restartOnFileChange: true,
  });
};
