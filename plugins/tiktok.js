const { tiktok, bot, generateList, isUrl, lang } = require('../lib/index')

async function tiktokFallback(url) {
  try {
    const res = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}&hd=1`)
    if (!res.ok) return []
    const json = await res.json()
    const data = json?.data
    if (json?.code !== 0 || !data) return []

    if (Array.isArray(data.images) && data.images.length) {
      return data.images.map((img, i) => ({ url: img, quality: `Image ${i + 1}` }))
    }

    const items = []
    if (data.hdplay) items.push({ url: data.hdplay, quality: 'HD (No Watermark)' })
    if (data.play) items.push({ url: data.play, quality: 'No Watermark' })
    if (data.wmplay) items.push({ url: data.wmplay, quality: 'Watermark' })
    if (data.music) items.push({ url: data.music, quality: 'Audio' })
    return items
  } catch {
    return []
  }
}

bot(
  {
    pattern: 'tiktok ?(.*)',
    desc: lang.plugins.tiktok.desc,
    type: 'download',
  },
  async (message, match) => {
    match = isUrl(match || message.reply_message?.text)
    if (!match) return await message.send(lang.plugins.tiktok.usage)

    let result
    try {
      result = await tiktok(match)
    } catch {}

    if (!result || !result.length) {
      result = await tiktokFallback(match)
    }

    if (!result || !result.length) {
      return await message.send(lang.plugins.tiktok.not_found, {
        quoted: message.quoted,
      })
    }

    if (result.length === 1) {
      return await message.sendFromUrl(result[0].url, { quoted: message.data })
    }

    const list = generateList(
      result.map((e) => ({
        id: `upload ${e.url}`,
        text: e.quality,
      })),
      lang.plugins.fb.quality,
      message.jid,
      message.participant,
      message.id
    )

    return message.send(list.message, {}, list.type)
  }
)
