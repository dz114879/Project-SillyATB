import type { FormulaToken } from './tokenizer'

export type FormulaOperator = '+' | '-' | '*' | '/' | '^' | 'u+' | 'u-'

export interface FormulaNumberNode {
  kind: 'number'
  value: number
}

export interface FormulaVariableNode {
  kind: 'variable'
  name: string
}

export interface FormulaOperatorNode {
  kind: 'operator'
  op: FormulaOperator
}

export type FormulaRpnNode = FormulaNumberNode | FormulaVariableNode | FormulaOperatorNode

export interface FormulaProgram {
  rpn: FormulaRpnNode[]
  variables: string[]
}

interface OperatorMeta {
  precedence: number
  associativity: 'left' | 'right'
  unary: boolean
}

const OPERATOR_META: Record<FormulaOperator, OperatorMeta> = {
  '+': { precedence: 1, associativity: 'left', unary: false },
  '-': { precedence: 1, associativity: 'left', unary: false },
  '*': { precedence: 2, associativity: 'left', unary: false },
  '/': { precedence: 2, associativity: 'left', unary: false },
  '^': { precedence: 4, associativity: 'right', unary: false },
  'u+': { precedence: 3, associativity: 'right', unary: true },
  'u-': { precedence: 3, associativity: 'right', unary: true },
}

type ParseState = 'start' | 'value' | 'operator' | 'leftParen' | 'rightParen'

type OperatorStackToken = FormulaOperator | '('

function resolveOperator(token: FormulaToken, state: ParseState): FormulaOperator {
  const isUnaryContext = state === 'start' || state === 'operator' || state === 'leftParen'

  if (isUnaryContext) {
    if (token.value === '+') {
      return 'u+'
    }

    if (token.value === '-') {
      return 'u-'
    }

    throw new Error(`运算符 ${token.value} 缺少左操作数。`)
  }

  if (token.value === '+' || token.value === '-' || token.value === '*' || token.value === '/' || token.value === '^') {
    return token.value
  }

  throw new Error(`未知运算符：${token.value}`)
}

function shouldPopOperator(incoming: FormulaOperator, stackTop: FormulaOperator): boolean {
  const incomingMeta = OPERATOR_META[incoming]
  const topMeta = OPERATOR_META[stackTop]

  if (incomingMeta.associativity === 'left') {
    return incomingMeta.precedence <= topMeta.precedence
  }

  return incomingMeta.precedence < topMeta.precedence
}

export function parseFormula(tokens: FormulaToken[]): FormulaProgram {
  if (tokens.length === 0) {
    throw new Error('公式不能为空。')
  }

  const output: FormulaRpnNode[] = []
  const variables = new Set<string>()
  const operatorStack: OperatorStackToken[] = []
  let state: ParseState = 'start'

  for (const token of tokens) {
    if (token.type === 'number') {
      if (state === 'value' || state === 'rightParen') {
        throw new Error(`数字 ${token.value} 前缺少运算符。`)
      }

      const numericValue = Number(token.value)

      if (!Number.isFinite(numericValue)) {
        throw new Error(`数字无效：${token.value}`)
      }

      output.push({
        kind: 'number',
        value: numericValue,
      })
      state = 'value'
      continue
    }

    if (token.type === 'identifier') {
      if (state === 'value' || state === 'rightParen') {
        throw new Error(`变量 ${token.value} 前缺少运算符。`)
      }

      output.push({
        kind: 'variable',
        name: token.value,
      })
      variables.add(token.value)
      state = 'value'
      continue
    }

    if (token.type === 'leftParen') {
      if (state === 'value' || state === 'rightParen') {
        throw new Error('括号前缺少运算符。')
      }

      operatorStack.push('(')
      state = 'leftParen'
      continue
    }

    if (token.type === 'rightParen') {
      if (state === 'start' || state === 'operator' || state === 'leftParen') {
        throw new Error('右括号前缺少有效表达式。')
      }

      let matched = false

      while (operatorStack.length > 0) {
        const stackTop = operatorStack.pop()

        if (stackTop === '(') {
          matched = true
          break
        }

        if (stackTop) {
          output.push({
            kind: 'operator',
            op: stackTop,
          })
        }
      }

      if (!matched) {
        throw new Error('存在未匹配的右括号。')
      }

      state = 'rightParen'
      continue
    }

    if (token.type === 'operator') {
      const incomingOperator = resolveOperator(token, state)

      while (operatorStack.length > 0) {
        const stackTop = operatorStack[operatorStack.length - 1]

        if (!stackTop || stackTop === '(') {
          break
        }

        if (!shouldPopOperator(incomingOperator, stackTop)) {
          break
        }

        operatorStack.pop()
        output.push({
          kind: 'operator',
          op: stackTop,
        })
      }

      operatorStack.push(incomingOperator)
      state = 'operator'
      continue
    }
  }

  if (state === 'start' || state === 'operator' || state === 'leftParen') {
    throw new Error('公式以不完整表达式结束。')
  }

  while (operatorStack.length > 0) {
    const stackTop = operatorStack.pop()

    if (!stackTop) {
      continue
    }

    if (stackTop === '(') {
      throw new Error('存在未匹配的左括号。')
    }

    output.push({
      kind: 'operator',
      op: stackTop,
    })
  }

  return {
    rpn: output,
    variables: [...variables],
  }
}
