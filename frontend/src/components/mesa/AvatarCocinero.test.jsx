import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import AvatarCocinero from './AvatarCocinero.jsx'

test('pinta las tres poses y solo la activa queda visible', () => {
  const { container, rerender } = render(<AvatarCocinero estado="pensando" />)
  const avatar = container.querySelector('.avatar-cocinero')
  expect(avatar).toHaveAttribute('aria-hidden', 'true')
  expect(avatar).toHaveAttribute('data-estado', 'pensando')
  expect(container.querySelectorAll('svg')).toHaveLength(3)
  expect(container.querySelector('[data-pose="pensando"]')).toHaveClass('opacity-100')
  expect(container.querySelector('[data-pose="reposo"]')).toHaveClass('opacity-0')
  expect(container.querySelector('[data-pose="responde"]')).toHaveClass('opacity-0')

  rerender(<AvatarCocinero estado="responde" />)
  expect(avatar).toHaveAttribute('data-estado', 'responde')
  expect(container.querySelector('[data-pose="responde"]')).toHaveClass('opacity-100')
  expect(container.querySelector('[data-pose="pensando"]')).toHaveClass('opacity-0')
})
