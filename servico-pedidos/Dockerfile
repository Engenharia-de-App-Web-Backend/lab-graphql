FROM node:22-alpine

WORKDIR /app

# Copia o contrato Protobuf compartilhado (build context na raiz da atividade)
COPY protos/ ./protos/

COPY servico-pedidos/package*.json ./servico-pedidos/
WORKDIR /app/servico-pedidos
RUN npm install --omit=dev

COPY servico-pedidos/src ./src
COPY servico-pedidos/scripts ./scripts

EXPOSE 3000

CMD ["npm", "start"]
