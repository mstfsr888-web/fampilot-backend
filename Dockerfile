FROM node:22-slim
WORKDIR /srv
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev
COPY server/sunucu.js ./
USER node
EXPOSE 3000
CMD ["node", "sunucu.js"]
