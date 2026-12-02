/* node 头运行自测：node tests/run-tests.js */
global.window = global;
global.localStorage = { _d: {}, getItem: function (k) { return Object.prototype.hasOwnProperty.call(this._d, k) ? this._d[k] : null; }, setItem: function (k, v) { this._d[k] = String(v); }, removeItem: function (k) { delete this._d[k]; } };
global.document = { addEventListener: function () {}, getElementById: function () { return null; }, querySelector: function () { return null; } };
require('../js/data.js');
require('../js/store.js');
require('../js/engine.js');
require('../js/parse.js');
require('../js/ics.js');
require('../js/app.js');
require('../js/tests.js');
var R = UC.tests.run();
var pass = R.filter(function (x) { return x.pass; }).length;
R.forEach(function (x) { console.log((x.pass ? 'PASS' : 'FAIL') + '  ' + x.name + '  | ' + x.detail); });
console.log('\n' + pass + ' / ' + R.length + ' 通过');
process.exit(pass === R.length ? 0 : 1);