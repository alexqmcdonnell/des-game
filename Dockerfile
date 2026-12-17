FROM node:24-alpine
WORKDIR /app
COPY . .
RUN chmod -R a+rX /app && mkdir /data && chown node:node /data \
    && node --input-type=module -e "import {gameAssets} from './online/node-assets.mjs'; gameAssets()"
ENV HOST=0.0.0.0 PORT=8080 DATA_DIR=/data
VOLUME ["/data"]
EXPOSE 8080
USER node
CMD ["node", "online/node.mjs"]
