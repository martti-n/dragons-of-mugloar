import { buildApp } from './app'
import { config } from './config'

const app = buildApp({ logger: true })

await app.listen({ port: config.PORT })
