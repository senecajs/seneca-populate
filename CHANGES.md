# Changes

## 3.0.0 2026-12-25

First entry of this change log. Earlier versions are on npm and in the git
history.

* Seneca 4: the peer dependency is `seneca` `^4.0.0`. Seneca 3 users stay
  on `seneca-populate@2`.
* Node.js 24 or later (`engines.node` `>=24`, was `>=8`).
* `@seneca/entity` `^29.0.0` is a peer dependency. The plugin always needed
  an entity plugin with its in-memory store, but did not declare it. Load
  `@seneca/entity` by its full name.
* Do not load `seneca-promisify` any more: Seneca 4 has promises built in.
* The option defaults are Seneca 4 defaults instead of Joi schemas. On
  Seneca 4, a Joi schema becomes the value of the option. The options, their
  types and their default values are the same: `folder`, `file` and `prefix`
  are strings and must not be empty, and `file` has no default.
* Breaking: an option that the plugin does not have, at the top or in
  `limits`, stops it with `invalid_plugin_option`. Seneca 3 ignored it.
* `defaults` is now a function of `{ valid }`, the Seneca 4 form. Code that
  read `require('seneca-populate').defaults` as an object must read the
  options of the loaded plugin instead.
* Specification files run with `seneca-msg-test` 5 (was 3.1).
* Fix: `cmd:import` replies when the data is in the store. Before, it did not
  wait for the import, so an import that failed was not reported and could
  not be run again. The `import` option also waits for the data before the
  plugin is ready.
* Fix: the option `limits.depends` has an effect. A specification file with
  more than that number of `depends` entries (22 by default) fails with
  `exceeds_depends_limit`. The number was never checked.
* Fix: `fix` in a specification file is added to the pattern of each call, as
  in `seneca-msg-test`. It had no effect. Its newer name, `pattern`, works as
  before, and is used when both are given.
* The plugin no longer uses the deprecated `seneca.util.deepextend`.
* The dependency `@hapi/joi` is removed.
* README: install line and quick example for Seneca 4.
* Tests run on the Node.js test runner (`node:test`) with
  `node:assert/strict`. `@hapi/lab` and `@hapi/code` are removed. The 7
  tests are the same, 5 new ones check the options, the error codes, the
  fixes and the message descriptions, and `npm test` still fails below 80%
  line coverage. The repository has an `.nvmrc` that selects Node.js 24.
* `repository`, `bugs` and `homepage` point to `senecajs/seneca-populate`,
  and `publishConfig` sets public access. `package-lock.json`, the Travis CI
  file and the `coveralls` script are removed.
