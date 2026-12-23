FROM busybox:1.37.0 AS build
WORKDIR /www
COPY public/ /www/
COPY deploy/socks/version-assets.sh /
RUN sh /version-assets.sh

FROM nginxinc/nginx-unprivileged:stable-alpine@sha256:f5116ed4606f3eb015dd4a8e28cb9b351476dc0ad4bc6e9f93b19cec130cdf03
COPY --from=build /www/ /www/
COPY deploy/socks/default.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080
