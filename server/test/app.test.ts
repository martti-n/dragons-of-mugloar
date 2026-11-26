import { expect, it } from 'vitest'
import { buildApp } from '../src/app'

it('reports health', async () => {
  const app = buildApp()
  const response = await app.inject({ method: 'GET', url: '/api/health' })

  await app.close()

  expect(response.statusCode).toBe(200)
  expect(response.json()).toEqual({ status: 'ok' })
})
