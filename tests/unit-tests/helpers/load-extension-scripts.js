/**
 * Loads the extension's real (bundler-free, export-free) scripts into an isolated context so the unit tests exercise
 * the shipped code rather than a copy of it. The scripts share state through globals, so they are evaluated in load
 * order in one context, exactly as the browser does; `evaluate` then reads a global or runs an expression in it.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const srcRoot = path.resolve(__dirname, '../../../src');

/**
 * @param {string[]} files - script paths relative to src/, in load order (defaults to icons.js then core.js)
 * @param {Object} globals - extra globals to expose to the scripts (e.g. a fetch stub)
 * @returns {{ evaluate: (expression: string) => any, context: Object }}
 */
function loadExtensionScripts(files = ['content/js/icons.js', 'content/js/core.js'], globals = {}) {
    const context = vm.createContext({ console, URL, URLSearchParams, setTimeout, clearTimeout, ...globals });

    for (const file of files) {
        vm.runInContext(fs.readFileSync(path.join(srcRoot, file), 'utf8'), context, { filename: file });
    }

    return {
        context,
        evaluate: (expression) => vm.runInContext(expression, context)
    };
}

module.exports = { loadExtensionScripts };
