import { describe, it, expect } from 'vitest'
import {
  LANGUAGES,
  DEFAULT_CODE,
  VERDICT_STYLES,
  getLanguageById,
  getLanguageLabel,
  getMonacoLang,
  formatMetric,
  isInfrastructureVerdict,
} from './languages'

describe('frontend centralized language & verdict registry', () => {
  it('defines c, javascript, python, cpp, and java consistently', () => {
    expect(LANGUAGES.map((l) => l.id).sort()).toEqual(['c', 'cpp', 'java', 'javascript', 'python'])
    expect(getLanguageById('c').judge0Id).toBe(50)
    expect(getLanguageById('java').fileName).toBe('Main.java')
    expect(getLanguageById('cpp').judge0Id).toBe(54)
    expect(getLanguageLabel('python')).toBe('Python')
    expect(getMonacoLang('cpp')).toBe('cpp')
    expect(getMonacoLang('unknown')).toBe('plaintext')
  })

  it('provides stdin/stdout starter templates with public class Main for Java', () => {
    for (const lang of LANGUAGES) {
      expect(typeof DEFAULT_CODE[lang.id]).toBe('string')
      expect(DEFAULT_CODE[lang.id].length).toBeGreaterThan(20)
    }
    expect(DEFAULT_CODE.java).toContain('public class Main')
  })

  it('maps all canonical verdicts and distinguishes infrastructure verdicts', () => {
    const requiredVerdicts = [
      'Pending',
      'Running',
      'Accepted',
      'Wrong Answer',
      'Compilation Error',
      'Runtime Error',
      'Time Limit Exceeded',
      'Memory Limit Exceeded',
      'Internal Judge Error',
      'Judging Unavailable',
    ]
    for (const v of requiredVerdicts) {
      expect(VERDICT_STYLES[v]).toBeTruthy()
    }
    expect(isInfrastructureVerdict('Internal Judge Error')).toBe(true)
    expect(isInfrastructureVerdict('Judging Unavailable')).toBe(true)
    expect(isInfrastructureVerdict('Wrong Answer')).toBe(false)
    expect(isInfrastructureVerdict('Accepted')).toBe(false)
  })

  it('formats unavailable metrics honestly without fabricating numbers', () => {
    expect(formatMetric(null)).toBe('Unavailable')
    expect(formatMetric(undefined)).toBe('Unavailable')
    expect(formatMetric('')).toBe('Unavailable')
    expect(formatMetric('15ms')).toBe('15ms')
  })
})
