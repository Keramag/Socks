#!/bin/sh
# Run in the image's copy of public/. CSS resolves its relative URLs against
# the stylesheet, so the preload and all three views share one artwork URL.
set -eu
set -- *.css *.js *.webp *.mp3
files=$(sha256sum "$@")
digest=$(printf '%s\n' "$files" | sha256sum)
assets="assets-${digest%% *}"
mkdir "$assets"
# Keep the original paths available to browsers with legacy HTML.
ln "$@" "$assets/"
sed -i "s|<head>|<head>\n  <base href=\"$assets/\">|" index.html
