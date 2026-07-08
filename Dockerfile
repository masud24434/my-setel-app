FROM php:8.4-cli-alpine

WORKDIR /app

RUN apk add --no-cache \
        git \
        nodejs \
        npm \
        sqlite \
        sqlite-dev \
        unzip \
    && docker-php-ext-install pdo_sqlite

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

COPY composer.json ./
RUN composer install \
    --no-dev \
    --no-interaction \
    --no-scripts \
    --optimize-autoloader \
    --prefer-dist

COPY package*.json ./
COPY .npmrc ./
RUN npm ci

COPY . .

RUN composer dump-autoload --optimize \
    && php artisan package:discover --ansi \
    && npm run build \
    && rm -rf node_modules \
    && mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views bootstrap/cache database \
    && touch database/database.sqlite \
    && chmod -R ug+rw storage bootstrap/cache database

EXPOSE 8000

CMD ["sh", "-c", "if [ ! -f .env ]; then cp .env.example .env; fi; if ! grep -q '^APP_KEY=base64:' .env; then php artisan key:generate --force; fi; touch database/database.sqlite; php artisan migrate --force; php artisan serve --host=0.0.0.0 --port=8000"]
