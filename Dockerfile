# Two kinds of image come out of this file, and docker-compose.yml picks between them:
#   game     the playground: serves the page and runs the battle that everybody is in
#   viewer   one of the model editors, chosen with PACKAGE. Plain files behind nginx

FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/models-mecha/package.json packages/models-mecha/
COPY packages/models-dreadnought/package.json packages/models-dreadnought/
COPY packages/models-kaiju/package.json packages/models-kaiju/
COPY packages/models-swarm/package.json packages/models-swarm/
COPY packages/models-exo/package.json packages/models-exo/
COPY packages/models-animech/package.json packages/models-animech/
COPY packages/models-dreadmech/package.json packages/models-dreadmech/
COPY packages/playground/package.json packages/playground/
RUN npm ci --no-audit --no-fund

FROM deps AS build-game
COPY packages/playground packages/playground
RUN npm run build -w playground

FROM deps AS build-viewer
ARG PACKAGE
COPY packages/${PACKAGE} packages/${PACKAGE}
RUN npm run build -w ${PACKAGE} && mv packages/${PACKAGE}/dist /dist

FROM nginx:alpine AS viewer
COPY docker/viewer.conf /etc/nginx/conf.d/default.conf
COPY --from=build-viewer /dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --start-interval=1s CMD wget -qO /dev/null http://127.0.0.1/ || exit 1

# The server is bundled into one file, so node is all it needs.
FROM node:24-alpine AS game
ENV NODE_ENV=production PORT=6001
WORKDIR /app
COPY --from=build-game /app/packages/playground/dist dist
USER node
EXPOSE 6001
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --start-interval=1s CMD wget -qO /dev/null http://127.0.0.1:$PORT/health || exit 1
CMD ["node", "dist/server/main.js"]
