const request = require('request')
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
const msg = (url, type, text, more) => {
    let sendInfo
    switch (type) {
        case 'bark':
            sendInfo = getBarkInfo({ url, text, more })
            break
        case 'feishu':
            sendInfo = getFeiShuInfo({ url, text, more })
            break
        case 'dingding':
            sendInfo = getDingDingInfo({ url, text, more })
            break
        case 'gotify':
            sendInfo = getGotifyInfo({ url, text, more })
            break
        default:
            return Promise.resolve()
    }
    return new Promise((resolve, reject) => {
        if (!sendInfo.url) { 
            resolve()
        } else {
            request({
                url: sendInfo.url,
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

module.exports = { msg }