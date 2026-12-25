import { describe, expect, it } from 'vitest'
import { buildSearchCommand } from '../app/utils/search-command'

const ok = (input: Parameters<typeof buildSearchCommand>[0]) => {
  const r = buildSearchCommand(input)
  expect(r.errors).toEqual([])
  return r.command
}
const errs = (input: Parameters<typeof buildSearchCommand>[0]) => {
  const r = buildSearchCommand(input)
  expect(r.command).toBe('')
  return r.errors
}

describe('アカウント', () => {
  it('先頭の @ は取り除く', () => {
    expect(ok({ accountId: '@example_user' })).toBe('from:example_user')
    expect(ok({ accountId: ' example_user ' })).toBe('from:example_user')
  })
  it('数字だけのものも通す', () => {
    expect(ok({ accountId: '44196397' })).toBe('from:44196397')
  })
  it.each(['a b', 'a:b', 'from:x', 'a-b', 'a@b', '@@a', 'abcdefghijklmnop', 'あいう', 'a OR b', '(a)'])('不正な値（%s）はエラー', (v) => {
    expect(errs({ accountId: v })).toHaveLength(1)
  })
})

describe('キーワード', () => {
  it('既定は、全体を 1 つのフレーズにする', () => {
    expect(ok({ keywords: 'AI technology' })).toBe('"AI technology"')
  })
  it('二重引用符は取り除き、構文を壊さない', () => {
    expect(ok({ keywords: 'say "hello" world' })).toBe('"say hello world"')
    expect(ok({ keywords: '“全角”' })).toBe('"全角"')
    expect(ok({ keywords: '"' })).toBe('')
  })
  it('空白は 1 つにまとめる', () => {
    expect(ok({ keywords: '  a   b  ' })).toBe('"a b"')
  })
  it('語ごとのモードでは、語ごとに引用符で囲む', () => {
    expect(ok({ keywords: 'AI  tech "x"', keywordMode: 'words' })).toBe('"AI" "tech" "x"')
  })
  it('空なら何も足さない', () => {
    expect(ok({ keywords: '   ' })).toBe('')
  })
})

describe('日付', () => {
  it('開始と終了を since と until にする', () => {
    expect(ok({ dateFrom: '2025-01-01', dateTo: '2025-12-31' })).toBe('since:2025-01-01 until:2025-12-31')
    expect(ok({ dateFrom: '2025-01-01' })).toBe('since:2025-01-01')
  })
  it('同じ日は通す', () => {
    expect(ok({ dateFrom: '2025-05-05', dateTo: '2025-05-05' })).toBe('since:2025-05-05 until:2025-05-05')
  })
  it('開始が終了より後ならエラー', () => {
    expect(errs({ dateFrom: '2025-12-31', dateTo: '2025-01-01' })).toHaveLength(1)
  })
  it.each(['2025-02-30', '2025-13-01', '20250101', 'abc', '2025-1-1'])('実在しない・形式違い（%s）はエラー', (v) => {
    expect(errs({ dateFrom: v })).toHaveLength(1)
  })
})

describe('数値', () => {
  it('最小と最大を、それぞれの演算子にする', () => {
    expect(ok({ favoriteMin: '10', favoriteMax: '100', retweetMin: '1', replyMax: '5' }))
      .toBe('min_faves:10 max_faves:100 min_retweets:1 max_replies:5')
  })
  it('0 は有効な値', () => {
    expect(ok({ favoriteMin: '0' })).toBe('min_faves:0')
  })
  it('最小と最大が同じ値なら通す', () => {
    expect(ok({ replyMin: '3', replyMax: '3' })).toBe('min_replies:3 max_replies:3')
  })
  it.each(['12abc', '-1', '1.5', '1e3', ' ', 'abc', '99999999999999999999'])('整数でない値（%s）はエラー', (v) => {
    if (v.trim() === '') return expect(ok({ favoriteMin: v })).toBe('')
    expect(errs({ favoriteMin: v })).toHaveLength(1)
  })
  it('最小が最大より大きければエラー（種類ごと）', () => {
    expect(errs({ favoriteMin: '10', favoriteMax: '5' })).toHaveLength(1)
    expect(errs({ retweetMin: '10', retweetMax: '5', replyMin: '2', replyMax: '1' })).toHaveLength(2)
  })
})

describe('数値（画面の number 入力は数値で渡ってくる）', () => {
  it('数値型でも扱える', () => {
    expect(ok({ favoriteMin: 5 as unknown as string, retweetMax: 0 as unknown as string })).toBe('min_faves:5 max_retweets:0')
  })
  it('数値型でも、最小が最大より大きければエラー', () => {
    expect(errs({ replyMin: 5 as unknown as string, replyMax: 1 as unknown as string })).toHaveLength(1)
  })
  it('小数や非有限の数値はエラーまたは無視する', () => {
    expect(errs({ favoriteMin: 1.5 as unknown as string })).toHaveLength(1)
    expect(ok({ favoriteMin: Number.NaN as unknown as string })).toBe('')
  })
})

describe('まとめ', () => {
  it('すべて入力した場合の並び順', () => {
    expect(ok({ accountId: '@user_1', keywords: 'AI', dateFrom: '2025-01-01', dateTo: '2025-02-01', favoriteMin: '1' }))
      .toBe('from:user_1 "AI" since:2025-01-01 until:2025-02-01 min_faves:1')
  })
  it('何も入力しなければ空', () => {
    expect(ok({})).toBe('')
  })
  it('エラーが 1 つでもあれば、コマンドは作らず、全てのエラーを返す', () => {
    const r = buildSearchCommand({ accountId: 'a b', favoriteMin: 'x', keywords: 'ok' })
    expect(r.command).toBe('')
    expect(r.errors).toHaveLength(2)
  })
})
