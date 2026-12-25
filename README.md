# seneca-populate
[Seneca](https://senecajs.org) plugin for data population.

[![Npm][BadgeNpm]][Npm]
[![Build][BadgeBuild]][Build]
[![Gitter][gitter-badge]][gitter-url]


## Install

```sh
npm install seneca@^4 @seneca/entity seneca-populate
```

Version 3 needs Seneca 4 and Node.js 24 or later. It loads the data into
the in-memory store of the
[@seneca/entity](https://www.npmjs.com/package/@seneca/entity) plugin
(version 29 or later). With Seneca 3, use `seneca-populate@2`.


## Quick Example

Describe the data in a file, `shop-spec.js`. The `calls` are optional: they
are messages to send once the data is loaded, in the format of
[seneca-msg-test](https://www.npmjs.com/package/seneca-msg-test).

```js
module.exports = {
  data: {
    shop: {
      item: {
        i0: { entity$: '-/shop/item', id: 'i0', name: 'Apple', price: 3 }
      }
    }
  },
  calls: [
    {
      pattern: 'shop:item,add:item',
      params: { name: 'Pear', price: 2 },
      out: { name: 'Pear' }
    }
  ]
}
```

Name the file in the plugin options:

```js
const Seneca = require('seneca')

async function run() {
  const seneca = Seneca()
    .use('@seneca/entity')
    .message('shop:item,add:item', async function (msg) {
      const { name, price } = msg
      return this.entity('shop/item').data$({ name, price }).save$()
    })
    .use('seneca-populate', {
      populate: true,
      folder: __dirname,
      file: 'shop-spec.js'
    })

  await seneca.ready()

  const items = await seneca.entity('shop/item').list$()
  console.log(items.map((item) => item.name)) // [ 'Apple', 'Pear' ]
}

run()
```


<!--START:action-list-->


## Action Patterns

* [role:populate,cmd:export](#-rolepopulatecmdexport-)
* [role:populate,cmd:import](#-rolepopulatecmdimport-)
* [role:populate,cmd:populate](#-rolepopulatecmdpopulate-)


<!--END:action-list-->

<!--START:action-desc-->


## Action Descriptions

### &laquo; `role:populate,cmd:export` &raquo;

Export a JSON data file (using @seneca/mem-store dump format).



----------
### &laquo; `role:populate,cmd:import` &raquo;

Import a JSON data file (using @seneca/mem-store dump format).



----------
### &laquo; `role:populate,cmd:populate` &raquo;

Import JSON data (using @seneca/mem-store) and run data construction messages (using seneca-msg-test).



----------


<!--END:action-desc-->





[BadgeNpm]: https://badge.fury.io/js/seneca-populate.svg
[BadgeBuild]: https://github.com/senecajs/seneca-populate/actions/workflows/build.yml/badge.svg
[Npm]: https://www.npmjs.com/package/seneca-populate
[Build]: https://github.com/senecajs/seneca-populate/actions/workflows/build.yml
[gitter-badge]: https://badges.gitter.im/Join%20Chat.svg
[gitter-url]: https://gitter.im/senecajs/seneca
