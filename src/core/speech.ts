export type SpeechUpdate = {
  results: SpeechRecognitionResultList
  timeStamp?: number
}

// Browser results are a cumulative list for one start(), not a stream
// of words to append. Final slots are immutable. Interim slots can change.
export class SpeechSegment {
  private confirmed: string[] = []
  private newest = 0
  private last: string
  constructor(private readonly prefix: string) {
    this.last = prefix
  }

  accept({ results, timeStamp = 0 }: SpeechUpdate) {
    if (timeStamp && timeStamp < this.newest) return
    this.newest = Math.max(this.newest, timeStamp)
    const interim: string[] = []
    const first = this.confirmed.length
    for (let i = first; i < results.length; i++) {
      const result = results[i]
      const words = result?.[0]?.transcript?.trim()
      if (!words) break
      if (result.isFinal && !interim.length) this.confirmed.push(words)
      else interim.push(words)
    }
    // Empty/withdrawn interim results at shutdown must not clear the draft.
    if (!interim.length && this.confirmed.length === first) return
    const separator = this.prefix && !/\s$/.test(this.prefix) ? ' ' : ''
    const next = (this.prefix + separator + [...this.confirmed, ...interim].join(' ')).slice(
      0,
      20000,
    )
    if (next === this.last) return
    this.last = next
    return next
  }
}
