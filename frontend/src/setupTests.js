import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.useRealTimers()
  vi.resetAllMocks()
})

// jsdom no trae scrollTo ni <dialog> modal: lo mínimo para que Hoja.jsx se abra y se cierre.
window.scrollTo = () => {}
HTMLDialogElement.prototype.showModal = function () {
  this.open = true
}
window.addEventListener('submit', (e) => {
  if (e.target.getAttribute('method') !== 'dialog') return
  e.preventDefault()
  const dialogo = e.target.closest('dialog')
  dialogo.open = false
  dialogo.dispatchEvent(new Event('close'))
})
