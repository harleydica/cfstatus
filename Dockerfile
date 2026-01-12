FROM node:22-slim

# working dir
WORKDIR /usr/src/app

# copy package files first for cached install
COPY package*.json ./

# install production deps (ubah sesuai kebutuhan: npm ci jika ada lockfile)
RUN npm install --production --silent

# copy app source
COPY . .

ENV NODE_ENV=production

# expose port (default 3000 jika PORT tidak diset)
EXPOSE ${PORT:-3000}

# start app
CMD ["node", "app.js"]