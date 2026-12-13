FROM mcr.microsoft.com/playwright:v1.56.1-noble
WORKDIR /opt/atlas
RUN npm install --no-audit --no-fund --ignore-scripts playwright-core@1.56.1
RUN mkdir -p /opt/deps && chown pwuser /opt/deps
COPY *.cjs .
USER pwuser
CMD ["node","capture.cjs"]
