import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Tokens propios de Kipu para que las clases del llamador ganen sobre las base.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ['field', 'card'],
      shadow: ['card', 'sheet', 'bar'],
    },
  },
})

export function cn(...values: ClassValue[]) {
  return twMerge(clsx(values))
}
