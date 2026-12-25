
# ==========================================
# STAGE 1: BUILD REACT FRONTEND
# ==========================================

FROM node:24-alpine AS frontend-build

WORKDIR /app/frontend

COPY frontend/package*.json ./

RUN npm ci

COPY frontend/ ./

ARG VITE_API_URL=/api

ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build


# ==========================================
# STAGE 2: NODE.JS BACKEND
# ==========================================

FROM node:24-alpine AS backend-runtime

WORKDIR /app/backend

ENV NODE_ENV=production
ENV PORT=5000

COPY backend/package*.json ./

RUN npm ci --omit=dev && npm cache clean --force

COPY backend/ ./

# Copy React production build
COPY --from=frontend-build /app/frontend/dist /app/frontend/dist

EXPOSE 5000

CMD ["npm", "start"]
