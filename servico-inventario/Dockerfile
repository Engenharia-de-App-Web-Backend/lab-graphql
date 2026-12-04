FROM node:22-alpine

WORKDIR /app

# Copia o contrato Protobuf compartilhado (build context na raiz da atividade)
COPY protos/ ./protos/

COPY servico-inventario/package*.json ./servico-inventario/
WORKDIR /app/servico-inventario
RUN npm install --omit=dev

COPY servico-inventario/src ./src

EXPOSE 50051

CMD ["npm", "start"]
