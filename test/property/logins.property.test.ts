import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'

import {
  addStep,
  addWay,
  canAddStep,
  canAddWay,
  describeLogin,
  loginsProblem,
  METHODS,
  moveStepUp,
  removeStep,
  removeWay,
  type Steps,
  type WayDraft
} from '@/ssh/logins'

const method = fc.constantFrom(...METHODS)

/** Steps a person can build with the buttons: only those `canAddStep` allows are added. */
const built = fc
  .array(method, { maxLength: 10 })
  .map((asked) => asked.reduce<Steps>((steps, next) => (canAddStep(steps, next) ? addStep(steps, next) : steps), []))

const action = fc.oneof(fc.constant(null), fc.nat(10))

describe('the ways to log in, as the buttons make them', () => {
  it('are never refused for a step too many or a method asked twice', async () => {
    await fc.assert(
      fc.property(built, (steps) => {
        const problem = loginsProblem([steps])

        expect(problem).toBe(steps.length === 0 ? 'Every way to log in needs at least one step.' : null)
      })
    )
  })

  it('keep a key of their own whatever is added and removed, and never pass the limit', async () => {
    await fc.assert(
      fc.property(fc.array(action, { maxLength: 30 }), (actions) => {
        const ways = actions.reduce<readonly WayDraft[]>((now, key) => {
          if (key !== null) return removeWay(now, key)

          return canAddWay(now) ? addWay(now) : now
        }, [])

        expect(new Set(ways.map((way) => way.key)).size).toBe(ways.length)
        expect(ways.length).toBeLessThanOrEqual(8)
      })
    )
  })

  it('move a step up by swapping two, which a second move undoes', async () => {
    await fc.assert(
      fc.property(fc.array(method, { minLength: 2, maxLength: 4 }), fc.nat(), (steps, position) => {
        const at = 1 + (position % (steps.length - 1))
        const moved = moveStepUp(steps, at)

        expect([...moved].sort()).toEqual([...steps].sort())
        expect(moved[at - 1]).toBe(steps[at])
        expect(moveStepUp(moved, at)).toEqual(steps)
        expect(removeStep(moved, at - 1)).toEqual(removeStep(steps, at))
      })
    )
  })

  it('are said as one sentence with one step after another', async () => {
    await fc.assert(
      fc.property(fc.array(method, { minLength: 1, maxLength: 4 }), (steps) => {
        const sentence = describeLogin(steps)

        expect(sentence.split(', then ')).toHaveLength(steps.length)
        expect(sentence.slice(1)).not.toContain('Password')
        expect(sentence[0]).toBe(sentence[0]!.toUpperCase())
      })
    )
  })
})
