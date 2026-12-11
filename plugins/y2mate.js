const { y2mate, bot, yts, song, video, addAudioMetaData, generateList, lang } = require('../lib/')
const ytIdRegex =
  /(?:http(?:s|):\/\/|)(?:(?:www\.|)youtube(?:\-nocookie|)\.com\/(?:watch\?.*(?:|\&)v=|embed|shorts\/|v\/)|youtu\.be\/)([-_0-9A-Za-z]{11})/

bot(
  {
    pattern: 'ytv ?(.*)',
    desc: lang.plugins.y2mate.ytv_desc,
    type: 'download',
  },
  async (message, match) => {
    match = match || message.reply_message.text
    if (!match) return await message.send(lang.plugins.y2mate.ytv_usage)

    if (match.startsWith('y2mate;')) {
      const [_, q, id] = match.split(';')
      let url
      try {
        url = await y2mate.dl(id, 'video', q)
      } catch {}
      if (url) return await message.sendFromUrl(url, { quoted: message.data })

      const quality = (q || '').match(/(1080p|720p|480p|360p|240p|144p)/i)?.[1]
      const buffer = await video(id, message.id, quality ? { videoQuality: quality } : {})
      if (!buffer) return await message.send(lang.plugins.y2mate.no_video, { quoted: message.data })
      return await message.send(buffer, { quoted: message.data, fileName: `${id}.mp4` }, 'video')
    }

    if (!ytIdRegex.test(match)) {
      return await message.send(lang.plugins.y2mate.invalid_link, { quoted: message.data })
    }

    const vid = ytIdRegex.exec(match)
    let info
    try {
      info = await y2mate.get(vid[1])
    } catch {}
    const buttons = []

    if (info?.video) {
      for (const q in info.video) {
        buttons.push({
          text: `${q}`,
          id: `ytv y2mate;${q};${vid[1]}`,
        })
      }
    }

    if (!buttons.length) {
      const buffer = await video(vid[1], message.id, {})
      if (!buffer) return await message.send(lang.plugins.y2mate.no_video, { quoted: message.data })
      return await message.send(buffer, { quoted: message.data, fileName: `${vid[1]}.mp4` }, 'video')
    }

    const list = generateList(
      buttons,
      `${info.title} (${info.time})\n`,
      message.jid,
      message.participant,
      message.id
    )

    if (list.type === 'text') {
      if (info.thumbnail) {
        return await message.sendFromUrl(info.thumbnail, {
          caption: '```' + list.message + '```',
          buffer: false,
        })
      }
      return await message.send('```' + list.message + '```', { quoted: message.data })
    }

    return await message.send(list.message, {}, list.type)
  }
)

bot(
  {
    pattern: 'yta ?(.*)',
    desc: lang.plugins.y2mate.yta_desc,
    type: 'download',
  },
  async (message, match) => {
    match = match || message.reply_message.text
    if (!match) return await message.send(lang.plugins.y2mate.yta_usage)

    const vid = ytIdRegex.exec(match)
    let id, title, thumbUrl

    if (vid) {
      id = vid[1]
    } else {
      const [res] = await yts(match, false, null, message.id)
      if (!res) return await message.send(lang.plugins.y2mate.no_audio, { quoted: message.data })
      id = res.id
      title = res.title
      thumbUrl = res.thumbnail?.url || res.thumbnail
    }

    const ytUrl = id.startsWith('http') ? id : `https://www.youtube.com/watch?v=${id}`
    try {
      const { buffer, title: ytTitle, author, thumbnail } = await song(ytUrl, message.id)
      if (buffer) {
        const finalTitle = ytTitle || title || id
        const meta = await addAudioMetaData(
          buffer,
          finalTitle,
          author || '',
          '',
          thumbnail?.url || thumbnail || thumbUrl
        )
        return await message.send(
          meta,
          { quoted: message.data, mimetype: 'audio/mpeg', fileName: `${finalTitle}.mp3` },
          'audio'
        )
      }
    } catch {}

    const url = await y2mate.dl(id, 'audio')
    if (!url) return await message.send(lang.plugins.y2mate.no_audio, { quoted: message.data })

    return await message.sendFromUrl(url, { quoted: message.data, mimetype: 'audio/mpeg' })
  }
)
