const request = require('request')
const { readConfig } = require('./config')
/**
 * @description handler url  contains unescaped characters
 * @date 3/16/2023 - 11:46:23 AM
 * @param {string} url
 * @returns {*}
 */
const handlerURL = (url) => {
    const cnList = Array.from(url.matchAll(/[\u4e00-\u9fa5]+/g))
    for (let match of cnList) {
        url = url.replace(match[0], encodeURIComponent(match[0]))
    }
    return url
}

const validateWebhookUrl = (rawUrl) => {
    if (typeof rawUrl !== 'string' || !rawUrl.trim()) return ''
    try {
        const parsed = new URL(rawUrl.trim())
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return ''
        if (!parsed.hostname) return ''
        return parsed.href
    } catch {
        return ''
    }
}

const getBarkInfo = ({
    url,
    more,
    text,
}) => {
    return {
        url: handlerURL(String(url).replace(/\$TEXT/g, 
            encodeURIComponent(text) + '/' + encodeURIComponent(more || ''),
        )),
        method: 'GET',
        data: {},
    }
}

const getFeiShuInfo = ({
    url,
    more,
}) => {
    const content = []
    if (more) {
        content.push([{
            tag: 'text',
            text: more,
        }])
    }
    return {
        url,
        method: 'POST',
        data: {
            msg_type: 'post',
            content: {
                post: {
                    zh_cn: {
                        title: 'ffandown',
                        content,
                    },
                },
            },
        },
    }
}


const getDingDingInfo = ({
    url,
    more,
}) => {
    return {
        url,
        method: 'POST',
        data: {
            msgtype: 'text',
            text: {
                content: more || '',
            },
            at: {
                isAtAll: true,
            },
        },
    }
}

const getGotifyInfo = ({
    url,
    text,
    more,
}) => {
    return {
        url,
        method: 'POST',
        data: {
            'message': more || '',
            'title': text || '',
            'priority': 2,
            'extras': {
                'client::display': {
                    'contentType': 'text/markdown',
                },
            },
        },
    }
}
/**
 * @description: send message notice to user
 * @param {string} url hooks url
 * @param {string} type hooks type
 * @param {string} Text title text
 * @param {string} More body text
 * @return {void}
 */
const msg = (_url, type, text, more) => {
    // 请求地址只取已保存配置，避免 HTTP 参数流入 outbound request
    const saved = readConfig()
    const safeUrl = validateWebhookUrl(saved.webhooks)
    const webhookType = saved.webhookType || type
    if (!safeUrl) return Promise.resolve()
    let sendInfo
    switch (webhookType) {
        case 'bark':
            sendInfo = getBarkInfo({ url: safeUrl, text, more })
            break
        case 'feishu':
            sendInfo = getFeiShuInfo({ url: safeUrl, text, more })
            break
        case 'dingding':
            sendInfo = getDingDingInfo({ url: safeUrl, text, more })
            break
        case 'gotify':
            sendInfo = getGotifyInfo({ url: safeUrl, text, more })
            break
        default:
            return Promise.resolve()
    }
    return new Promise((resolve, reject) => {
        const requestUrl = validateWebhookUrl(sendInfo.url)
        if (!requestUrl) { 
            resolve()
        } else {
            request({
                url: requestUrl,
                method: sendInfo.method,
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(sendInfo.data),
            }, (error, _, body) => {
                if (error) {
                    reject(error)
                    return
                }
                resolve(body || 'notification success !')
            }) 
        }
    })
}

module.exports = { msg, validateWebhookUrl }