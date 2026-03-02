import { computed, type Ref } from 'vue'

interface ResultWithSuccess {
  success: boolean
}

interface UseDebugResultFeedbackOptions<TResult extends ResultWithSuccess | null> {
  result: Ref<TResult>
  resultClassBaseName: string
}

export function useDebugResultFeedback<TResult extends ResultWithSuccess | null>(
  options: UseDebugResultFeedbackOptions<TResult>,
) {
  const resultClassName = computed(() => {
    if (!options.result.value) {
      return ''
    }

    return options.result.value.success
      ? `${options.resultClassBaseName}--success`
      : `${options.resultClassBaseName}--error`
  })

  return {
    resultClassName,
  }
}
