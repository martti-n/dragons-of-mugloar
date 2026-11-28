import type { FastifyPluginAsync } from 'fastify'
import { buyItem } from './buy-item'
import { getAds } from './get-ads'
import { getShop } from './get-shop'
import { solveAd } from './solve-ad'
import { startGame } from './start-game'

const routes: FastifyPluginAsync = async (app) => {
  app.route(startGame)
  app.route(getAds)
  app.route(getShop)
  app.route(solveAd)
  app.route(buyItem)
}

export default routes
