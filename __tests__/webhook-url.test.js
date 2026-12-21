/* eslint-env jest */

const { validateWebhookUrl } = require('../bin/utils/message')

describe('validateWebhookUrl', () => {
    it('accepts http and https webhook URLs', () => {
        expect(validateWebhookUrl('https://api.day.app/token')).toBe('https://api.day.app/token')
        expect(validateWebhookUrl('http://192.168.1.8:8080/message')).toBe('http://192.168.1.8:8080/message')
    })

    it('rejects non-http schemes and invalid values', () => {
        expect(validateWebhookUrl('file:///etc/passwd')).toBe('')
        expect(validateWebhookUrl('javascript:alert(1)')).toBe('')
        expect(validateWebhookUrl('not-a-url')).toBe('')
        expect(validateWebhookUrl('')).toBe('')
    })
})
