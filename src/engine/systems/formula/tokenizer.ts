export type FormulaTokenType = 'number' | 'identifier' | 'operator' | 'leftParen' | 'rightParen'

export interface FormulaToken {
  type: FormulaTokenType
  value: string
}

function isWhitespace(char: string): boolean {
  return /\s/.test(char)
}

function isDigit(char: string): boolean {
  return /[0-9]/.test(char)
}

function isIdentifierStart(char: string): boolean {
  return /[A-Za-z_]/.test(char)
}

function isIdentifierPart(char: string): boolean {
  return /[A-Za-z0-9_.]/.test(char)
}

export function tokenizeFormula(input: string): FormulaToken[] {
  const tokens: FormulaToken[] = []
  let index = 0

  while (index < input.length) {
    const current = input[index]

    if (!current) {
      break
    }

    if (isWhitespace(current)) {
      index += 1
      continue
    }

    if (current === '(') {
      tokens.push({ type: 'leftParen', value: current })
      index += 1
      continue
    }

    if (current === ')') {
      tokens.push({ type: 'rightParen', value: current })
      index += 1
      continue
    }

    if ('+-*/^'.includes(current)) {
      tokens.push({ type: 'operator', value: current })
      index += 1
      continue
    }

    if (isDigit(current) || current === '.') {
      let cursor = index
      let dotCount = 0

      while (cursor < input.length) {
        const char = input[cursor]

        if (!char) {
          break
        }

        if (char === '.') {
          dotCount += 1

          if (dotCount > 1) {
            throw new Error(`数字格式无效：在位置 ${cursor + 1} 出现多个小数点。`)
          }

          cursor += 1
          continue
        }

        if (!isDigit(char)) {
          break
        }

        cursor += 1
      }

      const rawNumber = input.slice(index, cursor)

      if (rawNumber === '.' || rawNumber.length === 0) {
        throw new Error(`数字格式无效：位置 ${index + 1}。`)
      }

      tokens.push({ type: 'number', value: rawNumber })
      index = cursor
      continue
    }

    if (isIdentifierStart(current)) {
      let cursor = index + 1

      while (cursor < input.length) {
        const char = input[cursor]

        if (!char || !isIdentifierPart(char)) {
          break
        }

        cursor += 1
      }

      tokens.push({
        type: 'identifier',
        value: input.slice(index, cursor),
      })
      index = cursor
      continue
    }

    throw new Error(`公式包含非法字符："${current}"（位置 ${index + 1}）。`)
  }

  return tokens
}
