// F23: el dueño pide un borrador, lo edita y lo abre en su propio correo con un enlace mailto.
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { redactarCorreo } from '../../api.js'
import Correos from './Correos.jsx'

vi.mock('../../api.js')

const BORRADOR = { destinatario: 'verduras@proveedor.test', asunto: 'Pedido de tomates', cuerpo: 'Hola:\n\n10 kilos, por favor.', modo: 'ia' }

test('redacta con lo que escribe el dueño y el enlace lleva el borrador editado', async () => {
  redactarCorreo.mockResolvedValue(BORRADOR)
  render(<Correos />)
  await userEvent.type(screen.getByLabelText('Qué quieres decir'), 'Pedir 10 kilos de tomates')
  await userEvent.type(screen.getByLabelText('Para (opcional)'), 'verduras@proveedor.test')
  await userEvent.click(screen.getByRole('button', { name: 'Redactar' }))
  expect(redactarCorreo).toHaveBeenCalledExactlyOnceWith({ objetivo: 'Pedir 10 kilos de tomates', destinatario: 'verduras@proveedor.test' })

  const asunto = await screen.findByLabelText('Asunto')
  expect(screen.getByLabelText('Mensaje')).toHaveValue(BORRADOR.cuerpo)
  await userEvent.clear(asunto)
  await userEvent.type(asunto, 'Pedido urgente')
  const enlace = screen.getByRole('link', { name: 'Abrir en mi correo' })
  expect(enlace).toHaveAttribute('href', `mailto:verduras%40proveedor.test?subject=Pedido%20urgente&body=${encodeURIComponent(BORRADOR.cuerpo)}`)
  const gmail = screen.getByRole('link', { name: 'Abrir en Gmail' })
  expect(gmail).toHaveAttribute('href', `https://mail.google.com/mail/?view=cm&fs=1&to=verduras%40proveedor.test&su=Pedido%20urgente&body=${encodeURIComponent(BORRADOR.cuerpo)}`)
  expect(gmail).toHaveAttribute('target', '_blank')
  expect(screen.queryByText(/Sin IA/)).not.toBeInTheDocument()
})

test('sin IA avisa de que es un borrador básico', async () => {
  redactarCorreo.mockResolvedValue({ ...BORRADOR, modo: 'plantilla' })
  render(<Correos />)
  await userEvent.type(screen.getByLabelText('Qué quieres decir'), 'Cerramos el 24')
  await userEvent.click(screen.getByRole('button', { name: 'Redactar' }))
  expect(await screen.findByText('Sin IA: borrador básico')).toBeVisible()
})

test('si falla enseña el error de la API', async () => {
  redactarCorreo.mockRejectedValue(Object.assign(new Error('Tu sesión ha caducado. Vuelve a entrar.'), { status: 401, codigo: 'sesion_no_valida' }))
  render(<Correos />)
  await userEvent.type(screen.getByLabelText('Qué quieres decir'), 'Cerramos el 24')
  await userEvent.click(screen.getByRole('button', { name: 'Redactar' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Tu sesión ha caducado.')
})
