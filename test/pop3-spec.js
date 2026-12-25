/* Copyright (c) 2026 voxgig and other contributors, MIT License */
'use strict'

module.exports = {
  fix: 'role:member',
  calls: [
    {
      pattern: 'add:member',
      params: { id: 'm0', parent: 'p0', child: 'c0', kind: 'k0' },
      out: { p: 'p0', c: 'c0', k: 'k0' },
    },
  ],
}
