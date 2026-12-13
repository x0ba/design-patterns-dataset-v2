FROM mcr.microsoft.com/playwright:v1.56.1-noble
WORKDIR /opt/atlas
RUN npm install --no-audit --no-fund --ignore-scripts playwright-core@1.56.1
RUN mkdir -p /opt/deps && chown pwuser /opt/deps
RUN rm -f /etc/apt/sources.list.d/nodesource.list \
    && apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
        python3-pip php-cli php-mysql php-sqlite3 php-mbstring \
        mariadb-server-core mariadb-client-core mariadb-server \
    && rm -rf /var/lib/apt/lists/*
RUN npm install --no-audit --no-fund --ignore-scripts semver@7.7.3
COPY *.cjs .
USER pwuser
CMD ["node","capture.cjs"]
