import type {
  FormulaOperator,
  FormulaProgram,
  FormulaRpnNode,
} from './parser'

export type FormulaVariableResolver = (name: string) => number | undefined

function readUnaryOperand(stack: number[], operator: FormulaOperator): number {
  const operand = stack.pop()

  if (typeof operand !== 'number') {
    throw new Error(`运算符 ${operator} 缺少操作数。`)
  }

  return operand
}

function readBinaryOperands(stack: number[], operator: FormulaOperator): { left: number; right: number } {
  const right = stack.pop()
  const left = stack.pop()

  if (typeof left !== 'number' || typeof right !== 'number') {
    throw new Error(`运算符 ${operator} 缺少操作数。`)
  }

  return { left, right }
}

function applyOperator(stack: number[], operator: FormulaOperator): void {
  if (operator === 'u+' || operator === 'u-') {
    const operand = readUnaryOperand(stack, operator)
    const result = operator === 'u-' ? -operand : operand

    if (!Number.isFinite(result)) {
      throw new Error(`运算符 ${operator} 产生无效数值。`)
    }

    stack.push(result)
    return
  }

  const { left, right } = readBinaryOperands(stack, operator)
  let result = 0

  if (operator === '+') {
    result = left + right
  } else if (operator === '-') {
    result = left - right
  } else if (operator === '*') {
    result = left * right
  } else if (operator === '/') {
    result = left / right
  } else if (operator === '^') {
    result = Math.pow(left, right)
  }

  if (!Number.isFinite(result)) {
    throw new Error(`运算符 ${operator} 产生无效数值。`)
  }

  stack.push(result)
}

function evaluateNode(
  node: FormulaRpnNode,
  stack: number[],
  resolveVariable: FormulaVariableResolver,
): void {
  if (node.kind === 'number') {
    stack.push(node.value)
    return
  }

  if (node.kind === 'variable') {
    const value = resolveVariable(node.name)

    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error(`变量 ${node.name} 不存在或不是有限数值。`)
    }

    stack.push(value)
    return
  }

  applyOperator(stack, node.op)
}

export function evaluateFormulaProgram(
  program: FormulaProgram,
  resolveVariable: FormulaVariableResolver,
): number {
  const stack: number[] = []

  for (const node of program.rpn) {
    evaluateNode(node, stack, resolveVariable)
  }

  if (stack.length !== 1) {
    throw new Error('公式执行失败：表达式未收敛到单一结果。')
  }

  const result = stack[0]

  if (!Number.isFinite(result)) {
    throw new Error('公式执行失败：结果不是有限数值。')
  }

  return result
}
