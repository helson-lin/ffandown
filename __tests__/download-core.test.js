/* eslint-env jest */

jest.mock('../bin/utils/index', () => ({
    LOG: {
        info: jest.fn(),
        error: jest.fn(),
        warn: jest.fn(),
        verbose: jest.fn(),
    },
    HELPER: {
        ensurePath: (p) => p,
        ensureMediaDir: jest.fn(),
        getUrlFileExt: () => 'mp4',
    },
}))

jest.mock('../bin/sql/index', () => ({
    sync: jest.fn(),
}))

jest.mock('../bin/sql/downloadService', () => ({
    create: jest.fn(),
    update: jest.fn(),
    queryMissionByType: jest.fn().mockResolvedValue([]),
    queryOne: jest.fn(),
    delete: jest.fn(),
    queryByPage: jest.fn(),
}))

const fs = require('fs')
const os = require('os')
const path = require('path')
const Oimi = require('../bin/index')
const M3U8Downloader = require('../bin/core/dm')

describe('Oimi download helpers', () => {
    let oimi

    beforeEach(() => {
        oimi = new Oimi('/tmp/ffandown-media', { thread: false, maxDownloadNum: 2 })
        oimi.stopMemoryCleanup()
    })

    afterEach(() => {
        oimi.stopMemoryCleanup()
    })

    it('parses stored JSON headers and object headers', () => {
        expect(oimi.parseHeaders('[{"key":"Cookie","value":"a=1"}]')).toEqual([
            { key: 'Cookie', value: 'a=1' },
        ])
        expect(oimi.buildRequestHeaders({ Cookie: 'a=1' }, 'UA')).toEqual({
            'User-Agent': 'UA',
            Cookie: 'a=1',
        })
    })

    it('does not treat generic playlist URLs as m3u8', () => {
        expect(oimi.isM3u8Url('https://cdn.example.com/video.m3u8')).toBe(true)
        expect(oimi.isM3u8Url('https://example.com/playlist/watch?id=1')).toBe(false)
        expect(oimi.isM3u8Url('https://example.com/segments/1.ts')).toBe(false)
    })

    it('keeps download directories inside the media root', () => {
        expect(oimi.resolveSafeDir('/media/movies')).toBe('/tmp/ffandown-media/movies')
        expect(() => oimi.resolveSafeDir('../etc')).toThrow('invalid download directory')
        expect(() => oimi.resolveSafeDir('/tmp/ffandown-media/../../etc')).toThrow('invalid download directory')
    })

    it('sanitizes path separators in file names', () => {
        const { filePath } = oimi.getDownloadFilePathAndName('../etc/passwd', 'movies', 'mp4', false)
        expect(filePath).toBe('/tmp/ffandown-media/movies/passwd.mp4')
        expect(filePath.includes('..')).toBe(false)
    })
})

describe('M3U8Downloader control methods', () => {
    it('exposes stop and does not resume a stopped task', () => {
        const downloader = new M3U8Downloader({
            url: 'https://example.com/index.m3u8',
            filename: 'demo',
            outputDir: fs.mkdtempSync(path.join(os.tmpdir(), 'ffandown-m3u8-')),
        })
        expect(typeof downloader.stop).toBe('function')
        downloader.pause()
        downloader.stop()
        downloader.resume()
        expect(downloader.isStopped).toBe(true)
        expect(downloader.isPaused).toBe(true)
    })
})
