/* Copyright (c) 2018-2026 voxgig and other contributors, MIT License */
'use strict'

const Seneca = require('seneca')
const Plugin = require('..')

Seneca()
  .test('print')
  .use('@seneca/repl')
  .use('@seneca/entity')
  .use('seneca-member')
  .use(Plugin, { populate: true, folder: __dirname, file: 'pop1-spec.js' })
