# Stage 1: Build
# Use Alpine variant to keep the intermediate image lean
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files first so this layer is cached as long as dependencies don't change.
# npm install does not depend on TypeScript source files - source changes won't invalidate this layer.
COPY package*.json ./

RUN npm install

# Copy source only after installing dependencies
COPY tsconfig*.json nest-cli.json ./
COPY src/ ./src/

RUN npm run build

# Stage 2: Production image
FROM node:20-alpine AS runner

WORKDIR /app

# Copy package files and install only production dependencies
COPY package*.json ./

RUN npm install --omit=dev

# Copy compiled output from builder stage
COPY --from=builder /app/dist ./dist

EXPOSE 4000

CMD ["node", "dist/main"]
