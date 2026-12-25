/* Copyright (c) 2018-2026 voxgig and other contributors, MIT License */
'use strict'

const Path = require('node:path')

const { test } = require('node:test')
const Assert = require('node:assert/strict')

const PluginValidator = require('seneca-plugin-validator')
const Seneca = require('seneca')
const Plugin = require('..')
const Docs = require('../populate-docs')

test('validate', PluginValidator(Plugin, module))

test('load', async () => {
  await seneca_instance({}).ready()
})

test('intern', async () => {
  Assert.deepEqual(
    Plugin.intern.load_data({ data: '{"a":1}' }, Seneca.util.deep),
    { a: 1 }
  )

  Assert.deepEqual(
    Plugin.intern.load_data({ data: { a: 1 } }, Seneca.util.deep),
    { a: 1 }
  )

  Assert.deepEqual(
    Plugin.intern.load_data(
      { data: { a: 1 }, file: __dirname + '/data0.js' },
      Seneca.util.deep
    ),
    { a: 1, b: 2 }
  )

  Assert.deepEqual(
    Plugin.intern.load_data(
      { data: { a: 1 }, files: __dirname + '/data0.js' },
      Seneca.util.deep
    ),
    { a: 1, b: 2 }
  )

  Assert.deepEqual(
    Plugin.intern.load_data(
      { data: { a: 1 }, file: [__dirname + '/data0.js'] },
      Seneca.util.deep
    ),
    { a: 1, b: 2 }
  )

  Assert.deepEqual(
    Plugin.intern.load_data(
      { data: { a: 1 }, files: [__dirname + '/data0.js'] },
      Seneca.util.deep
    ),
    { a: 1, b: 2 }
  )

  Assert.deepEqual(
    Plugin.intern.load_data(
      {
        data: { a: 1 },
        files: [__dirname + '/data0.js', __dirname + '/data1.json'],
      },
      Seneca.util.deep
    ),
    { a: 1, b: 3, c: 4 }
  )
})

test('export_import', async () => {
  var opts = { strict: false, once: false, folder: __dirname + '/data' }
  var b = Date.now()

  var si0 = seneca_instance(opts)
  await si0.ready()

  await si0.entity('foo/bar').data$({ a: 1, b: b }).save$()
  await si0.post('role:populate,cmd:export')

  var si1 = seneca_instance(Object.assign(opts, { once: true }), null, false)
  await si1.ready()

  await si1.post('role:populate,cmd:import')

  var foo_bar = await si1.entity('foo/bar').load$({ a: 1 })
  Assert.equal(foo_bar.a, 1)
  Assert.equal(foo_bar.b, b)

  // verify auto import of most recent on startup if option import=true
  var si2 = seneca_instance({ import: true, folder: __dirname + '/data' })
  await si2.ready()

  foo_bar = await si2.entity('foo/bar').load$({ a: 1 })
  Assert.equal(foo_bar.a, 1)
  Assert.equal(foo_bar.b, b)

  await Assert.rejects(si1.post('role:populate,cmd:import'), {
    code: 'import_already_run',
  })

  var si3 = seneca_instance(
    Object.assign(opts, { strict: true, import: false }),
    null,
    false
  )
  await si3.ready()

  await Assert.rejects(si3.post('role:populate,cmd:import'), {
    code: 'import_not_active',
  })
})

test('populate-basic', async () => {
  var opts = {
    populate: true,
    folder: __dirname,
    file: 'pop0-spec.js',
  }

  var custom_plugin = function () {
    this.add('list:foo_bar', function (msg, reply) {
      this.make('foo/bar').list$(function (err, items) {
        reply({ items: items })
      })
    })
      .add('add:zed', function (msg, reply) {
        this.make('zed').data$({ id$: msg.id, q: msg.q }).save$(reply)
      })
      .add('get:zed', function (msg, reply) {
        this.make('zed').load$(msg.id, reply)
      })
  }

  var si = seneca_instance(opts, custom_plugin)
  await si.ready()

  var out = await si.post('role:mem-store,cmd:dump')
  assert_ent(out.foo.bar['4mqccf'], { a: 1, b: 100 })
  assert_ent(out[undefined].zed['z0'], { q: 1 })
})

test('populate-files', async () => {
  var opts = {
    populate: true,
    folder: __dirname,
    file: 'pop1-spec.js',
  }

  var si = seneca_instance(opts)
  var out = await si.post('role:mem-store,cmd:dump')

  assert_ent(out.foo.bar['4mqccf'], { a: 1, b: 200 })
  assert_ent(out.foo.bar['123456'], { a: 3, b: 300 })
})

test('depends', async () => {
  var opts = {
    populate: true,
    folder: __dirname,
    file: 'pop2-spec.js',
  }

  var tmp = { ents: [] }

  var si = seneca_instance(opts, function () {
    this.message('cmd:load', async function (msg) {
      var ent = await this.entity('foo/bar').load$({ a: msg.a })
      tmp.ents.push({ msg: msg, ent: ent })
      return ent
    })
  })

  await si.ready()
  var out = await si.post('role:mem-store,cmd:dump')

  Assert.deepEqual(out.foo.bar, {
    aaa: { entity$: '-/foo/bar', a: 1, y: 100 },
    bbb: { entity$: '-/foo/bar', a: 2, y: 200 },
  })

  Assert.equal(tmp.ents.length, 2)
})

test('fix', async () => {
  // The spec file sets `fix`, and pop4 has more than one dependency.
  var opts = { populate: true, folder: __dirname, file: 'pop4-spec.js' }

  var si = seneca_instance(opts)
  await si.ready()

  var out = await si.post('role:mem-store,cmd:dump')
  assert_ent(out.foo.bar['4mqccf'], { a: 1, b: 200 })
  assert_ent(out.sys.member['m0'], { p: 'p0', c: 'c0', k: 'k0' })

  await Assert.rejects(si.quiet().post('role:populate,cmd:populate'), {
    code: 'populate_already_run',
  })
})

test('populate-errors', async () => {
  async function fails(opts, code) {
    var si = seneca_instance({ folder: __dirname, ...opts }, null, false)
    await si.ready()
    await Assert.rejects(si.post('role:populate,cmd:populate'), { code })
  }

  await fails({ file: 'pop1-spec.js' }, 'populate_not_active')

  await fails(
    { strict: false, file: 'not-a-file.js' },
    'populate_specfile_not_found'
  )

  await fails(
    { strict: false, file: 'pop4-spec.js', limits: { depends: 1 } },
    'exceeds_depends_limit'
  )

  await fails({ strict: false, file: 'pop5-spec.js' }, 'exceeds_depends_depth')
})

test('import-errors', async () => {
  var opts = { strict: false, folder: __dirname + '/data', prefix: 'no-such-' }
  var si = seneca_instance(opts, null, false)
  await si.ready()

  await Assert.rejects(si.post('role:populate,cmd:import'), {
    code: 'datafile_not_found_in_folder',
  })

  // An import that fails is reported, and can be run again.
  si = seneca_instance(
    { strict: false, folder: __dirname, file: 'data0.js' },
    null,
    false
  )
  await si.ready()

  await Assert.rejects(si.post('role:populate,cmd:import'), SyntaxError)
  await Assert.rejects(si.post('role:populate,cmd:import'), SyntaxError)
})

// Seneca builds the option rules from the defaults.
test('options', () => {
  var shape = Seneca.valid(Plugin.defaults({ valid: Seneca.valid }))

  Assert.deepEqual(shape({}), {
    test: false,
    populate: false,
    import: false,
    strict: true,
    once: true,
    limits: { depends: 22, depth: 11 },
    folder: Path.dirname(require.resolve('..')),
    prefix: 'seneca-dump-',
  })

  var good = [
    { folder: 'a', file: 'b', prefix: 'c' },
    { file: undefined },
    { populate: true, import: true, strict: false, once: false },
    { limits: { depth: 5 } },
  ]
  good.forEach((opts) => Assert.ok(shape.valid({ ...opts }), show(opts)))

  Assert.equal(shape({ limits: { depth: 5 } }).limits.depends, 22)

  var bad = [
    { folder: '' },
    { folder: null },
    { folder: 1 },
    { file: '' },
    { file: null },
    { file: 1 },
    { prefix: '' },
    { prefix: null },
    { prefix: 1 },
    { populate: 'x' },
    { import: null },
    { strict: 0 },
    { once: 'x' },
    { limits: null },
    { limits: { depth: 'x' } },
    { limits: { depends: null } },
    { limits: { other: 1 } },
    { other: 1 },
  ]
  bad.forEach((opts) => Assert.ok(!shape.valid({ ...opts }), show(opts)))
})

test('doc', async () => {
  var si = Seneca().test().use('@seneca/doc').use('@seneca/entity').use(Plugin)
  await si.ready()

  Assert.deepEqual(
    si.list('role:populate').map((pat) => si.find(pat).desc),
    [Docs.cmd_export.desc, Docs.cmd_import.desc, Docs.cmd_populate.desc]
  )
})

function show(opts) {
  return JSON.stringify(opts)
}

// Checks the fields of an entity that are named in `fields`.
function assert_ent(ent, fields) {
  for (const name of Object.keys(fields)) {
    Assert.deepEqual(ent[name], fields[name], name)
  }
}

function seneca_instance(opts, custom_plugin, testmode) {
  var si = Seneca({
    strict: { result: false },
  })

  if (false === testmode) {
    si.quiet()
  } else {
    si.test()
  }

  si.use('@seneca/entity').use('seneca-member')

  if (custom_plugin) {
    si.use(custom_plugin)
  }

  si.use(Plugin, opts)

  return si
}
