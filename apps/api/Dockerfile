FROM node:22-alpine AS build
WORKDIR /app
ARG DATABASE_URL=postgresql://rag:rag_local_only@localhost:5432/knowledge_assistant?schema=public
ENV DATABASE_URL=$DATABASE_URL
COPY package*.json ./
RUN npm install
COPY . .
RUN npx prisma generate && npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package*.json ./
RUN npm install --omit=dev
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/node_modules/@prisma ./node_modules/@prisma
COPY prisma ./prisma
EXPOSE 3000
CMD ["node", "dist/main.js"]
