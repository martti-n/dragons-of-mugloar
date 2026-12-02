import type { FastifyPluginAsync } from 'fastify'
import buyItem from './buy-item'
import checkReputation from './check-reputation'
import getAds from './get-ads'
import getShop from './get-shop'
import solveAd from './solve-ad'
import startGame from './start-game'

const routes: FastifyPluginAsync = async (app) => {
  app.register(startGame)
  app.register(getAds)
  app.register(getShop)
  app.register(solveAd)
  app.register(buyItem)
  app.register(checkReputation)
}

export default routes
