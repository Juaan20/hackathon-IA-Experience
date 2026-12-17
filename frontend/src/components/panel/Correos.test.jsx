// F23: el dueño pide un borrador, lo edita y lo envía desde aquí (si hay proveedor) o lo abre en su correo.
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { enviarCorreo, redactarCorreo } from '../../api.js'
import Correos from './Correos.jsx'

vi.mock('../../api.js')

const BORRADOR = { destinatario: 'verduras@proveedor.test', asunto: 'Pedido de tomates', cuerpo: 'Hola:\n\n10 kilos, por favor.', modo: 'ia' }

beforeEach(() => {
  vi.mocked(enviarCorreo).mockReset()
  vi.mocked(redactarCorreo).mockReset()
})

async function redactar(campoExtra) {
  redactarCorreo.mockResolvedValue(BORRADOR)
  render(campoExtra)
  await userEvent.type(screen.getByLabelText('Qué quieres decir'), 'Pedir 10 kilos de tomates')
  await userEvent.type(screen.getByLabelText('Para (opcional)'), 'verduras@proveedor.test')
  await userEvent.click(screen.getByRole('button', { name: 'Redactar' }))
  await screen.findByLabelText('Asunto')
}

test('redacta con lo que escribe el dueño y el enlace lleva el borrador editado', async () => {
  await redactar(<Correos />)
  expect(redactarCorreo).toHaveBeenCalledExactlyOnceWith({ objetivo: 'Pedir 10 kilos de tomates', destinatario: 'verduras@proveedor.test' })

  const asunto = screen.getByLabelText('Asunto')
  expect(screen.getByLabelText('Mensaje')).toHaveValue(BORRADOR.cuerpo)
  await userEvent.clear(asunto)
  await userEvent.type(asunto, 'Pedido urgente')
  const enlace = screen.getByRole('link', { name: 'Abrir en mi correo' })
  expect(enlace).toHaveAttribute('href', `mailto:verduras%40proveedor.test?subject=Pedido%20urgente&body=${encodeURIComponent(BORRADOR.cuerpo)}`)
  const gmail = screen.getByRole('link', { name: 'Abrir en Gmail' })
  expect(gmail).toHaveAttribute('href', `https://mail.google.com/mail/?view=cm&fs=1&to=verduras%40proveedor.test&su=Pedido%20urgente&body=${encodeURIComponent(BORRADOR.cuerpo)}`)
  expect(gmail).toHaveAttribute('target', '_blank')
  expect(screen.queryByText(/Sin IA/)).not.toBeInTheDocument()
  // Sin proveedor configurado no hay botón de envío desde la web.
  expect(screen.queryByRole('button', { name: 'Enviar ahora' })).not.toBeInTheDocument()
})

test('sin IA avisa de que es un borrador básico', async () => {
  redactarCorreo.mockResolvedValue({ ...BORRADOR, modo: 'plantilla' })
  render(<Correos />)
  await userEvent.type(screen.getByLabelText('Qué quieres decir'), 'Cerramos el 24')
  await userEvent.click(screen.getByRole('button', { name: 'Redactar' }))
  expect(await screen.findByText('Sin IA: borrador básico')).toBeVisible()
})

test('si falla al redactar enseña el error de la API', async () => {
  redactarCorreo.mockRejectedValue(Object.assign(new Error('Tu sesión ha caducado. Vuelve a entrar.'), { status: 401, codigo: 'sesion_no_valida' }))
  render(<Correos />)
  await userEvent.type(screen.getByLabelText('Qué quieres decir'), 'Cerramos el 24')
  await userEvent.click(screen.getByRole('button', { name: 'Redactar' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Tu sesión ha caducado.')
})

test('con proveedor configurado: confirma antes de enviar, se puede cancelar y envía lo editado', async () => {
  enviarCorreo.mockResolvedValue({ ok: true, id: 're_123' })
  await redactar(<Correos puedeEnviar />)

  await userEvent.click(screen.getByRole('button', { name: 'Enviar ahora' }))
  expect(screen.getByText(/Se enviará ahora mismo a verduras@proveedor\.test: «Pedido de tomates»\. No se puede deshacer\./)).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
  expect(screen.queryByRole('button', { name: 'Sí, enviar' })).not.toBeInTheDocument()
  expect(enviarCorreo).not.toHaveBeenCalled()

  await userEvent.clear(screen.getByLabelText('Asunto'))
  await userEvent.type(screen.getByLabelText('Asunto'), 'Pedido urgente')
  await userEvent.click(screen.getByRole('button', { name: 'Enviar ahora' }))
  await userEvent.click(screen.getByRole('button', { name: 'Sí, enviar' }))
  expect(enviarCorreo).toHaveBeenCalledExactlyOnceWith({
    destinatario: 'verduras@proveedor.test',
    asunto: 'Pedido urgente',
    cuerpo: BORRADOR.cuerpo,
  })
  expect(await screen.findByRole('status')).toHaveTextContent('Correo enviado a verduras@proveedor.test.')
  expect(screen.queryByRole('button', { name: 'Enviar ahora' })).not.toBeInTheDocument()
})

test('no deja confirmar si falta el destinatario', async () => {
  redactarCorreo.mockResolvedValue({ ...BORRADOR, destinatario: '' })
  render(<Correos puedeEnviar />)
  await userEvent.type(screen.getByLabelText('Qué quieres decir'), 'Pedir pan')
  await userEvent.click(screen.getByRole('button', { name: 'Redactar' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Enviar ahora' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Escribe el email del destinatario para poder enviarlo.')
  expect(screen.queryByRole('button', { name: 'Sí, enviar' })).not.toBeInTheDocument()
  expect(enviarCorreo).not.toHaveBeenCalled()
})

test('si el envío falla enseña el error y permite reintentar', async () => {
  enviarCorreo.mockRejectedValue(Object.assign(new Error('No se ha podido enviar el correo. Inténtalo de nuevo.'), { status: 502, codigo: 'correo_no_enviado' }))
  await redactar(<Correos puedeEnviar />)
  await userEvent.click(screen.getByRole('button', { name: 'Enviar ahora' }))
  await userEvent.click(screen.getByRole('button', { name: 'Sí, enviar' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('No se ha podido enviar el correo.')
  expect(screen.getByRole('button', { name: 'Sí, enviar' })).toBeEnabled()
})
