import { evaluateFormulaProgram, type FormulaVariableResolver } from './evaluator'
import { parseFormula, type FormulaProgram } from './parser'
import { tokenizeFormula } from './tokenizer'

const FORMULA_PROGRAM_CACHE = new Map<string, FormulaProgram>()

function normalizeFormula(formula: string): string {
  return formula.trim()
}

export function compileFormula(formula: string): FormulaProgram {
  const normalizedFormula = normalizeFormula(formula)

  if (normalizedFormula.length === 0) {
    throw new Error('公式不能为空。')
  }

  const cachedProgram = FORMULA_PROGRAM_CACHE.get(normalizedFormula)

  if (cachedProgram) {
    return cachedProgram
  }

  const tokens = tokenizeFormula(normalizedFormula)
  const program = parseFormula(tokens)
  FORMULA_PROGRAM_CACHE.set(normalizedFormula, program)

  return program
}

export function evaluateFormula(formula: string, resolveVariable: FormulaVariableResolver): number {
  const program = compileFormula(formula)
  return evaluateFormulaProgram(program, resolveVariable)
}

export function clearFormulaProgramCache(): void {
  FORMULA_PROGRAM_CACHE.clear()
}
