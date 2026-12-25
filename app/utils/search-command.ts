/**
 * Twitter の検索コマンドを組み立てる。入力の検証もここで行う（画面からは、この関数だけを呼ぶ）。
 * 不正な入力はエラーとして返し、コマンドは作らない（意図しない検索演算子が混ざらないようにする）。
 */

export type KeywordMode = 'phrase' | 'words'

export interface SearchInput {
  accountId?: string
  keywords?: string
  /** `phrase`: 全体を 1 つのフレーズとして検索する（既定）。`words`: 空白で区切った語を、それぞれ含む投稿を検索する */
  keywordMode?: KeywordMode
  dateFrom?: string
  dateTo?: string
  favoriteMin?: string
  favoriteMax?: string
  retweetMin?: string
  retweetMax?: string
  replyMin?: string
  replyMax?: string
}

export interface SearchResult {
  command: string
  errors: string[]
}

/** アカウント名（@ は先頭に 1 つだけ許す）。Twitter のスクリーンネームは英数字とアンダースコアで 15 文字まで */
const ACCOUNT = /^[A-Za-z0-9_]{1,15}$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
const INTEGER = /^\d+$/

// type="number" の入力は、Vue の v-model が数値（空のときは空文字）にして渡してくる
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '')

/** 空なら null。整数でなければ errors に追加して null。 */
const parseCount = (raw: unknown, label: string, errors: string[]): number | null => {
  const v = str(raw)
  if (v === '') return null
  if (!INTEGER.test(v) || !Number.isSafeInteger(Number(v))) {
    errors.push(`${label}は 0 以上の整数で入力してください`)
    return null
  }
  return Number(v)
}

/** 日付として実在するか（2025-02-30 のような値を弾く） */
const isRealDate = (v: string): boolean => {
  if (!DATE.test(v)) return false
  const d = new Date(`${v}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v
}

/** `"` は検索の構文を壊すので取り除き、空白は 1 つにまとめる。 */
const cleanKeywords = (raw: string): string => raw.replace(/["“”]/g, ' ').replace(/\s+/g, ' ').trim()

export function buildSearchCommand(input: SearchInput): SearchResult {
  const errors: string[] = []
  const parts: string[] = []

  const acc = str(input.accountId).replace(/^@/, '')
  if (acc) {
    if (ACCOUNT.test(acc)) parts.push(`from:${acc}`)
    else errors.push('アカウント ID は、英数字とアンダースコアだけで 15 文字までです（先頭の @ は付けても付けなくても構いません）')
  }

  const kw = cleanKeywords(str(input.keywords))
  if (kw) {
    if (input.keywordMode === 'words') parts.push(...kw.split(' ').map(w => `"${w}"`))
    else parts.push(`"${kw}"`)
  }

  const from = str(input.dateFrom)
  const to = str(input.dateTo)
  if (from && !isRealDate(from)) errors.push('開始日の形式が正しくありません')
  if (to && !isRealDate(to)) errors.push('終了日の形式が正しくありません')
  if (from && isRealDate(from)) parts.push(`since:${from}`)
  if (to && isRealDate(to)) parts.push(`until:${to}`)
  if (from && to && isRealDate(from) && isRealDate(to) && from > to) errors.push('開始日が終了日より後になっています')

  const ranges: Array<[string, string, string, unknown, unknown]> = [
    ['Favorites', 'faves', 'faves', input.favoriteMin, input.favoriteMax],
    ['Retweets', 'retweets', 'retweets', input.retweetMin, input.retweetMax],
    ['Replies', 'replies', 'replies', input.replyMin, input.replyMax],
  ]
  for (const [label, minKey, maxKey, minRaw, maxRaw] of ranges) {
    const min = parseCount(minRaw, `${label}（最小）`, errors)
    const max = parseCount(maxRaw, `${label}（最大）`, errors)
    if (min !== null && max !== null && min > max) errors.push(`${label}の最小が最大より大きくなっています`)
    if (min !== null) parts.push(`min_${minKey}:${min}`)
    if (max !== null) parts.push(`max_${maxKey}:${max}`)
  }

  return errors.length > 0 ? { command: '', errors } : { command: parts.join(' '), errors: [] }
}
