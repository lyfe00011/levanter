const { bot, setVar, getVars, delVar, sortObject, lang } = require('../lib')

const hiddenVars = ['HEROKU_API_KEY']

bot(
  {
    pattern: 'getvar ?(.*)',
    desc: lang.plugins.getvar.desc,
    type: 'vars',
  },
  async (message, match) => {
    if (!match) return await message.send(lang.plugins.getvar.usage)

    match = match.toUpperCase()

    if (hiddenVars.includes(match)) {
      return await message.send('This variable is hidden for security reasons.')
    }

    const vars = await getVars(message.id)

    if (vars[match]) return await message.send(`${match} = ${vars[match]}`)
    return await message.send(lang.plugins.getvar.not_found.format(match))
  }
)

bot(
  {
    pattern: 'delvar ?(.*)',
    desc: lang.plugins.delvar.desc,
    type: 'vars',
  },
  async (message, match) => {
    if (!match) return await message.send(lang.plugins.delvar.usage)

    const vars = await getVars(message.id)
    match = match.toUpperCase()

    if (hiddenVars.includes(match)) {
      return await message.send('This variable cannot be deleted.')
    }

    if (!vars[match]) return await message.send(lang.plugins.delvar.not_found.format(match))

    await delVar(match, message.id)
    await message.send(lang.plugins.delvar.deleted.format(match))
  }
)

bot(
  {
    pattern: 'setvar ?(.*)',
    desc: lang.plugins.setvar.desc,
    type: 'vars',
  },
  async (message, match) => {
    const [key, ...values] = match.split('=')

    if (!match || values.length === 0) return await message.send(lang.plugins.setvar.usage)

    const keyValue = key.trim().toUpperCase()

    if (hiddenVars.includes(keyValue)) {
      return await message.send('This variable cannot be modified.')
    }

    const value = values.join('=').trim()

    await setVar({ [keyValue]: value }, message.id)
    await message.send(lang.plugins.setvar.success.format(keyValue, value))
  }
)

bot(
  {
    pattern: 'allvar ?(.*)',
    desc: lang.plugins.allvar.desc,
    type: 'vars',
  },
  async (message, match) => {
    const vars = await getVars(message.id)

    const safeVars = Object.fromEntries(
      Object.entries(vars).filter(
        ([key]) => !hiddenVars.includes(key.toUpperCase())
      )
    )

    const sortedVars = sortObject(safeVars)

    const allVars = Object.entries(sortedVars)
      .map(([key, value]) => `${key} = ${value}`)
      .join('\n\n')

    await message.send(allVars)
  }
)
